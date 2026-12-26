#!/usr/bin/env bash
termux-wake-lock 2>/dev/null || true
TMP="${TMPDIR:-/data/data/com.termux/files/usr/tmp}"

pgrep -f "[v]933_single_process_spine.py" >/dev/null || nohup nice -n 5 python3 -u ~/projects/GIT-BASH/mcp-servers/v933_single_process_spine.py >> "$TMP/v933_spine.log" 2>&1 &
pgrep -f "[m]esh_3d_8321_host.py" >/dev/null || nohup nice -n 5 python3 -u ~/projects/GIT-BASH/mcp-servers/mesh_3d_8321_host.py >> "$TMP/mesh_8321.log" 2>&1 &
pgrep -f "[h]ypermesh_8325.py" >/dev/null || nohup nice -n 5 python3 -u ~/projects/GIT-BASH/mcp-servers/hypermesh_8325.py >> "$TMP/hypermesh_8325.log" 2>&1 &
pgrep -f "[e]arth_chrome_globe_8415.py" >/dev/null || nohup nice -n 5 python3 -u ~/projects/GIT-BASH/mcp-servers/earth_chrome_globe_8415.py >> "$TMP/earth_8415.log" 2>&1 &

echo "[✓] ASTRA UNIFIED SPINE + :8321 + :8325 ONLINE"
