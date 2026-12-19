#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
if [[ "${1:-}" == --demo ]]; then export SAYO_DATA=$(cat local-data/demo-path); fi
if [[ -f local-data/server.pid ]] && kill -0 "$(cat local-data/server.pid)" 2>/dev/null; then echo 'Already running'; exit 1; fi
[[ -f apps/web/dist/index.html ]] || scripts/build.sh
nohup .venv/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8173 >evidence/server.log 2>&1 </dev/null &
pid=$!
echo "$pid" > local-data/server.pid
for i in {1..60}; do
 sleep .25
 kill -0 "$pid" 2>/dev/null || break
 if curl -fs http://127.0.0.1:8173/api/v1/health && curl -fs http://127.0.0.1:8173/ >/dev/null; then echo ' SAYO http://127.0.0.1:8173'; exit 0; fi
done
cat evidence/server.log
exit 1
