#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/common.sh"

SOURCE_DIR="$PROJECT_ROOT"
TARGET_DIR=""
COPY_ENV="true"
INIT_GIT="false"

usage() {
  cat <<'EOF'
Usage: scripts/ops/replicate-template.sh --target-dir <path> [options]

Creates a clean copy of this repository to bootstrap a new project.

Options:
  --target-dir <path>         Destination directory for the replicated project (required)
  --source-dir <path>         Template source directory (default: current repo root)
  --copy-env <true|false>     Copy .env.example to .env.local in target (default: true)
  --init-git <true|false>     Initialize a fresh git repository in target (default: false)
  -h, --help                  Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target-dir)
      TARGET_DIR="${2:-}"
      shift 2
      ;;
    --source-dir)
      SOURCE_DIR="${2:-}"
      shift 2
      ;;
    --copy-env)
      COPY_ENV="$(to_bool "${2:-}")"
      shift 2
      ;;
    --init-git)
      INIT_GIT="$(to_bool "${2:-}")"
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

if [[ -z "$TARGET_DIR" ]]; then
  die "--target-dir is required"
fi

if [[ ! -d "$SOURCE_DIR" ]]; then
  die "Source directory does not exist: $SOURCE_DIR"
fi

mkdir -p "$TARGET_DIR"

if [[ -n "$(find "$TARGET_DIR" -mindepth 1 -maxdepth 1 -print -quit 2>/dev/null)" ]]; then
  die "Target directory is not empty: $TARGET_DIR"
fi

log "Replicating template from $SOURCE_DIR to $TARGET_DIR"

tar \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='coverage' \
  --exclude='*.log' \
  --exclude='dev.db' \
  --exclude='tsconfig.tsbuildinfo' \
  -cf - -C "$SOURCE_DIR" . | tar -xf - -C "$TARGET_DIR"

if [[ "$COPY_ENV" == "true" && -f "$TARGET_DIR/.env.example" && ! -f "$TARGET_DIR/.env.local" ]]; then
  cp "$TARGET_DIR/.env.example" "$TARGET_DIR/.env.local"
  log "Created $TARGET_DIR/.env.local from .env.example"
fi

if [[ "$INIT_GIT" == "true" ]]; then
  (
    cd "$TARGET_DIR"
    git init >/dev/null
  )
  log "Initialized fresh git repository in $TARGET_DIR"
fi

log "Template replication complete"
log "Next step: run scripts/ops/bootstrap-local.sh inside $TARGET_DIR"
