#!/usr/bin/env bash
# Installs what Planty needs. Runs once when the codespace is made.
set -euo pipefail
cd "$(dirname "$0")/.."
npx --yes pnpm@10.28.0 install --frozen-lockfile
