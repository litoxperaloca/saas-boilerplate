#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

SCOPE="all"
ENV_FILE="$PROJECT_ROOT/.env.local"

usage() {
  cat <<'EOF'
Usage: scripts/ops/check-prereqs.sh [options]

Checks required tooling for local development and/or Azure deployment.

Options:
  --scope <local|azure|all>   Check only local, only azure, or both (default: all)
  --env-file <path>           Optional env file to source before checks (default: .env.local)
  -h, --help                  Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --scope)
      SCOPE="${2:-}"
      shift 2
      ;;
    --env-file)
      ENV_FILE="${2:-}"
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

if [[ "$SCOPE" != "local" && "$SCOPE" != "azure" && "$SCOPE" != "all" ]]; then
  die "--scope must be one of: local, azure, all"
fi

safe_source_env_file "$ENV_FILE"

if [[ "$SCOPE" == "local" || "$SCOPE" == "all" ]]; then
  log "Checking local development prerequisites"
  require_commands bash git node npm docker
  log "Local prerequisites OK"
fi

if [[ "$SCOPE" == "azure" || "$SCOPE" == "all" ]]; then
  log "Checking Azure deployment prerequisites"
  require_commands az jq
  ensure_az_login

  if ! az extension show --name containerapp >/dev/null 2>&1; then
    warn "Azure CLI extension 'containerapp' is missing. Installing now."
    az extension add --name containerapp --upgrade >/dev/null
  fi
  log "Azure prerequisites OK"
fi

log "All requested prerequisite checks passed"
