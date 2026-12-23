#!/usr/bin/env bash
# SiteForge — Plesk Git Deployment post-pull script.
#
# ROLE
#   This script is built to run as a Plesk **Additional deployment action**
#   (Websites & Domains → Git → repository settings → "Additional deployment
#   actions" → `bash scripts/deploy.sh`). Plesk owns ALL git operations —
#   clone, pull, checkout, file sync. This script NEVER touches git and does
#   NOT require a .git directory: it only builds and restarts whatever files
#   Plesk placed into the deployment directory.
#
# STEPS (fail fast — the first failing step aborts the run)
#   1/6  npm ci                     fresh dependency install
#   2/6  prisma generate            Prisma Client generation
#   3/6  prisma db push             apply the schema to the database
#   4/6  prisma db seed             seed (idempotent upserts — safe to re-run)
#   5/6  next build                 production build (this is what ships a release)
#   6/6  Passenger restart          tmp/restart.txt — Plesk Node.js apps restart
#                                   on this signal
#
# PRISMA PROVIDER
#   Prisma does not support `provider = env("…")`. When DATABASE_URL starts
#   with `postgres`, the committed SQLite schema is copied to a GITIGNORED
#   prisma/schema.deploy.prisma with provider = "postgresql", and that file
#   is used for generate + push. The tracked schema.prisma is never modified,
#   so Plesk's pulls can never collide with a hand-patched provider.
#
# USER
#   If started as root, the script re-executes itself as the system user who
#   owns the project directory (the Plesk subscription user), so every file
#   and database operation runs as that user — never root. Override the user
#   with DEPLOY_USER=<username> if needed.
#
# NODE
#   Pinned to Plesk's Node.js 24 at /opt/plesk/node/24/bin.

set -Eeuo pipefail

# ---- locate the project (independent of the caller's working directory) ---
SOURCE="${BASH_SOURCE[0]:-$0}"
while [ -L "$SOURCE" ]; do # resolve symlinks to the real script location
  DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  case "$SOURCE" in /*) ;; *) SOURCE="$DIR/$SOURCE" ;; esac
done
APP_DIR="$(cd -P "$(dirname "$SOURCE")/.." && pwd)"
cd "$APP_DIR"

STEP=""

fail() {
  echo "" >&2
  echo "!! DEPLOYMENT FAILED — step: ${STEP:-unknown}" >&2
  echo "   $1" >&2
  exit 1
}

trap 'fail "command failed (line $LINENO). Fix the cause above and re-run: bash scripts/deploy.sh"' ERR

# ---- run as the domain system user, never root -----------------------------
if [ "$(id -u)" = "0" ]; then
  RUN_AS="${DEPLOY_USER:-$(stat -c '%U' "$APP_DIR" 2>/dev/null || true)}"
  if [ -z "$RUN_AS" ] || [ "$RUN_AS" = "root" ]; then
    fail "could not determine the domain system user (owner of $APP_DIR).
   Log in as the subscription's system user and run this script again,
   or set the user explicitly: DEPLOY_USER=<plesk-user> bash scripts/deploy.sh"
  fi
  echo "==> invoked as root — re-executing as system user '${RUN_AS}'"
  if command -v runuser >/dev/null 2>&1; then
    exec runuser -u "$RUN_AS" -- /bin/bash "$SOURCE" "$@"
  elif command -v sudo >/dev/null 2>&1; then
    exec sudo -H -u "$RUN_AS" /bin/bash "$SOURCE" "$@"
  fi
  fail "neither 'runuser' nor 'sudo' is available, and running as root is not allowed.
   Log in as the subscription system user and run this script directly."
fi

# ---- Node.js 24 from Plesk (pinned) ----------------------------------------
NODE_HOME="/opt/plesk/node/24"
if [ ! -x "$NODE_HOME/bin/node" ]; then
  fail "Node.js 24 not found at $NODE_HOME/bin/node.
   Install Node.js 24 in Plesk first (Websites & Domains → Node.js, version 24),
   then re-run this script."
fi
export PATH="$NODE_HOME/bin:$PATH"
case "$(node -v)" in
  v24*) ;;
  *)
    fail "$NODE_HOME/bin/node reports version '$(node -v)' — expected a v24.x runtime."
    ;;
esac
echo "==> node $(node -v) at $(command -v node)"
echo "==> app dir: $APP_DIR (user: $(id -un))"

# ---- Prisma schema derived from DATABASE_URL --------------------------------
# Read DATABASE_URL from .env without sourcing it (values may contain shell
# metacharacters).
SCHEMA="prisma/schema.prisma"
DBURL="$(grep -E '^DATABASE_URL=' .env 2>/dev/null | tail -1 || true)"
DBURL="${DBURL#DATABASE_URL=}"
DBURL="${DBURL%\"}"; DBURL="${DBURL#\"}"
DBURL="${DBURL%\'}"; DBURL="${DBURL#\'}"

case "$DBURL" in
  postgres*)
    echo "==> DATABASE_URL is PostgreSQL — deriving gitignored prisma/schema.deploy.prisma"
    sed 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma \
      > prisma/schema.deploy.prisma
    SCHEMA="prisma/schema.deploy.prisma"
    ;;
  file:*)
    echo "==> DATABASE_URL is SQLite — using prisma/schema.prisma as committed"
    ;;
  "")
    fail "no DATABASE_URL found in .env (create .env from .env.example first)."
    ;;
  *)
    fail "unrecognized DATABASE_URL protocol in .env — expected postgresql:// or file:"
    ;;
esac

# ---- deployment steps -------------------------------------------------------

STEP="1/6 npm ci"
echo "==> [1/6] npm ci"
npm ci --no-audit --no-fund
PRISMA="./node_modules/.bin/prisma"

STEP="2/6 prisma generate"
echo "==> [2/6] prisma generate (schema: ${SCHEMA})"
"$PRISMA" generate --schema "$SCHEMA"

STEP="3/6 prisma db push"
echo "==> [3/6] prisma db push (schema: ${SCHEMA})"
"$PRISMA" db push --skip-generate --schema "$SCHEMA"

STEP="4/6 prisma db seed"
echo "==> [4/6] prisma db seed (idempotent)"
"$PRISMA" db seed

STEP="5/6 next build"
echo "==> [5/6] npm run build"
npm run build

STEP="6/6 Passenger restart"
echo "==> [6/6] Passenger restart signal (tmp/restart.txt)"
mkdir -p tmp
touch tmp/restart.txt

STEP=""
echo "==> deploy done at $(date)"
