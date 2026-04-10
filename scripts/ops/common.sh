#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
PROJECT_ROOT="$(cd -- "$SCRIPT_DIR/../.." >/dev/null 2>&1 && pwd)"

timestamp() {
  date -u +"%Y-%m-%dT%H:%M:%SZ"
}

log() {
  printf '[%s] %s\n' "$(timestamp)" "$*"
}

warn() {
  printf '[%s] WARN: %s\n' "$(timestamp)" "$*" >&2
}

error() {
  printf '[%s] ERROR: %s\n' "$(timestamp)" "$*" >&2
}

die() {
  error "$*"
  exit 1
}

command_exists() {
  command -v "$1" >/dev/null 2>&1
}

require_commands() {
  local missing=()
  local cmd
  for cmd in "$@"; do
    if ! command_exists "$cmd"; then
      missing+=("$cmd")
    fi
  done

  if ((${#missing[@]} > 0)); then
    die "Missing required commands: ${missing[*]}"
  fi
}

ensure_az_login() {
  if ! az account show >/dev/null 2>&1; then
    die "Azure CLI is not authenticated. Run: az login"
  fi
}

set_az_subscription_if_present() {
  local subscription_id="${1:-}"
  if [[ -n "$subscription_id" ]]; then
    log "Setting Azure subscription: $subscription_id"
    az account set --subscription "$subscription_id" >/dev/null
  fi
}

safe_source_env_file() {
  local env_file="${1:-}"
  if [[ -z "$env_file" || ! -f "$env_file" ]]; then
    return 0
  fi
  set -a
  # shellcheck disable=SC1090
  source "$env_file"
  set +a
}

strip_wrapping_quotes() {
  local value="${1:-}"
  if [[ "$value" =~ ^\".*\"$ ]]; then
    value="${value:1:${#value}-2}"
  elif [[ "$value" =~ ^\'.*\'$ ]]; then
    value="${value:1:${#value}-2}"
  fi
  printf '%s' "$value"
}

trim_spaces() {
  local value="${1:-}"
  value="${value#"${value%%[![:space:]]*}"}"
  value="${value%"${value##*[![:space:]]}"}"
  printf '%s' "$value"
}

to_bool() {
  local value
  value="$(printf '%s' "${1:-}" | tr '[:upper:]' '[:lower:]')"
  case "$value" in
    1|true|yes|y|on) printf 'true' ;;
    *) printf 'false' ;;
  esac
}

upsert_env_var() {
  local env_file="$1"
  local key="$2"
  local raw_value="$3"
  local escaped_value
  local tmp_file

  escaped_value="${raw_value//\\/\\\\}"
  escaped_value="${escaped_value//\"/\\\"}"
  tmp_file="$(mktemp)"

  if [[ -f "$env_file" ]]; then
    awk -v key="$key" -v value="$escaped_value" '
      BEGIN { updated = 0 }
      $0 ~ ("^" key "=") {
        print key "=\"" value "\""
        updated = 1
        next
      }
      { print }
      END {
        if (updated == 0) {
          print key "=\"" value "\""
        }
      }
    ' "$env_file" > "$tmp_file"
  else
    printf '%s="%s"\n' "$key" "$escaped_value" > "$tmp_file"
  fi

  mv "$tmp_file" "$env_file"
}

csv_contains_key() {
  local csv="$1"
  local key="$2"
  local normalized_csv
  normalized_csv=",$(printf '%s' "$csv" | tr -d '[:space:]'),"
  [[ "$normalized_csv" == *",$key,"* ]]
}
