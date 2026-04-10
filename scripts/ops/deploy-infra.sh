#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="${OPS_ENV_FILE:-$PROJECT_ROOT/.env.local}"
RESOURCE_GROUP="${AZURE_RESOURCE_GROUP:-}"
LOCATION="${AZURE_LOCATION:-eastus}"
SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-}"
ACR_NAME="${AZURE_ACR_NAME:-}"
CONTAINER_ENV_NAME="${AZURE_CONTAINERAPPS_ENV:-}"
CONTAINER_APP_NAME="${AZURE_CONTAINER_APP_NAME:-}"
LOG_ANALYTICS_NAME="${AZURE_LOG_ANALYTICS_NAME:-law-saas-template}"
IMAGE_NAME="${DOCKER_IMAGE_NAME:-saas-boilerplate}"
IMAGE_TAG="${DOCKER_IMAGE_TAG:-latest}"
REGISTRY_USERNAME="${AZURE_ACR_USERNAME:-}"
REGISTRY_PASSWORD="${AZURE_ACR_PASSWORD:-}"

usage() {
  cat <<'EOF'
Usage: scripts/ops/deploy-infra.sh [options]

Deploys baseline Azure infra using Bicep:
- ACR
- Log Analytics
- Container Apps Environment
- Container App

Options:
  --env-file <path>             Env file to source
  --resource-group <name>       Azure resource group
  --location <region>           Azure location
  --subscription <id>           Subscription id
  --acr-name <name>             ACR name
  --env-name <name>             Container Apps Environment name
  --app-name <name>             Container App name
  --log-name <name>             Log Analytics workspace name
  --registry-username <value>   ACR username (optional, auto-resolved)
  --registry-password <value>   ACR password (optional, auto-resolved)
  -h, --help                    Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file) ENV_FILE="${2:-}"; shift 2 ;;
    --resource-group) RESOURCE_GROUP="${2:-}"; shift 2 ;;
    --location) LOCATION="${2:-}"; shift 2 ;;
    --subscription) SUBSCRIPTION_ID="${2:-}"; shift 2 ;;
    --acr-name) ACR_NAME="${2:-}"; shift 2 ;;
    --env-name) CONTAINER_ENV_NAME="${2:-}"; shift 2 ;;
    --app-name) CONTAINER_APP_NAME="${2:-}"; shift 2 ;;
    --log-name) LOG_ANALYTICS_NAME="${2:-}"; shift 2 ;;
    --registry-username) REGISTRY_USERNAME="${2:-}"; shift 2 ;;
    --registry-password) REGISTRY_PASSWORD="${2:-}"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) die "Unknown option: $1" ;;
  esac
done

safe_source_env_file "$ENV_FILE"
require_commands az
ensure_az_login
set_az_subscription_if_present "$SUBSCRIPTION_ID"

[[ -z "$RESOURCE_GROUP" ]] && die "Missing resource group"
[[ -z "$ACR_NAME" ]] && die "Missing ACR name"
[[ -z "$CONTAINER_ENV_NAME" ]] && die "Missing container apps env name"
[[ -z "$CONTAINER_APP_NAME" ]] && die "Missing container app name"

log "Ensuring resource group exists"
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" >/dev/null

if [[ -z "$REGISTRY_USERNAME" || -z "$REGISTRY_PASSWORD" ]]; then
  if az acr show --name "$ACR_NAME" >/dev/null 2>&1; then
    log "Resolving ACR credentials from existing registry"
    REGISTRY_USERNAME="$(az acr credential show --name "$ACR_NAME" --query username -o tsv)"
    REGISTRY_PASSWORD="$(az acr credential show --name "$ACR_NAME" --query passwords[0].value -o tsv)"
  else
    warn "ACR does not exist yet. Deploying infra will create it, but credentials are needed after creation."
    REGISTRY_USERNAME="${REGISTRY_USERNAME:-$ACR_NAME}"
    REGISTRY_PASSWORD="${REGISTRY_PASSWORD:-placeholder-change-me}"
  fi
fi

CONTAINER_IMAGE="${ACR_NAME}.azurecr.io/${IMAGE_NAME}:${IMAGE_TAG}"
REGISTRY_SERVER="${ACR_NAME}.azurecr.io"

log "Deploying Bicep template"
az deployment group create \
  --resource-group "$RESOURCE_GROUP" \
  --template-file "$PROJECT_ROOT/infra/bicep/main.bicep" \
  --parameters \
    location="$LOCATION" \
    acrName="$ACR_NAME" \
    logAnalyticsName="$LOG_ANALYTICS_NAME" \
    containerAppsEnvName="$CONTAINER_ENV_NAME" \
    containerAppName="$CONTAINER_APP_NAME" \
    containerImage="$CONTAINER_IMAGE" \
    registryServer="$REGISTRY_SERVER" \
    registryUsername="$REGISTRY_USERNAME" \
    registryPassword="$REGISTRY_PASSWORD" >/dev/null

APP_URL="$(az containerapp show --name "$CONTAINER_APP_NAME" --resource-group "$RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv 2>/dev/null || true)"
if [[ -n "$APP_URL" ]]; then
  log "Infrastructure deployed. App URL: https://${APP_URL}"
else
  log "Infrastructure deployed. App URL not available yet."
fi
