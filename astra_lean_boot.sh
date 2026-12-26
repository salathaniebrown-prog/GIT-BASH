#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
pkill -9 -f "proot|ubuntu|ros2|vault_ledger_v147|trinity_core|mediapipe_edge_ml|mesh_3d|coinbase_ws_lite|astra_247_guard" 2>/dev/null || true
sleep 1
export PYTHONDONTWRITEBYTECODE=1
export MALLOC_ARENA_MAX=2

# 24/7 Zero-Overhead Watchdog (<2MB RSS)
nohup bash -c '
  exec -a astra_247_guard bash -s << "INNER"
  while true; do
    pgrep -f "coinbase_ws_lite.py" >/dev/null || nohup python3 ~/projects/GIT-BASH/mcp-servers/coinbase_ws_lite.py > "$TMPDIR/cb_ws.log" 2>&1 &
    CODE=$(curl -s -m 2 -o /dev/null -w "%{http_code}" http://localhost:8321 || echo "000")
    if [ "$CODE" != "200" ]; then
      pkill -9 -f "mesh_3d.py" 2>/dev/null || true
      MESH_HUD_PORT=8321 nohup python3 ~/projects/GIT-BASH/mcp-servers/mesh_3d.py > "$TMPDIR/mesh_8321.log" 2>&1 &
    fi
    sleep 15
  done
INNER
' >/dev/null 2>&1 &

sleep 3
curl -s -o /dev/null -w "Port 8321 HTTP Status: %{http_code}\n" http://localhost:8321
free -h
