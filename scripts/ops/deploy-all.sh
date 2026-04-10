#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="${OPS_ENV_FILE:-$PROJECT_ROOT/.env.local}"
IMAGE_NAME="${DOCKER_IMAGE_NAME:-saas-boilerplate}"
IMAGE_TAG="${DOCKER_IMAGE_TAG:-latest}"
SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-}"
RUN_QUALITY="false"

usage() {
  cat <<'EOF'
Usage: scripts/ops/deploy-all.sh [options]

Runs end-to-end deployment flow:
1) prerequisite checks
2) optional quality checks
3) docker build
4) ACR push
5) Azure Container Apps deploy

Options:
  --env-file <path>            Env file to source and pass to downstream scripts
  --image-name <name>          Docker image name
  --tag <tag>                  Docker image tag
  --subscription <id>          Azure subscription id
  --run-quality <true|false>   Run lint/typecheck/test before build (default: false)
  -h, --help                   Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --image-name)
      IMAGE_NAME="${2:-}"
      shift 2
      ;;
    --tag)
      IMAGE_TAG="${2:-}"
      shift 2
      ;;
    --subscription)
      SUBSCRIPTION_ID="${2:-}"
      shift 2
      ;;
    --run-quality)
      RUN_QUALITY="$(to_bool "${2:-}")"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      die "Unknown option: $1"
      ;;
  esac
done

safe_source_env_file "$ENV_FILE"

log "Step 1/5: checking prerequisites"
bash "$SCRIPT_DIR/check-prereqs.sh" --scope all --env-file "$ENV_FILE"

if [[ "$RUN_QUALITY" == "true" ]]; then
  log "Step 2/5: running quality checks"
  (
    cd "$PROJECT_ROOT"
    npm run lint
    npm run typecheck
    npm run test
  )
else
  log "Step 2/5: skipping quality checks"
fi

log "Step 3/5: building Docker image"
bash "$SCRIPT_DIR/build-image.sh" \
  --env-file "$ENV_FILE" \
  --image-name "$IMAGE_NAME" \
  --tag "$IMAGE_TAG"

log "Step 4/5: pushing Docker image to ACR"
push_args=(
  --env-file "$ENV_FILE"
  --image-name "$IMAGE_NAME"
  --tag "$IMAGE_TAG"
)
if [[ -n "$SUBSCRIPTION_ID" ]]; then
  push_args+=(--subscription "$SUBSCRIPTION_ID")
fi
bash "$SCRIPT_DIR/push-acr.sh" "${push_args[@]}"

log "Step 5/5: deploying to Azure Container Apps"
deploy_args=(
  --env-file "$ENV_FILE"
  --image-name "$IMAGE_NAME"
  --tag "$IMAGE_TAG"
)
if [[ -n "$SUBSCRIPTION_ID" ]]; then
  deploy_args+=(--subscription "$SUBSCRIPTION_ID")
fi
bash "$SCRIPT_DIR/deploy-aca.sh" "${deploy_args[@]}"

log "Full deployment flow finished"
