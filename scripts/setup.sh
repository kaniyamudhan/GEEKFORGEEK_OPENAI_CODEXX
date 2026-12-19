#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
scripts/doctor.sh
uv sync --frozen
npm ci
scripts/build.sh
.venv/bin/python -c 'import apps.api.main'
if [[ "${1:-}" == --test ]]; then npx playwright install chromium --only-shell; fi
