#!/data/data/com.termux/files/usr/bin/bash
DIR="$HOME/projects/GIT-BASH"
mkdir -p "$DIR/json_vault" "$HOME/.ssh/cm"

pgrep -f astra_governor.sh >/dev/null || nohup "$DIR/mcp-servers/astra_governor.sh" >/dev/null 2>&1 &
pgrep -f astra_autopilot_elite.sh >/dev/null || nohup "$DIR/mcp-servers/astra_autopilot_elite.sh" >/dev/null 2>&1 &
pgrep -f mcp_8310_bridge.py >/dev/null || nohup python3 "$DIR/mcp-servers/mcp_8310_bridge.py" >"$DIR/json_vault/mcp_8310.log" 2>&1 &
pgrep -f astra_8088_router.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_8088_router.py" >"$DIR/json_vault/router_8088.log" 2>&1 &
pgrep -f astra_8501_pulse.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_8501_pulse.py" >"$DIR/json_vault/pulse_8501.log" 2>&1 &
pgrep -f astra_telemetry_spine.py >/dev/null || nohup python3 "$DIR/mcp-servers/astra_telemetry_spine.py" >/dev/null 2>&1 &
pgrep -f mesh_3d.py >/dev/null || nohup python3 -u "$DIR/mcp-servers/mesh_3d.py" >"$DIR/json_vault/hud_8321.log" 2>&1 &
pgrep -f "[g]uard_hud_api.py" >/dev/null || setsid python3 "$DIR/mcp-servers/guard_hud_api.py" >/dev/null 2>&1 < /dev/null &
pgrep -x sshd >/dev/null || sshd 2>/dev/null || true

python3 "$DIR/mcp-servers/astra_ssh_mesh.py" >"$DIR/json_vault/ssh_mesh.log" 2>&1
python3 "$DIR/mcp-servers/forever_vault.py" save BOOT_SNAP "8310/8321 stack verified" >>"$DIR/json_vault/vault_boot.log" 2>&1
cat "$DIR/json_vault/ssh_mesh.log"

sleep 1
echo -n "[8310] " && curl -s http://localhost:8310/health || echo "offline"
echo -n "[8321] " && curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:8321/ || echo "offline"
