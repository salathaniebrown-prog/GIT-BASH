#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
pkill -9 -f "[g]uard_hud_api.py" 2>/dev/null || true
pkill -9 -f "[s]olar_grid_ws_bridge.py" 2>/dev/null || true
sleep 1
nohup python3 ~/projects/GIT-BASH/mcp-servers/guard_hud_api.py > ~/projects/GIT-BASH/port_8323.log 2>&1 &
nohup python3 -u ~/projects/GIT-BASH/solar_grid_ws_bridge.py > ~/projects/GIT-BASH/solar_grid.log 2>&1 &
sleep 2
curl -s http://localhost:8323/cellular-ai | head -n 8
curl -s http://localhost:8323/neuro-telemetry | head -n 8
