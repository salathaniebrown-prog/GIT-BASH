#!/data/data/com.termux/files/usr/bin/bash
DIR="$HOME/projects/GIT-BASH"
mkdir -p "$DIR/.json_vault"

# 1. Start Governor & MCP 8310 Bridge
pgrep -f astra_governor.sh >/dev/null || nohup "$DIR/mcp-servers/astra_governor.sh" >/dev/null 2>&1 &
pgrep -f mcp_8310_bridge.py >/dev/null || nohup python3 "$DIR/mcp-servers/mcp_8310_bridge.py" >"$DIR/.json_vault/mcp_8310.log" 2>&1 &

# 2. Restart Port 8321 Server to apply unlocked write-mode & HUD updates
SRV_SCRIPT=$(grep -rl "8321" "$DIR/mcp-servers/" "$DIR/" 2>/dev/null | grep '\.py$' | head -n 1)
if [ -n "$SRV_SCRIPT" ]; then
  pkill -f "$(basename "$SRV_SCRIPT")" 2>/dev/null || true
  sleep 1
  nohup python3 "$SRV_SCRIPT" >"$DIR/.json_vault/hud_8321.log" 2>&1 &
  echo "[OK] Restarted $SRV_SCRIPT on port 8321 (PID: $!)"
else
  echo "[WARN] Could not auto-detect 8321 Python entrypoint"
fi

sleep 2
echo -n "[8310] " && curl -s http://127.0.0 && echo ""
echo -n "[HEAL] " && curl -s -X POST http://127.0.0 && echo ""
