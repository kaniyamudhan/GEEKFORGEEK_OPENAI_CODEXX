#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
: "${1:?provide a SQLite backup path}"
target=$(mktemp -d "$PWD/local-data/restore-XXXXXX")
.venv/bin/python - "$1" "$target" <<'PY'
from pathlib import Path
import sys,sqlite3
db=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
assert db.execute("pragma integrity_check").fetchone()[0]=='ok'
out=sqlite3.connect(sys.argv[2]+'/sayo.db')
db.backup(out)
out.execute('delete from sessions')
out.commit()
PY
echo "Restored separately. Stop server then run SAYO_DATA=$target scripts/start.sh"
