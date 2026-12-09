#!/data/data/com.termux/files/usr/bin/bash
# ASTRA SPATIAL CORE // Self-Healing Connection & Process Supervisor

LOG_FILE="$PREFIX/tmp/astra_watchdog.log"
BOOT_SCRIPT="$HOME/projects/GIT-BASH/mcp-servers/astra_boot.sh"

termux-wake-lock 2>/dev/null || true

# Raise Android phantom process ceiling if root/su is available
if command -v su >/dev/null 2>&1; then
  su -c "device_config set_sync_disabled_for_tests persistent; device_config put activity_manager max_phantom_processes 2147483647" 2>/dev/null || true
fi

echo "[$(date '+%H:%M:%S')] ASTRA Resilience Daemon active." >> "$LOG_FILE"

while true; do
  # Check if port 8321 responds locally; if not, re-trigger boot sequence
  if ! curl -s --max-time 2 http://127.0.0 >/dev/null 2>&1; then
    echo "[$(date '+%H:%M:%S')] :8321 unreachable — healing stack..." >> "$LOG_FILE"
    termux-wake-lock 2>/dev/null || true
    bash "$BOOT_SCRIPT" >> "$LOG_FILE" 2>&1 &
    sleep 6
  fi
  sleep 4
done
