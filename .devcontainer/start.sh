#!/usr/bin/env bash
# Prepares settings and the database, then runs the website and the reminder worker.
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm() { npx --yes pnpm@10.28.0 "$@"; }

if [ -n "${CODESPACE_NAME:-}" ]; then
  address="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
else
  address="http://localhost:3000"
fi
export BETTER_AUTH_URL="${BETTER_AUTH_URL:-$address}"

ready() {
  echo
  echo "Planty is running. Open: $BETTER_AUTH_URL"
  echo "Keep this window open while you test."
}
if curl -sf -o /dev/null http://localhost:3000/login; then ready; exit 0; fi

# Secrets for this copy only. The file is ignored by git.
if [ ! -f .env ]; then
  read -r public private < <(node -e 'const k=require("web-push").generateVAPIDKeys();console.log(k.publicKey,k.privateKey)')
  (umask 077; cat > .env <<SETTINGS
DATABASE_URL=${DATABASE_URL:-postgres://planty:planty@localhost:5432/planty}
BETTER_AUTH_SECRET=$(openssl rand -base64 32)
VAPID_PUBLIC_KEY=$public
VAPID_PRIVATE_KEY=$private
SETTINGS
  )
fi

echo "Preparing the database…"
for attempt in $(seq 1 30); do
  pnpm db:migrate && break
  [ "$attempt" -lt 30 ] || exit 1
  sleep 2
done

version="$(git rev-parse HEAD)"
if [ "$(cat .next/planty-version 2>/dev/null || true)" != "$version" ]; then
  echo "Building Planty. This takes a few minutes the first time…"
  pnpm build
  echo "$version" > .next/planty-version
fi

pnpm start &
web=$!
until curl -sf -o /dev/null http://localhost:3000/login; do
  kill -0 "$web" 2>/dev/null || exit 1
  sleep 1
done
pnpm worker &
ready
wait "$web"
