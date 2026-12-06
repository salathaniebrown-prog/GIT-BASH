#!/data/data/com.termux/files/usr/bin/bash
set -u

BASE="$HOME/projects/GIT-BASH/mcp-servers"
LOGS="$HOME/projects/GIT-BASH/logs"
mkdir -p "$LOGS"

ensure_proc() {
  local name="$1"
  local script="$2"
  local pidfile="$LOGS/${name}.pid"

  if [ -f "$pidfile" ]; then
    local pid
    pid=$(cat "$pidfile" 2>/dev/null)
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      return 0
    fi
  fi

  nohup python "$BASE/$script" >> "$LOGS/${name}.log" 2>&1 &
  echo $! > "$pidfile"
}

while true; do
  ensure_proc "git_bash_mcp" "git_bash_mcp.py"
  ensure_proc "mesh_hub" "mesh_hub.py"
  sleep 5
done
