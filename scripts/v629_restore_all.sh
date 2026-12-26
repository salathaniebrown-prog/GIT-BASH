#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP" "$ROOT/scripts" "$ROOT/mcp-servers" "$ROOT/backups"

cd "$ROOT"
rm -f .git/index.lock

# 1. Restore all missing tracked files from Git history
if git rev-parse v627-crypto-handoff >/dev/null 2>&1; then
  git checkout v627-crypto-handoff -- .
else
  git checkout HEAD -- .
fi

# 2. Ensure Mesh3D fallback entrypoint exists if untracked
if [ ! -f "$ROOT/hud_3d.html" ] && [ ! -f "$ROOT/mcp-servers/hud_3d.html" ]; then
  cat << 'HTML' > "$ROOT/hud_3d.html"
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>ASTRA MESH3D v629</title></head>
<body style="background:#05080f;color:#00f0ff;font-family:monospace;padding:20px;">
<h2>ASTRA MESH3D SPATIAL COCKPIT — PORT 8321 ONLINE</h2>
<div id="status">Telemetry Link Active on localhost:8321</div>
</body>
</html>
HTML
fi

# 3. Clean stale processes & bind all core ports
pkill -f "http.server 8321" 2>/dev/null || true
pkill -f "mesh_3d.py" 2>/dev/null || true
pkill -f "git_bash_mcp.py" 2>/dev/null || true
pkill -f "vault_8330_live.py" 2>/dev/null || true
pkill -f "v583_kernel_runtime.py" 2>/dev/null || true
sleep 1

# Start Mesh3D (:8321)
if [ -f "$ROOT/mcp-servers/mesh_3d.py" ]; then
  nohup python3 -u "$ROOT/mcp-servers/mesh_3d.py" >> "$TMP/mesh_3d.log" 2>&1 &
else
  nohup python3 -m http.server 8321 --bind localhost --directory "$ROOT" >> "$TMP/mesh_3d.log" 2>&1 &
fi

# Start MCP (:8310)
[ -f "$ROOT/mcp-servers/git_bash_mcp.py" ] && \
  nohup python3 -u "$ROOT/mcp-servers/git_bash_mcp.py" >> "$TMP/mcp_8310.log" 2>&1 &

# Start Crypto Vault (:8330)
[ -f "$ROOT/mcp-servers/vault_8330_live.py" ] && \
  nohup python3 -u "$ROOT/mcp-servers/vault_8330_live.py" >> "$TMP/vault_8330.log" 2>&1 &

# Start Kernel Runtime & x402 (:8335)
if [ -f "$ROOT/mcp-servers/v583_kernel_runtime.py" ]; then
  PYTHONPATH="$ROOT/mcp-servers:$ROOT/mcp-servers/plugins_v623" \
  nohup nice -n 10 python3 -u "$ROOT/mcp-servers/v583_kernel_runtime.py" >> "$TMP/v583_kernel.log" 2>&1 &
fi

sleep 2
echo "=== ACTIVE PORTS ==="
ss -ltn | grep -E "8310|8321|8330|8335|8372" || echo "Checking listeners..."
