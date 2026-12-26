#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

MCP="$HOME/projects/GIT-BASH/mcp-servers"
PORTS=(
  "8355:chronicles_v13_8355.py"
  "8350:master_cmd_8350.py"
  "8340:nexus_nb07_8340.py"
  "8335:exec_lab_8335.py"
  "8330:ue6_ndfc_8330.py"
  "8325:hypermesh_8325.py"
  "8321:mesh_3d.py"
  "8310:ros2_rpc_8310.py"
)

for entry in "${PORTS[@]}"; do
  PORT="${entry%%:*}"
  SCRIPT="${entry##*:}"
  if curl -s -m 1 "http://127.0.0.1:${PORT}/" >/dev/null 2>&1 || nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
    echo "[UP]   :${PORT} ($SCRIPT)"
  else
    echo "[DOWN] :${PORT} ($SCRIPT) -> healing..."
    PAT="[${SCRIPT:0:1}]${SCRIPT:1}"
    PIDS=$(ps aux | grep "$PAT" | awk '{print $2}' || true)
    [ -n "$PIDS" ] && kill -9 $PIDS 2>/dev/null || true
    TARGET=$(find "$HOME/projects/GIT-BASH" -maxdepth 2 -name "$SCRIPT" | head -n 1)
    if [ -n "$TARGET" ]; then
      nohup python3 "$TARGET" > "$PREFIX/tmp/astra_${PORT}.log" 2>&1 &
      sleep 0.5
      echo "[HEAL] :${PORT} launched ($TARGET)"
    else
      echo "[MISS] :${PORT} script $SCRIPT not found"
    fi
  fi
done
