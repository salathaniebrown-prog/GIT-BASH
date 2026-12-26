#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true

# 1. Kill heavy Node.js PM2 daemon & redundant workers (~110MB reclaimed)
pm2 kill 2>/dev/null || true
pkill -f "mesh_3d.py|trinity_core.py|hud_static_host.py|mesh_telemetry_sync.py|all_ports_mesh_bridge.py|cockpit_8132_srv.py|mediapipe_edge_ml.py|radium_mcp_server.py" 2>/dev/null || true
sleep 1

# 2. Launch ONLY core 8321 Spatial Core & trinity-core with minimal Python bytecode overhead
export PYTHONDONTWRITEBYTECODE=1
export PYTHONOPTIMIZE=2
export MALLOC_ARENA_MAX=2

MESH_HUD_PORT=8321 nohup python3 -OO ~/projects/GIT-BASH/mcp-servers/mesh_3d.py >/dev/null 2>&1 &
nohup python3 -OO ~/live-command-center/trinity_core.py >/dev/null 2>&1 &

sleep 2
echo "[MICRO-INIT OK] Active Python RAM:"
ps -o pid,rss,args -e | grep python3 | grep -v grep
free -h
