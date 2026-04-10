#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="${OPS_ENV_FILE:-$PROJECT_ROOT/.env.local}"
REGISTRY_NAME="${AZURE_ACR_NAME:-}"
RESOURCE_GROUP="${AZURE_RESOURCE_GROUP:-}"
LOCATION="${AZURE_LOCATION:-eastus}"
SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-}"
IMAGE_NAME="${DOCKER_IMAGE_NAME:-saas-boilerplate}"
IMAGE_TAG="${DOCKER_IMAGE_TAG:-latest}"
CREATE_REGISTRY_IF_MISSING="true"

usage() {
  cat <<'EOF'
Usage: scripts/ops/push-acr.sh [options]

Pushes a local Docker image to Azure Container Registry.

Options:
  --env-file <path>                Env file to source before execution
  --registry-name <name>           Azure Container Registry name (required)
  --resource-group <name>          Resource group for ACR creation (required if creating ACR)
  --location <azure-region>        Azure region for ACR creation (default: eastus)
  --subscription <id>              Azure subscription id
  --image-name <name>              Local image name (default: DOCKER_IMAGE_NAME)
  --tag <tag>                      Local image tag (default: DOCKER_IMAGE_TAG)
  --create-registry <true|false>   Create ACR if missing (default: true)
  -h, --help                       Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --registry-name)
      REGISTRY_NAME="${2:-}"
      shift 2
      ;;
    --resource-group)
      RESOURCE_GROUP="${2:-}"
      shift 2
      ;;
    --location)
      LOCATION="${2:-}"
      shift 2
      ;;
    --subscription)
      SUBSCRIPTION_ID="${2:-}"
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
    --create-registry)
      CREATE_REGISTRY_IF_MISSING="$(to_bool "${2:-}")"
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
require_commands az docker
ensure_az_login
set_az_subscription_if_present "$SUBSCRIPTION_ID"

if [[ -z "$REGISTRY_NAME" ]]; then
  die "Registry name is required. Set --registry-name or AZURE_ACR_NAME."
fi

if ! az acr show --name "$REGISTRY_NAME" >/dev/null 2>&1; then
  if [[ "$CREATE_REGISTRY_IF_MISSING" != "true" ]]; then
    die "ACR not found: $REGISTRY_NAME"
  fi
  if [[ -z "$RESOURCE_GROUP" ]]; then
    die "Resource group is required to create ACR. Use --resource-group or AZURE_RESOURCE_GROUP."
  fi
  log "Creating resource group $RESOURCE_GROUP in $LOCATION"
  az group create --name "$RESOURCE_GROUP" --location "$LOCATION" >/dev/null
  log "Creating ACR $REGISTRY_NAME"
  az acr create --name "$REGISTRY_NAME" --resource-group "$RESOURCE_GROUP" --sku Basic >/dev/null
fi

if ! docker image inspect "$IMAGE_NAME:$IMAGE_TAG" >/dev/null 2>&1; then
  die "Local image not found: $IMAGE_NAME:$IMAGE_TAG. Run scripts/ops/build-image.sh first."
fi

log "Logging in to ACR $REGISTRY_NAME"
az acr login --name "$REGISTRY_NAME" >/dev/null

REMOTE_IMAGE="$REGISTRY_NAME.azurecr.io/$IMAGE_NAME:$IMAGE_TAG"
log "Tagging image as $REMOTE_IMAGE"
docker tag "$IMAGE_NAME:$IMAGE_TAG" "$REMOTE_IMAGE"

log "Pushing image to ACR"
docker push "$REMOTE_IMAGE"

log "Image pushed successfully: $REMOTE_IMAGE"
