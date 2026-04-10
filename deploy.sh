#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"

echo "This wrapper delegates to scripts/ops/deploy-all.sh"
echo "Tip: set variables in .env.local (see .env.example) before running."

bash "$SCRIPT_DIR/scripts/ops/deploy-all.sh" "$@"
