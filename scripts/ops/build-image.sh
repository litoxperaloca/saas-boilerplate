#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="${OPS_ENV_FILE:-$PROJECT_ROOT/.env.local}"
IMAGE_NAME="${DOCKER_IMAGE_NAME:-saas-boilerplate}"
IMAGE_TAG="${DOCKER_IMAGE_TAG:-latest}"
DOCKERFILE_PATH="${DOCKERFILE_PATH:-$PROJECT_ROOT/Dockerfile}"
BUILD_CONTEXT="${DOCKER_BUILD_CONTEXT:-$PROJECT_ROOT}"
PLATFORM="${DOCKER_PLATFORM:-}"
declare -a BUILD_ARGS=()

usage() {
  cat <<'EOF'
Usage: scripts/ops/build-image.sh [options]

Builds the Docker image for this project.

Options:
  --env-file <path>           Env file to source before execution
  --image-name <name>         Local image name (default: DOCKER_IMAGE_NAME or saas-boilerplate)
  --tag <tag>                 Local image tag (default: DOCKER_IMAGE_TAG or latest)
  --dockerfile <path>         Dockerfile path (default: ./Dockerfile)
  --context <path>            Build context path (default: repo root)
  --platform <platform>       Optional platform (e.g. linux/amd64)
  --build-arg KEY=VALUE       Docker build arg (repeatable)
  -h, --help                  Show this help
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
    --dockerfile)
      DOCKERFILE_PATH="${2:-}"
      shift 2
      ;;
    --context)
      BUILD_CONTEXT="${2:-}"
      shift 2
      ;;
    --platform)
      PLATFORM="${2:-}"
      shift 2
      ;;
    --build-arg)
      BUILD_ARGS+=("${2:-}")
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
require_commands docker

if [[ -z "$IMAGE_NAME" || -z "$IMAGE_TAG" ]]; then
  die "Image name and tag are required"
fi

if [[ ! -f "$DOCKERFILE_PATH" ]]; then
  die "Dockerfile not found: $DOCKERFILE_PATH"
fi

cmd=(docker build -f "$DOCKERFILE_PATH" -t "$IMAGE_NAME:$IMAGE_TAG")

if [[ -n "$PLATFORM" ]]; then
  cmd+=(--platform "$PLATFORM")
fi

if ((${#BUILD_ARGS[@]} > 0)); then
  arg=""
  for arg in "${BUILD_ARGS[@]}"; do
    cmd+=(--build-arg "$arg")
  done
fi

cmd+=("$BUILD_CONTEXT")

log "Building Docker image: $IMAGE_NAME:$IMAGE_TAG"
"${cmd[@]}"
log "Docker image build completed: $IMAGE_NAME:$IMAGE_TAG"
