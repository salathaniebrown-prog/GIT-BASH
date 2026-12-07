#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
REPO="$HOME/projects/GIT-BASH"
VAULT="$REPO/.json_vault/watchdog_events.json"
LOCK="$HOME/projects/GIT-BASH/logs/astra_watchdog.pid"

log_recovery() {
  python3 - "$VAULT" "$1" "$2" <<'PY'
import sys, os, json, time
vp, svc, port = sys.argv[1], sys.argv[2], int(sys.argv[3])
os.makedirs(os.path.dirname(vp), exist_ok=True)
try:
    events = json.load(open(vp)) if os.path.exists(vp) else []
    if not isinstance(events, list): events = []
except Exception:
    events = []
events.append({"service": svc, "port": port, "event": "RESPAWNED", "ts": round(time.time(), 2), "iso": time.strftime("%Y-%m-%dT%H:%M:%S%z")})
open(vp, "w").write(json.dumps(events[-50:], indent=2))
PY
}

check_and_spawn() {
  if ! ps -ef | grep -v grep | grep -q "mediapipe_edge_ml.py"; then
    python3 -u "$REPO/mcp-servers/mediapipe_edge_ml.py" </dev/null >> "$REPO/logs/edge_ml_8113.log" 2>&1 &
    log_recovery "mediapipe_edge_ml" 8113
  fi
  if ! ps -ef | grep -v grep | grep -q "mesh_3d.py"; then
    python3 -u "$REPO/mcp-servers/mesh_3d.py" </dev/null >> "$REPO/logs/mesh_3d.log" 2>&1 &
    log_recovery "mesh_3d" 8321
  fi
}

check_and_spawn

if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK" 2>/dev/null)" 2>/dev/null; then
  exit 0
fi

(
  echo $$ > "$LOCK"
  while true; do
    sleep 60
    check_and_spawn
  done
) </dev/null >/dev/null 2>&1 &
