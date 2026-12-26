#!/data/data/com.termux/files/usr/bin/bash
set -e

BASE_DIR="$HOME/projects/GIT-BASH"
PID_FILE="$HOME/.astra_pids/v1130_edge_cloud.pid"
LOG_FILE="$BASE_DIR/logs/v1130_edge_cloud.log"

command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock || true

if [ -f "$PID_FILE" ]; then
  OLD_PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    kill -TERM "$OLD_PID" 2>/dev/null || true
    sleep 1
  fi
fi

nohup python3 "$BASE_DIR/scripts/v1134_global_core.py" >> "$LOG_FILE" 2>&1 &
sleep 1.5

python3 -c '
import socket
ports = [8321, 8325, 8366, 8372]
status = {p: ("UP" if socket.socket().connect_ex(("127.0.0.1", p)) == 0 else "DOWN") for p in ports}
print("PERMANENT PORTS:", status)
'
