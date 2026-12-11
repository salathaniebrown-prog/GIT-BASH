#!/data/data/com.termux/files/usr/bin/bash
command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock || true

LOG_FILE="$HOME/projects/GIT-BASH/logs/keep_8321_alive.log"
URL="http://127.0.0.1:8321/robot-telemetry"
INTERVAL=120
COOLDOWN=60
FAILS=0
LAST_RESTART=0

trim_log() {
  [ -f "$LOG_FILE" ] && tail -n 200 "$LOG_FILE" > "${LOG_FILE}.tmp" && mv "${LOG_FILE}.tmp" "$LOG_FILE"
}

while true; do
  if curl -fsS -m 2 "$URL" >/dev/null 2>&1; then
    FAILS=0
  else
    FAILS=$((FAILS + 1))
    NOW=$(date +%s)
    printf "%s | fail=%d | telemetry unreachable\n" "$(date '+%Y-%m-%d %H:%M:%S')" "$FAILS" >> "$LOG_FILE"

    if [ "$FAILS" -ge 2 ] && [ $((NOW - LAST_RESTART)) -ge "$COOLDOWN" ]; then
      printf "%s | restarting astra-mesh-8321\n" "$(date '+%Y-%m-%d %H:%M:%S')" >> "$LOG_FILE"
      pm2 restart astra-mesh-8321 --update-env >/dev/null 2>&1 || true
      pm2 save >/dev/null 2>&1 || true
      LAST_RESTART=$(date +%s)
      FAILS=0
      trim_log
    fi
  fi
  sleep "$INTERVAL"
done
