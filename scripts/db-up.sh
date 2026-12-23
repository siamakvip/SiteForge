#!/usr/bin/env bash
# Boot the local development PostgreSQL instance using the embedded binaries
# (@embedded-postgres/linux-x64 — PostgreSQL 17.x, no root/docker needed).
#
# - Data directory: .pgdata/ (gitignored), role `siteforge` (superuser, trust
#   auth — dev only), listener bound to 127.0.0.1 on port 5433.
# - The `siteforge` database itself is created on demand by
#   `npx prisma migrate dev` (the role has CREATEDB rights).
# - If your machine already provides PostgreSQL, skip this script and point
#   DATABASE_URL at that instance instead.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA="$ROOT/.pgdata"
BIN="$ROOT/node_modules/@embedded-postgres/linux-x64/native/bin"
PORT="${SITEFORGE_PG_PORT:-5433}"

if [ ! -x "$BIN/initdb" ]; then
  echo "[db-up] embedded-postgres binaries missing — run: npm install" >&2
  exit 1
fi

if [ ! -f "$DATA/PG_VERSION" ]; then
  echo "[db-up] initializing data dir at $DATA ..."
  "$BIN/initdb" -D "$DATA" -U siteforge --no-locale --encoding=UTF8 --auth=trust >/dev/null
  echo "[db-up] data dir created"
fi

if "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
  echo "[db-up] postgres already running (data dir: $DATA)"
else
  echo "[db-up] starting postgres on 127.0.0.1:$PORT ..."
  "$BIN/pg_ctl" -D "$DATA" -l "$DATA/server.log" -o "-p $PORT -c listen_addresses=127.0.0.1" -w start
fi

# Readiness probe (the trimmed bin set ships no pg_isready/psql).
node -e '
const net = require("net");
const port = Number(process.argv[1]);
const s = net.connect({ host: "127.0.0.1", port });
s.setTimeout(3000);
s.on("connect", () => { s.end(); console.log(`[db-up] ready on 127.0.0.1:${port}`); });
s.on("timeout", () => { console.error("[db-up] probe timed out"); process.exit(1); });
s.on("error", () => { console.error("[db-up] not responding"); process.exit(1); });
' "$PORT"

echo "[db-up] DATABASE_URL=postgresql://siteforge@127.0.0.1:$PORT/siteforge"
