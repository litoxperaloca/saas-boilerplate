#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

ENV_FILE="$PROJECT_ROOT/.env.local"
declare -a PAIRS=()

usage() {
  cat <<'EOF'
Usage: scripts/ops/configure-env.sh [options]

Upserts environment variables in an env file (default: .env.local).

Options:
  --env-file <path>                 Env file to update (default: .env.local)
  --set KEY=VALUE                   Generic key/value assignment (repeatable)
  --site-url <url>                  Sets NEXT_PUBLIC_SITE_PUBLIC_URL
  --site-name <name>                Sets NEXT_PUBLIC_SITE_NAME
  --site-slogan <text>              Sets NEXT_PUBLIC_SITE_SLOGAN
  --site-description <text>         Sets NEXT_PUBLIC_SITE_DESCRIPTION
  --site-logo-url <url>             Sets NEXT_PUBLIC_SITE_LOGO_URL
  --support-email <email>           Sets NEXT_PUBLIC_SUPPORT_EMAIL
  --site-locales <list>             Sets NEXT_PUBLIC_SITE_LOCALES
  --site-default-locale <locale>    Sets NEXT_PUBLIC_SITE_DEFAULT_LOCALE
  --jwt-secret <secret>             Sets JWT_SECRET
  --database-url <dsn>              Sets DATABASE_URL
  -h, --help                        Show this help
EOF
}

add_pair() {
  local key="$1"
  local value="$2"
  PAIRS+=("${key}=${value}")
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --set)
      if [[ "${2:-}" != *=* ]]; then
        die "--set must be in KEY=VALUE format"
      fi
      PAIRS+=("${2:-}")
      shift 2
      ;;
    --site-url)
      add_pair "NEXT_PUBLIC_SITE_PUBLIC_URL" "${2:-}"
      shift 2
      ;;
    --site-name)
      add_pair "NEXT_PUBLIC_SITE_NAME" "${2:-}"
      shift 2
      ;;
    --site-slogan)
      add_pair "NEXT_PUBLIC_SITE_SLOGAN" "${2:-}"
      shift 2
      ;;
    --site-description)
      add_pair "NEXT_PUBLIC_SITE_DESCRIPTION" "${2:-}"
      shift 2
      ;;
    --site-logo-url)
      add_pair "NEXT_PUBLIC_SITE_LOGO_URL" "${2:-}"
      shift 2
      ;;
    --support-email)
      add_pair "NEXT_PUBLIC_SUPPORT_EMAIL" "${2:-}"
      shift 2
      ;;
    --site-locales)
      add_pair "NEXT_PUBLIC_SITE_LOCALES" "${2:-}"
      shift 2
      ;;
    --site-default-locale)
      add_pair "NEXT_PUBLIC_SITE_DEFAULT_LOCALE" "${2:-}"
      shift 2
      ;;
    --jwt-secret)
      add_pair "JWT_SECRET" "${2:-}"
      shift 2
      ;;
    --database-url)
      add_pair "DATABASE_URL" "${2:-}"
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

if [[ ${#PAIRS[@]} -eq 0 ]]; then
  die "No variables provided. Use --set or one of the named options."
fi

mkdir -p "$(dirname -- "$ENV_FILE")"

if [[ ! -f "$ENV_FILE" && -f "$PROJECT_ROOT/.env.example" ]]; then
  cp "$PROJECT_ROOT/.env.example" "$ENV_FILE"
  log "Created env file from template: $ENV_FILE"
fi

pair=""
for pair in "${PAIRS[@]}"; do
  key="${pair%%=*}"
  value="${pair#*=}"
  if [[ -z "$key" ]]; then
    die "Invalid env key in pair: $pair"
  fi
  upsert_env_var "$ENV_FILE" "$key" "$value"
  log "Set $key in $ENV_FILE"
done

log "Environment configuration updated successfully"
