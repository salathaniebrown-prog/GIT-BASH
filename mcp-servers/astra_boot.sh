#!/data/data/com.termux/files/usr/bin/bash
DIR="$HOME/projects/GIT-BASH"
mkdir -p "$DIR/.json_vault"
pgrep -f astra_governor.sh >/dev/null || nohup "$DIR/mcp-servers/astra_governor.sh" >/dev/null 2>&1 &
pgrep -f mcp_8310_bridge.py >/dev/null || nohup python3 "$DIR/mcp-servers/mcp_8310_bridge.py" >"$DIR/.json_vault/mcp_8310.log" 2>&1 &
sleep 1
curl -s http://127.0.0 && echo ""
