#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP"

# 1. Hand :8321 back from generic http.server to real Mesh3D host
pkill -f "http.server 8321" 2>/dev/null || true
sleep 0.5
if [ -f "$ROOT/mcp-servers/mesh_3d_8321_host.py" ]; then
  nohup python3 -u "$ROOT/mcp-servers/mesh_3d_8321_host.py" >> "$TMP/mesh_3d_8321.log" 2>&1 &
elif [ -f "$ROOT/mcp-servers/mesh_3d.py" ]; then
  nohup python3 -u "$ROOT/mcp-servers/mesh_3d.py" >> "$TMP/mesh_3d_8321.log" 2>&1 &
fi

# 2. Start :8080 Cloud Gateway
[ -f "$ROOT/astra_cloud_gateway_8080.py" ] && ! pgrep -f "[a]stra_cloud_gateway_8080.py" >/dev/null && \
  nohup python3 -u "$ROOT/astra_cloud_gateway_8080.py" >> "$TMP/gateway_8080.log" 2>&1 &

# 3. Locate and start :8090, :8099, and :8472 handlers
for SCRIPT in $(find "$ROOT" -maxdepth 3 -name "*8090*.py" -o -name "*8099*.py" -o -name "*8472*.py"); do
  BASE=$(basename "$SCRIPT")
  pgrep -f "$BASE" >/dev/null || nohup python3 -u "$SCRIPT" >> "$TMP/${BASE%.py}.log" 2>&1 &
done

sleep 2
python3 - << 'PY'
import socket
for p in [8080, 8090, 8099, 8321, 8472]:
    s = socket.socket()
    s.settimeout(0.3)
    print(f":{p} -> {'UP' if s.connect_ex(('127.0.0.1', p)) == 0 else 'DOWN'}")
    s.close()
PY
