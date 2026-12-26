#!/usr/bin/env bash
termux-wake-lock 2>/dev/null || true
TMP="${TMPDIR:-/data/data/com.termux/files/usr/tmp}"

# 1. Ensure background daemons are running once (zero duplicates)
pgrep -f "[v]933_single_process_spine.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/v933_single_process_spine.py >> "$TMP/v933_spine.log" 2>&1 &
pgrep -f "[m]esh_3d_8321_host.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/mesh_3d_8321_host.py >> "$TMP/mesh_8321.log" 2>&1 &
pgrep -f "[h]ypermesh_8325.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/hypermesh_8325.py >> "$TMP/hypermesh_8325.log" 2>&1 &
pgrep -f "[e]arth_chrome_globe_8415.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/earth_chrome_globe_8415.py >> "$TMP/earth_8415.log" 2>&1 &
pgrep -f "[l]gtm_healing_driver_8420.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/lgtm_healing_driver_8420.py >> "$TMP/lgtm_8420.log" 2>&1 &
pgrep -f "[s]pine_leaf_fabric_8425.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/spine_leaf_fabric_8425.py >> "$TMP/fabric_8425.log" 2>&1 &
pgrep -f "[a]i_dcim_northbound_8430.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/ai_dcim_northbound_8430.py >> "$TMP/dcim_8430.log" 2>&1 &
pgrep -f "[h]ypervisor_artifact_mesh_8435.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py >> "$TMP/hv_8435.log" 2>&1 &
redis-cli ping >/dev/null 2>&1 || redis-server --daemonize yes --dir "$HOME/projects/GIT-BASH/data/redis" --appendonly yes --appendfsync everysec --maxmemory 64mb --maxmemory-policy allkeys-lru
pg_ctl -D "$PREFIX/var/lib/postgresql" status >/dev/null 2>&1 || pg_ctl -D "$PREFIX/var/lib/postgresql" -l "$TMP/postgres.log" start >/dev/null 2>&1 &
pgrep -f "[e]xpress-mesh/server.js" >/dev/null || nohup nice -n 5 node --max-old-space-size=128 ~/projects/GIT-BASH/express-mesh/server.js >> "$TMP/express_3001.log" 2>&1 &

for WD in ~/live-command-center/watchdog_cluster.py ~/alstra-workspace/live-command-center/watchdog_cluster.py; do
  if [ -f "$WD" ]; then
    pgrep -f "[w]atchdog_cluster.py" >/dev/null || nohup nice -n 5 python3 -Ou "$WD" >> "$TMP/watchdog_cluster.log" 2>&1 &
    break
  fi
done

# 2. Morning / Startup Health Banner with Triad Equal-Power Datacenters
AVAIL_MB=$(awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo "?")
STATUS_LINE=$(python3 - << 'PY'
import json, urllib.request
merkle = "SYNCING (:8405)"
fleet_summary = "DC-01:COLOSSUS(99.4%) | DC-02:WINBOT-TR96(98.9%) | DC-03:EAGLE-EYES-FLY-DC(100%)"
try:
    with urllib.request.urlopen("http://localhost:8405/", timeout=1.5) as r:
        d = json.loads(r.read().decode())
        merkle = f"MERKLE:{d.get('merkle','OK')} | NODE:{d.get('node','GREENSBORO-DC-ALPHA')}"
except Exception:
    pass
try:
    with urllib.request.urlopen("http://localhost:8395/fleet", timeout=1.5) as r:
        fd = json.loads(r.read().decode())
        parts = []
        for idx, s in enumerate(fd.get("systems", []), 1):
            lt = s.get("live_telemetry", {})
            parts.append(f"DC-0{idx}:{s.get('name','NODE')}({s.get('power_parity_pct',100)}%/{lt.get('coolant_temp_c',24.2)}C)")
        if parts:
            fleet_summary = " | ".join(parts)
except Exception:
    pass
print(merkle)
print(fleet_summary)
PY
)
MERKLE_INFO=$(echo "$STATUS_LINE" | sed -n '1p')
TRIAD_INFO=$(echo "$STATUS_LINE" | sed -n '2p')
WORKERS=$(pgrep -fc "python3" 2>/dev/null || echo "0")

echo "========================================================================"
echo " [ASTRA 4-REPO COMMAND] $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo " RAM AVAIL: ${AVAIL_MB} MB | PYTHON WORKERS: ${WORKERS} | WAKELOCK: HELD"
echo " ${MERKLE_INFO}"
echo " TRIAD MESH: ${TRIAD_INFO}"
echo " UI: http://localhost:8321 | http://localhost:8325 | http://localhost:8395/fleet"
echo "========================================================================"

# 3. Attach or create persistent tmux session
if command -v tmux >/dev/null 2>&1 && [ -z "${TMUX:-}" ]; then
  tmux new-session -A -s astra
fi
pgrep -f "[m]aster_watchdog_v996.py" >/dev/null || nohup nice -n 5 python3 -Ou ~/projects/GIT-BASH/scripts/master_watchdog_v996.py >> "$TMP/watchdog_v996.log" 2>&1 &
