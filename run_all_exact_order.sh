#!/data/data/com.termux/files/usr/bin/bash
set -e

BASE="/data/data/com.termux/files/home/projects/GIT-BASH"
cd "$BASE" || exit 1

echo "[1/6] Holding Termux wake-lock & purging heavy PM2/proot/ROS2 RAM hogs..."
termux-wake-lock 2>/dev/null || true
pm2 kill 2>/dev/null || true
pkill -9 -f "proot|ubuntu|ros2|vault_ledger_v147|trinity_core|mediapipe_edge_ml|mesh_3d" 2>/dev/null || true
sleep 1

echo "[2/6] Verifying clean file endings & Python syntax..."
python3 - << 'PY'
from pathlib import Path
base = Path("/data/data/com.termux/files/home/projects/GIT-BASH")
targets = Array = [
    "mcp-servers/mesh_3d.py",
    "mcp-servers/governance_gate.py",
    "mcp-servers/hud_3d.html",
    "static/v269_governance_badge.js",
    "static/v270_multi_domain_bridge.js",
    "static/v271_spatial_arcs_vault.js",
    "static/v272_ai_studio_console.js"
]
for rel in targets:
    p = base / rel
    if p.exists():
        p.write_text(p.read_text(errors="ignore").rstrip() + "\n")
PY
python3 -m py_compile "$BASE/mcp-servers/mesh_3d.py" "$BASE/mcp-servers/governance_gate.py"

echo "[3/6] Sealing SHA-256 Governance Ledger (GOV-V261.1)..."
python3 "$BASE/mcp-servers/governance_gate.py"

echo "[4/6] Locking local Git-Bash checkpoint (zero remote push)..."
git add -A
git commit -m "Exact-order full build lock: GOV-V261.1, Multi-Domain, Orbital Arcs, AI Studio + Lean Boot" || true

echo "[5/6] Starting lean Spatial Core on http://localhost:8321..."
export PYTHONDONTWRITEBYTECODE=1
export MALLOC_ARENA_MAX=2
MESH_HUD_PORT=8321 nohup python3 "$BASE/mcp-servers/mesh_3d.py" > "$TMPDIR/mesh_8321.log" 2>&1 &
sleep 2

echo "[6/6] Verifying all live endpoints & free RAM..."
curl -s -o /dev/null -w " -> HUD Root (:8321): HTTP %{http_code}\n" http://localhost:8321
curl -s -o /dev/null -w " -> Governance API:    HTTP %{http_code}\n" http://localhost:8321/api/governance
curl -s -o /dev/null -w " -> Multi-Domain API:  HTTP %{http_code}\n" http://localhost:8321/api/multi_domain_telemetry
curl -s -o /dev/null -w " -> AI Studio + MCP:   HTTP %{http_code}\n" "http://localhost:8321/api/ai_studio_mcp?cmd=git_status"
free -h
