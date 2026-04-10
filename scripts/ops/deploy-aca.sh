#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="${OPS_ENV_FILE:-$PROJECT_ROOT/.env.local}"
RESOURCE_GROUP="${AZURE_RESOURCE_GROUP:-}"
LOCATION="${AZURE_LOCATION:-eastus}"
CONTAINERAPPS_ENV="${AZURE_CONTAINERAPPS_ENV:-}"
APP_NAME="${AZURE_CONTAINER_APP_NAME:-}"
TARGET_PORT="${AZURE_CONTAINER_APP_TARGET_PORT:-3000}"
INGRESS="${AZURE_CONTAINER_APP_INGRESS:-external}"
CPU="${AZURE_CONTAINER_APP_CPU:-0.5}"
MEMORY="${AZURE_CONTAINER_APP_MEMORY:-1.0Gi}"
MIN_REPLICAS="${AZURE_CONTAINER_APP_MIN_REPLICAS:-0}"
MAX_REPLICAS="${AZURE_CONTAINER_APP_MAX_REPLICAS:-2}"
REGISTRY_NAME="${AZURE_ACR_NAME:-}"
SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-}"
IMAGE_NAME="${DOCKER_IMAGE_NAME:-saas-boilerplate}"
IMAGE_TAG="${DOCKER_IMAGE_TAG:-latest}"
IMAGE_REF=""
INCLUDE_KEYS_CSV="${AZURE_ENV_INCLUDE_KEYS:-}"
ENABLE_ACR_ADMIN="${AZURE_ENABLE_ACR_ADMIN:-true}"
CREATE_ENV_IF_MISSING="true"

declare -a EXTRA_ENV_VARS=()
declare -a ENV_VARS_FOR_AZ=()

DEFAULT_INCLUDE_KEYS=(
  NEXT_PUBLIC_SITE_PUBLIC_URL
  NEXT_PUBLIC_SITE_NAME
  NEXT_PUBLIC_SITE_SLOGAN
  NEXT_PUBLIC_SITE_DESCRIPTION
  NEXT_PUBLIC_SITE_LOGO_URL
  NEXT_PUBLIC_SITE_PRIMARY_CTA_LABEL
  NEXT_PUBLIC_SITE_PRIMARY_CTA_HREF
  NEXT_PUBLIC_SITE_LOCALES
  NEXT_PUBLIC_SITE_DEFAULT_LOCALE
  NEXT_PUBLIC_SUPPORT_EMAIL
  NEXT_PUBLIC_AGENT_DEFAULT_SYSTEM_PROMPT
  NEXT_PUBLIC_AGENT_UI_CONFIG_JSON
  FOUNDRY_ENABLE_AZ_CLI_DISCOVERY
  FOUNDRY_ACCOUNT_ALLOWLIST
  FOUNDRY_AZ_SUBSCRIPTION_ID
  FOUNDRY_API_VERSION
  FOUNDRY_CACHE_TTL_MS
  FOUNDRY_AZ_TIMEOUT_MS
  FOUNDRY_DEPLOYMENTS_JSON
  FOUNDRY_AGENTS_JSON
  FOUNDRY_DEFAULT_AGENT_ID
  FOUNDRY_LOGS_PROVIDER
  FOUNDRY_APPINSIGHTS_APP_ID
  FOUNDRY_APPINSIGHTS_OFFSET
  FOUNDRY_APPINSIGHTS_QUERY_PROFILE
  FOUNDRY_APPINSIGHTS_QUERY_TEMPLATE
  FOUNDRY_LOGS_DEFAULT_LIMIT
  DATABASE_URL
  JWT_SECRET
)

usage() {
  cat <<'EOF'
Usage: scripts/ops/deploy-aca.sh [options]

Deploys or updates this app in Azure Container Apps.

Options:
  --env-file <path>                    Env file to source and parse for container env vars
  --resource-group <name>              Azure resource group (required)
  --location <region>                  Azure region (default: eastus)
  --environment <name>                 Container Apps Environment name (required)
  --app-name <name>                    Container App name (required)
  --registry-name <name>               Azure Container Registry name (required)
  --subscription <id>                  Azure subscription id
  --image <registry/image:tag>         Full image reference (optional)
  --image-name <name>                  Image name when --image is not provided
  --tag <tag>                          Image tag when --image is not provided
  --target-port <port>                 Container target port (default: 3000)
  --ingress <external|internal>        Ingress mode (default: external)
  --cpu <value>                        CPU allocation (default: 0.5)
  --memory <value>                     Memory allocation (default: 1.0Gi)
  --min-replicas <n>                   Minimum replicas (default: 0)
  --max-replicas <n>                   Maximum replicas (default: 2)
  --include-keys <csv>                 Comma-separated env keys to pass to container
  --set-env KEY=VALUE                  Extra env var (repeatable)
  --create-environment <true|false>    Create Container Apps Environment if missing (default: true)
  --enable-acr-admin <true|false>      Ensure ACR admin user is enabled (default: true)
  -h, --help                           Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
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
    --environment)
      CONTAINERAPPS_ENV="${2:-}"
      shift 2
      ;;
    --app-name)
      APP_NAME="${2:-}"
      shift 2
      ;;
    --registry-name)
      REGISTRY_NAME="${2:-}"
      shift 2
      ;;
    --subscription)
      SUBSCRIPTION_ID="${2:-}"
      shift 2
      ;;
    --image)
      IMAGE_REF="${2:-}"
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
    --target-port)
      TARGET_PORT="${2:-}"
      shift 2
      ;;
    --ingress)
      INGRESS="${2:-}"
      shift 2
      ;;
    --cpu)
      CPU="${2:-}"
      shift 2
      ;;
    --memory)
      MEMORY="${2:-}"
      shift 2
      ;;
    --min-replicas)
      MIN_REPLICAS="${2:-}"
      shift 2
      ;;
    --max-replicas)
      MAX_REPLICAS="${2:-}"
      shift 2
      ;;
    --include-keys)
      INCLUDE_KEYS_CSV="${2:-}"
      shift 2
      ;;
    --set-env)
      EXTRA_ENV_VARS+=("${2:-}")
      shift 2
      ;;
    --create-environment)
      CREATE_ENV_IF_MISSING="$(to_bool "${2:-}")"
      shift 2
      ;;
    --enable-acr-admin)
      ENABLE_ACR_ADMIN="$(to_bool "${2:-}")"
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
require_commands az
ensure_az_login
set_az_subscription_if_present "$SUBSCRIPTION_ID"

if [[ -z "$RESOURCE_GROUP" ]]; then
  die "Missing resource group. Set --resource-group or AZURE_RESOURCE_GROUP."
fi
if [[ -z "$CONTAINERAPPS_ENV" ]]; then
  die "Missing Container Apps environment. Set --environment or AZURE_CONTAINERAPPS_ENV."
fi
if [[ -z "$APP_NAME" ]]; then
  die "Missing app name. Set --app-name or AZURE_CONTAINER_APP_NAME."
fi
if [[ -z "$REGISTRY_NAME" ]]; then
  die "Missing registry name. Set --registry-name or AZURE_ACR_NAME."
fi

if [[ -z "$IMAGE_REF" ]]; then
  IMAGE_REF="$REGISTRY_NAME.azurecr.io/$IMAGE_NAME:$IMAGE_TAG"
fi

if ! az extension show --name containerapp >/dev/null 2>&1; then
  log "Installing Azure CLI extension: containerapp"
  az extension add --name containerapp --upgrade >/dev/null
fi

log "Ensuring resource group exists: $RESOURCE_GROUP"
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" >/dev/null

if ! az acr show --name "$REGISTRY_NAME" >/dev/null 2>&1; then
  die "ACR not found: $REGISTRY_NAME. Create it first (scripts/ops/push-acr.sh)."
fi

if [[ "$ENABLE_ACR_ADMIN" == "true" ]]; then
  log "Ensuring ACR admin user is enabled"
  az acr update --name "$REGISTRY_NAME" --admin-enabled true >/dev/null
fi

ACR_USERNAME="$(az acr credential show --name "$REGISTRY_NAME" --query username -o tsv)"
ACR_PASSWORD="$(az acr credential show --name "$REGISTRY_NAME" --query passwords[0].value -o tsv)"

if [[ -z "$ACR_USERNAME" || -z "$ACR_PASSWORD" ]]; then
  die "Could not resolve ACR credentials for $REGISTRY_NAME"
fi

if ! az containerapp env show --name "$CONTAINERAPPS_ENV" --resource-group "$RESOURCE_GROUP" >/dev/null 2>&1; then
  if [[ "$CREATE_ENV_IF_MISSING" != "true" ]]; then
    die "Container Apps environment not found: $CONTAINERAPPS_ENV"
  fi
  log "Creating Container Apps environment: $CONTAINERAPPS_ENV"
  az containerapp env create \
    --name "$CONTAINERAPPS_ENV" \
    --resource-group "$RESOURCE_GROUP" \
    --location "$LOCATION" >/dev/null
fi

if [[ -z "$INCLUDE_KEYS_CSV" ]]; then
  INCLUDE_KEYS_CSV="$(IFS=,; echo "${DEFAULT_INCLUDE_KEYS[*]}")"
fi

if [[ -f "$ENV_FILE" ]]; then
  while IFS= read -r line || [[ -n "$line" ]]; do
    trimmed="$(trim_spaces "$line")"
    [[ -z "$trimmed" ]] && continue
    [[ "$trimmed" == \#* ]] && continue
    if [[ "$trimmed" =~ ^([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
      key="${BASH_REMATCH[1]}"
      value="$(trim_spaces "${BASH_REMATCH[2]}")"
      value="$(strip_wrapping_quotes "$value")"
      if csv_contains_key "$INCLUDE_KEYS_CSV" "$key"; then
        ENV_VARS_FOR_AZ+=("${key}=${value}")
      fi
    fi
  done < "$ENV_FILE"
fi

if ((${#EXTRA_ENV_VARS[@]} > 0)); then
  item=""
  for item in "${EXTRA_ENV_VARS[@]}"; do
    if [[ "$item" != *=* ]]; then
      die "--set-env values must be KEY=VALUE. Got: $item"
    fi
    ENV_VARS_FOR_AZ+=("$item")
  done
fi

if az containerapp show --name "$APP_NAME" --resource-group "$RESOURCE_GROUP" >/dev/null 2>&1; then
  log "Updating existing Container App: $APP_NAME"
  az containerapp registry set \
    --name "$APP_NAME" \
    --resource-group "$RESOURCE_GROUP" \
    --server "$REGISTRY_NAME.azurecr.io" \
    --username "$ACR_USERNAME" \
    --password "$ACR_PASSWORD" >/dev/null

  update_cmd=(
    az containerapp update
    --name "$APP_NAME"
    --resource-group "$RESOURCE_GROUP"
    --image "$IMAGE_REF"
    --cpu "$CPU"
    --memory "$MEMORY"
    --min-replicas "$MIN_REPLICAS"
    --max-replicas "$MAX_REPLICAS"
  )

  if ((${#ENV_VARS_FOR_AZ[@]} > 0)); then
    update_cmd+=(--set-env-vars "${ENV_VARS_FOR_AZ[@]}")
  fi

  "${update_cmd[@]}" >/dev/null
else
  log "Creating Container App: $APP_NAME"
  create_cmd=(
    az containerapp create
    --name "$APP_NAME"
    --resource-group "$RESOURCE_GROUP"
    --environment "$CONTAINERAPPS_ENV"
    --image "$IMAGE_REF"
    --target-port "$TARGET_PORT"
    --ingress "$INGRESS"
    --registry-server "$REGISTRY_NAME.azurecr.io"
    --registry-username "$ACR_USERNAME"
    --registry-password "$ACR_PASSWORD"
    --cpu "$CPU"
    --memory "$MEMORY"
    --min-replicas "$MIN_REPLICAS"
    --max-replicas "$MAX_REPLICAS"
  )

  if ((${#ENV_VARS_FOR_AZ[@]} > 0)); then
    create_cmd+=(--env-vars "${ENV_VARS_FOR_AZ[@]}")
  fi

  "${create_cmd[@]}" >/dev/null
fi

FQDN="$(az containerapp show --name "$APP_NAME" --resource-group "$RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv)"

log "Deployment completed successfully"
if [[ -n "$FQDN" ]]; then
  log "App URL: https://$FQDN"
else
  warn "FQDN not available yet. Check provisioning status in Azure Portal."
fi
