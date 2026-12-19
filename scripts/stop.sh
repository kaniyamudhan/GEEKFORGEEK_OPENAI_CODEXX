#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
[[ -f local-data/server.pid ]] || exit 0
pid=$(cat local-data/server.pid)
if [[ "$(ps -p "$pid" -o args= || true)" == *"uvicorn apps.api.main:app --host 127.0.0.1 --port 8173"* && "$(readlink /proc/$pid/cwd)" == "$PWD" ]]; then
 kill -TERM "$pid"
 sleep 1
fi
