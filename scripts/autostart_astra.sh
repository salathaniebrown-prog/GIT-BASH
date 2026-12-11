#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
export PYTHONOPTIMIZE=1
export PYTHONDONTWRITEBYTECODE=1
REPO="$HOME/projects/GIT-BASH"
LOCK="$REPO/logs/astra_watchdog.pid"

check_and_spawn() {
  # Enforce single instance of 8113 and 8321 to prevent duplicate RAM bloat
  if [ "$(pgrep -fc "mediapipe_edge_ml.py")" -gt 1 ]; then
    pkill -f "[m]ediapipe_edge_ml.py" 2>/dev/null || true
  fi
  if ! pgrep -f "[m]ediapipe_edge_ml.py" >/dev/null; then
    python3 -O -u "$REPO/mcp-servers/mediapipe_edge_ml.py" </dev/null >> "$REPO/logs/edge_ml_8113.log" 2>&1 &
  fi

  if [ "$(pgrep -fc "mesh_3d.py")" -gt 1 ]; then
    pkill -f "[m]esh_3d.py" 2>/dev/null || true
  fi
  if ! pgrep -f "[m]esh_3d.py" >/dev/null; then
    python3 -O -u "$REPO/mcp-servers/mesh_3d.py" </dev/null >> "$REPO/logs/mesh_3d.log" 2>&1 &
  fi
}

check_and_spawn

if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK" 2>/dev/null)" 2>/dev/null; then
  exit 0
fi

(
  echo $$ > "$LOCK"
  while true; do
    sleep 60
    check_and_spawn
  done
) </dev/null >/dev/null 2>&1 &
