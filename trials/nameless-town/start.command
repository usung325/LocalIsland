#!/bin/zsh
# Starts the town's page and prints its links. Double-click it, or over SSH: screen -dmS town ./start.command
# PORT=7182 ./start.command runs it on another port, next to another copy.
# ./start.command stop stops it, wherever it runs. Closing its window or its screen session doesn't.
cd "${0:A:h}" || exit 1
PORT=${PORT:-7180}
PID=$(cat "look/running-$PORT.pid" 2>/dev/null)
[ -n "$PID" ] && ps -p "$PID" -o command= | grep -q "look/server.mjs" || PID=""
if [ "$1" = stop ]; then
  if [ -n "$PID" ]; then kill "$PID" && echo "Stopped."; else echo "It isn't running."; fi
  exit 0
fi
if [ -n "$PID" ]; then echo "It's running already: http://127.0.0.1:$PORT  (to stop it: ./start.command stop)"; exit 0; fi
d=$PWD; while [ "$d" != / ] && [ ! -x "$d/tools/node/bin/node" ]; do d=${d:h}; done
[ "$d" = / ] && { echo "Node isn't where it should be (tools/node/bin/node in the island folder)."; exit 1; }
exec "$d/tools/node/bin/node" look/server.mjs --port $PORT
