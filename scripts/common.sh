#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
export PLAYWRIGHT_BROWSERS_PATH="$PWD/local-data/browsers" UV_CACHE_DIR="$PWD/local-data/uv"
mkdir -p local-data evidence
chmod 700 local-data evidence
