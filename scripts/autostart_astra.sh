#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
REPO="$HOME/projects/GIT-BASH"
cd "$REPO" || exit 0

if ! ps -ef | grep -v grep | grep -q "mediapipe_edge_ml.py"; then
  python3 -u "$REPO/mcp-servers/mediapipe_edge_ml.py" </dev/null >> "$REPO/logs/edge_ml_8113.log" 2>&1 &
fi

if ! ps -ef | grep -v grep | grep -q "mesh_3d.py"; then
  python3 -u "$REPO/mcp-servers/mesh_3d.py" </dev/null >> "$REPO/logs/mesh_3d.log" 2>&1 &
fi
