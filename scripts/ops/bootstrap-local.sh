#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="$PROJECT_ROOT/.env.local"
SKIP_INSTALL="false"
SKIP_DB_PUSH="false"
RUN_QUALITY="false"

usage() {
  cat <<'EOF'
Usage: scripts/ops/bootstrap-local.sh [options]

Bootstraps local development environment for this template.

Options:
  --env-file <path>           Env file to source before running commands (default: .env.local)
  --skip-install <true|false> Skip npm ci (default: false)
  --skip-db-push <true|false> Skip prisma db push (default: false)
  --run-quality <true|false>  Run lint/typecheck/test after bootstrap (default: false)
  -h, --help                  Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --skip-install)
      SKIP_INSTALL="$(to_bool "${2:-}")"
      shift 2
      ;;
    --skip-db-push)
      SKIP_DB_PUSH="$(to_bool "${2:-}")"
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

cd "$PROJECT_ROOT"
safe_source_env_file "$ENV_FILE"

require_commands node npm npx

if [[ "$SKIP_INSTALL" != "true" ]]; then
  log "Installing dependencies with npm ci"
  npm ci
fi

log "Generating Prisma client"
npx prisma generate

if [[ "$SKIP_DB_PUSH" != "true" ]]; then
  log "Pushing Prisma schema"
  npm run db:push
fi

if [[ "$RUN_QUALITY" == "true" ]]; then
  log "Running lint"
  npm run lint
  log "Running typecheck"
  npm run typecheck
  log "Running tests"
  npm run test
fi

log "Local bootstrap complete"
