#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"

termux-wake-lock 2>/dev/null || true

probe_port() {
  python3 -c "import socket,sys;s=socket.socket();s.settimeout(0.3);sys.exit(s.connect_ex(('127.0.0.1',$1)))"
}

while true; do
  for PORT in 8310 8321 8330 8335; do
    if ! probe_port "$PORT"; then
      curl -s -X POST "http://127.0.0" >/dev/null 2>&1 || true
    fi
  done
  sleep 5
done
