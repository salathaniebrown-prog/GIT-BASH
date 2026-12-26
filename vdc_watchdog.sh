#!/data/data/com.termux/files/usr/bin/bash
PROJECT_DIR="$HOME/projects/GIT-BASH"
LOG_FILE="$TMPDIR/vdc_unified.log"
PID_FILE="$TMPDIR/vdc_unified.pid"

export PYTHONPATH="$PROJECT_DIR"
cd "$PROJECT_DIR"
termux-wake-lock 2>/dev/null || true

if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    exit 0
fi

echo "$$" > "$PID_FILE"
trap 'rm -f "$PID_FILE"; termux-wake-unlock 2>/dev/null || true' EXIT

while true; do
    python3 -u "$PROJECT_DIR/vdc_unified_core.py" >> "$LOG_FILE" 2>&1
    echo "[$(date '+%H:%M:%S')] Restarting in 2s..." >> "$LOG_FILE"
    sleep 2
done
