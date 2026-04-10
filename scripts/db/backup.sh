#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." >/dev/null 2>&1 && pwd)"
BACKUP_DIR="${DB_BACKUP_DIR:-$ROOT_DIR/backups}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$BACKUP_DIR"

if [[ "${DATABASE_URL:-}" == file:* ]]; then
  DB_PATH="${DATABASE_URL#file:}"
  DB_PATH="${DB_PATH#./}"
  SRC_PATH="$ROOT_DIR/$DB_PATH"
  [[ ! -f "$SRC_PATH" ]] && { echo "SQLite DB not found: $SRC_PATH" >&2; exit 1; }
  cp "$SRC_PATH" "$BACKUP_DIR/sqlite-$TIMESTAMP.db"
  echo "SQLite backup created at $BACKUP_DIR/sqlite-$TIMESTAMP.db"
  exit 0
fi

if [[ "${DATABASE_URL:-}" == postgresql:* || "${DATABASE_URL:-}" == postgres:* ]]; then
  command -v pg_dump >/dev/null 2>&1 || { echo "pg_dump is required for PostgreSQL backup" >&2; exit 1; }
  pg_dump "$DATABASE_URL" > "$BACKUP_DIR/postgres-$TIMESTAMP.sql"
  echo "PostgreSQL backup created at $BACKUP_DIR/postgres-$TIMESTAMP.sql"
  exit 0
fi

echo "Unsupported DATABASE_URL format. Set DATABASE_URL before backup." >&2
exit 1
