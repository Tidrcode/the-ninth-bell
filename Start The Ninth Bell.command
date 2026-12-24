#!/bin/sh
# Double-click to play on this Mac. Close this window to stop.
cd "$(dirname "$0")" || exit 1
if ! curl -s -o /dev/null http://127.0.0.1:5199/; then
  ( sleep 1; open http://localhost:5199/ ) &
  exec python3 -m http.server 5199 --bind 127.0.0.1
fi
open http://localhost:5199/
