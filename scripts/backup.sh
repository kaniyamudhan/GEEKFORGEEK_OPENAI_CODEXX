#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
.venv/bin/python - <<'PY'
import sqlite3,time
name=f"local-data/backup-{time.time_ns()}.db"
sqlite3.connect('file:local-data/sayo.db?mode=ro',uri=True).backup(sqlite3.connect(name))
print(name)
PY
