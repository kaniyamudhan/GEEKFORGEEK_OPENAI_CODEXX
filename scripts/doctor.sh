#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
python3 --version
uv --version
node -v
npm -v
git --version
df -h .
