#!/data/data/com.termux/files/usr/bin/bash
set -u
BASE="$HOME/projects/GIT-BASH/mcp-servers"
LOGS="$HOME/projects/GIT-BASH/logs"
mkdir -p "$LOGS"
LAST_HR=""

ensure_proc() {
  local name="$1" script="$2" pidfile="$LOGS/${name}.pid"
  if [ -f "$pidfile" ]; then
    local pid; pid=$(cat "$pidfile" 2>/dev/null)
    [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && return 0
  fi
  nohup python "$BASE/$script" >> "$LOGS/${name}.log" 2>&1 &
  echo $! > "$pidfile"
}

while true; do
  ensure_proc "git_bash_mcp" "git_bash_mcp.py"
  ensure_proc "mesh_3d" "mesh_3d.py"
  "$BASE/hyper_solar_telemetry.sh" >/dev/null 2>&1 || true
  "$BASE/satellite_telemetry.sh" >/dev/null 2>&1 || true
  python "$BASE/json_watchdog.py" >/dev/null 2>&1 || true
  CUR_HR=$(date +%Y%m%d%H)
  if [ "$CUR_HR" != "$LAST_HR" ] && [ -f "$BASE/.env.smtp" ]; then
    python -c "import sys; sys.path.insert(0,'$BASE'); import mesh_3d, telemetry_spine; telemetry_spine.sync_email(mesh_3d.snap()['manifest'])" >> "$LOGS/email_sync.log" 2>&1 && LAST_HR="$CUR_HR"
  fi
  sleep 4
done
