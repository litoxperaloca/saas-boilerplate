#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." >/dev/null 2>&1 && pwd)"
BACKUP_FILE="${1:-}"

if [[ -z "$BACKUP_FILE" ]]; then
  echo "Usage: scripts/db/restore.sh <backup-file>" >&2
  exit 1
fi

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

if [[ "${DATABASE_URL:-}" == file:* ]]; then
  DB_PATH="${DATABASE_URL#file:}"
  DB_PATH="${DB_PATH#./}"
  DEST_PATH="$ROOT_DIR/$DB_PATH"
  cp "$BACKUP_FILE" "$DEST_PATH"
  echo "SQLite DB restored to $DEST_PATH"
  exit 0
fi

if [[ "${DATABASE_URL:-}" == postgresql:* || "${DATABASE_URL:-}" == postgres:* ]]; then
  command -v psql >/dev/null 2>&1 || { echo "psql is required for PostgreSQL restore" >&2; exit 1; }
  psql "$DATABASE_URL" < "$BACKUP_FILE"
  echo "PostgreSQL restore complete from $BACKUP_FILE"
  exit 0
fi

echo "Unsupported DATABASE_URL format. Set DATABASE_URL before restore." >&2
exit 1
