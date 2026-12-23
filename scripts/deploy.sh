#!/usr/bin/env bash
# SiteForge deploy script — run after `git pull` on the Plesk server.
#
# Usage (SSH):
#   cd /var/www/vhosts/<domain>/httpdocs && bash scripts/deploy.sh
#
# Or wire it into Plesk → Git → "Additional deploy actions" so Plesk runs it
# after every pull. It is idempotent and safe to re-run.
#
# Steps: npm ci → prisma db push → npm run build → Passenger restart signal.
# `git pull` itself is NOT done here (Plesk's git task or you do it) so that
# running it twice never creates a merge conflict.

set -euo pipefail
cd "$(dirname "$0")/.."

# Make Plesk's Node visible when run from cron/hooks that have a minimal PATH.
if ! command -v node >/dev/null 2>&1; then
  for d in /opt/plesk/node/*/bin; do
    if [ -x "$d/node" ]; then export PATH="$d:$PATH"; break; fi
  done
fi

echo "==> node: $(command -v node) ($(node -v))"

echo "==> npm ci"
npm ci --no-audit --no-fund

echo "==> prisma db push"
npx prisma db push

echo "==> next build"
npm run build

echo "==> Passenger restart signal"
mkdir -p tmp && touch tmp/restart.txt

echo "==> deploy done at $(date)"
