#!/bin/bash
# Starts Island v2. Double-click it, or run it from Terminal. Ctrl-C stops it.
# The first time, it also makes a key for Yoo Sung and prints the link to open: the page needs one (server/keys.js).
cd "$(dirname "$0")" || exit 1
node=../tools/node/bin/node
if [ $# -eq 0 ] && [ ! -f hornet/keys.json ]; then "$node" server/main.js --key "Yoo Sung" || exit 1; echo; fi
exec "$node" server/main.js "$@"
