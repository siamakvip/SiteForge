#!/usr/bin/env bash
# Stop the local development PostgreSQL instance started by db-up.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA="$ROOT/.pgdata"
BIN="$ROOT/node_modules/@embedded-postgres/linux-x64/native/bin"

if [ ! -d "$DATA" ]; then
  echo "[db-down] no data dir — nothing to stop"
  exit 0
fi

"$BIN/pg_ctl" -D "$DATA" -m fast stop || true
echo "[db-down] stopped"
