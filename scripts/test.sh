#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
.venv/bin/ruff check apps tests
.venv/bin/python -m pytest -q
scripts/build.sh
npm test -- "$@"
.venv/bin/python scripts/restart_check.py
