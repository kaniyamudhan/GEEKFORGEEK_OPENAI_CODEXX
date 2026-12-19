#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
scripts/build.sh > evidence/build2.log 2>&1
npm test >evidence/browser2.log 2>&1 || { tail -64 evidence/browser2.log; exit 1; }
tail -10 evidence/browser2.log
