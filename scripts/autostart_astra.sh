#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
REPO="$HOME/projects/GIT-BASH"
LOCK="$REPO/logs/watchdog.pid"
mkdir -p "$REPO/logs"
cd "$REPO" || exit 0

spawn_missing() {
  if ! ps -ef | grep -v grep | grep -q "mediapipe_edge_ml.py"; then
    python3 -u "$REPO/mcp-servers/mediapipe_edge_ml.py" </dev/null >> "$REPO/logs/edge_ml_8113.log" 2>&1 &
  fi
  if ! ps -ef | grep -v grep | grep -q "mesh_3d.py"; then
    python3 -u "$REPO/mcp-servers/mesh_3d.py" </dev/null >> "$REPO/logs/mesh_3d.log" 2>&1 &
  fi
}

spawn_missing

if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK" 2>/dev/null)" 2>/dev/null; then
  exit 0
fi

(
  while true; do
    sleep 60
    spawn_missing
  done
) </dev/null >/dev/null 2>&1 &
echo $! > "$LOCK"
