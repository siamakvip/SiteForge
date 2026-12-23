#!/usr/bin/env bash
# SiteForge deploy script — ONE command for the whole deployment.
#
# Usage (SSH):
#   cd /var/www/vhosts/<domain>/httpdocs && bash scripts/deploy.sh
#
# What it does, in order:
#   0. restores prisma/schema.prisma to its committed state, then
#      `git pull --ff-only origin $DEPLOY_BRANCH` (skip the pull itself with
#      DEPLOY_SKIP_PULL=1 — e.g. when Plesk's Git task already pulled; the
#      restore always runs so a stale manual provider patch can never block
#      or corrupt the next deployment)
#   1. npm ci
#   2. derives the Prisma schema from DATABASE_URL and runs db push:
#        postgres…  → writes a gitignored prisma/schema.deploy.prisma with
#                     provider = "postgresql" and uses it for push + client
#        otherwise  → uses prisma/schema.prisma exactly as committed (SQLite)
#   3. npm run build
#   4. Passenger restart signal (tmp/restart.txt)
#
# WHY the derived schema: Prisma does not support `provider = env("…")`, and
# editing schema.prisma by hand on the server makes every `git pull` collide
# with the repo (the error you hit). With this script the tracked file is
# NEVER modified locally — the server-specific provider lives in a generated,
# gitignored file rebuilt from the committed schema on every deploy.

set -euo pipefail
cd "$(dirname "$0")/.."

BRANCH="${DEPLOY_BRANCH:-dev}"

# Make Plesk's Node visible when run from cron/hooks that have a minimal PATH.
if ! command -v node >/dev/null 2>&1; then
  for d in /opt/plesk/node/*/bin; do
    if [ -x "$d/node" ]; then export PATH="$d:$PATH"; break; fi
  done
fi

echo "==> node: $(command -v node) ($(node -v))"

# ---- 0. clean pull -------------------------------------------------------
# A manual `provider = "postgresql"` patch from an older deployment would
# make `git pull --ff-only` fail (or silently get overwritten). Reset ONLY
# that tracked file, then pull. Any other local change is left untouched.
git checkout -- prisma/schema.prisma 2>/dev/null || true

if [ "${DEPLOY_SKIP_PULL:-0}" != "1" ]; then
  echo "==> git pull --ff-only origin ${BRANCH}"
  git pull --ff-only origin "${BRANCH}"
fi

# ---- 1. dependencies -----------------------------------------------------
echo "==> npm ci"
npm ci --no-audit --no-fund

# ---- 2. Prisma schema derived from DATABASE_URL --------------------------
# Read DATABASE_URL from .env without sourcing it (values may contain shell
# metacharacters).
SCHEMA="prisma/schema.prisma"
DBURL="$(grep -E '^DATABASE_URL=' .env 2>/dev/null | tail -1 || true)"
DBURL="${DBURL#DATABASE_URL=}"
DBURL="${DBURL%\"}"; DBURL="${DBURL#\"}"
DBURL="${DBURL%\'}"; DBURL="${DBURL#\'}"

case "$DBURL" in
  postgres*)
    echo "==> DATABASE_URL is PostgreSQL — deriving prisma/schema.deploy.prisma"
    sed 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma \
      > prisma/schema.deploy.prisma
    SCHEMA="prisma/schema.deploy.prisma"
    ;;
  file:*)
    echo "==> DATABASE_URL is SQLite — using prisma/schema.prisma as committed"
    ;;
  "")
    echo "!! WARNING: no DATABASE_URL found in .env — using the committed SQLite schema" >&2
    ;;
  *)
    echo "!! WARNING: unrecognized DATABASE_URL protocol — using the committed SQLite schema" >&2
    ;;
esac

# db push also regenerates the Prisma client from the same --schema.
echo "==> prisma db push (schema: ${SCHEMA})"
npx prisma db push --schema "$SCHEMA"

# ---- 3. build ------------------------------------------------------------
echo "==> next build"
npm run build

# ---- 4. restart ----------------------------------------------------------
echo "==> Passenger restart signal"
mkdir -p tmp && touch tmp/restart.txt

echo "==> deploy done at $(date)"
