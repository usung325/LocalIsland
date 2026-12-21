#!/bin/bash
# Starts Island v2. Double-click it, or run it from Terminal. Ctrl-C stops it.
cd "$(dirname "$0")" || exit 1
exec ../tools/node/bin/node server/main.js "$@"
