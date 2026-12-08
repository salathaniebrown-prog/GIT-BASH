#!/data/data/com.termux/files/usr/bin/bash
DIR="$HOME/projects/GIT-BASH"
mkdir -p "$DIR/.json_vault" "$HOME/.ssh/cm"

# 1. Start Resource Governor & MCP 8310 Bridge
pgrep -f astra_governor.sh >/dev/null || nohup "$DIR/mcp-servers/astra_governor.sh" >/dev/null 2>&1 &
pgrep -f astra_autopilot_elite.sh >/dev/null || nohup "$DIR/mcp-servers/astra_autopilot_elite.sh" >/dev/null 2>&1 &
pgrep -f mcp_8310_bridge.py >/dev/null || nohup python3 "$DIR/mcp-servers/mcp_8310_bridge.py" >"$DIR/.json_vault/mcp_8310.log" 2>&1 &
pgrep -f astra_8088_router.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_8088_router.py" >"$DIR/.json_vault/router_8088.log" 2>&1 &
pgrep -f astra_8501_pulse.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_8501_pulse.py" >"$DIR/.json_vault/pulse_8501.log" 2>&1 &
pgrep -f astra_telemetry_spine.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_telemetry_spine.py" >/dev/null 2>&1 &
pgrep -x sshd >/dev/null || sshd 2>/dev/null || true
ssh -o BatchMode=yes -f -N cmd-center 2>/dev/null || true

# 2. Pool SSH ControlMaster Memory & Lock 8088 Model Inference Tunnel
python3 "$DIR/mcp-servers/astra_ssh_mesh.py" >"$DIR/.json_vault/ssh_mesh.log" 2>&1
cat "$DIR/.json_vault/ssh_mesh.log"

# 3. Restart Port 8321 Spatial Core Server
SRV_SCRIPT="$DIR/mcp-servers/git_bash_mcp.py"
if [ -f "$SRV_SCRIPT" ]; then
  pkill -f "git_bash_mcp.py" 2>/dev/null || true
  sleep 1
  cd "$DIR" && nohup python3 "$SRV_SCRIPT" >"$DIR/.json_vault/hud_8321.log" 2>&1 &
  echo "[OK] Restarted git_bash_mcp.py on port 8321 (PID: $!)"
fi

sleep 2
echo -n "[8310] " && curl -s http://127.0.0 && echo ""
echo -n "[HEAL] " && curl -s -X POST http://127.0.0 && echo ""
