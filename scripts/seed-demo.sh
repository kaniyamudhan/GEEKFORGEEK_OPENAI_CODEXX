#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
export SAYO_DATA=$(mktemp -d "$PWD/local-data/demo-XXXXXX")
.venv/bin/python -m scripts.demo
echo "$SAYO_DATA" > local-data/demo-path
echo 'Stop any local server and run scripts/start.sh --demo'
