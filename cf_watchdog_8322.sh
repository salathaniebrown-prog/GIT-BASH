#!/data/data/com.termux/files/usr/bin/bash

PORT=8322
METRICS_PORT=20243
LOG_CF="$TMPDIR/cf_live_${PORT}.log"
LOG_PY="$TMPDIR/astra_${PORT}.log"
OUT_URL="exports/active_cockpit_3d_url.txt"
CHECK_INTERVAL=15
FAIL_THRESHOLD=2

mkdir -p exports
command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock

ensure_backend() {
  if ! curl -sf --max-time 3 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    echo "[$(date +%T)] Backend :${PORT} down -> restarting astra_master_v900.py..."
    pkill -f "astra_master_v900.py" 2>/dev/null || true
    sleep 1
    PYTHONOPTIMIZE=2 MALLOC_ARENA_MAX=2 nohup python3 astra_master_v900.py > "$LOG_PY" 2>&1 &
    sleep 2
  fi
}

start_tunnel() {
  pkill -f "cloudflared.*${PORT}" 2>/dev/null || true
  sleep 1
  rm -f "$LOG_CF"

  nohup cloudflared tunnel \
    --url "http://127.0.0.1:${PORT}" \
    --metrics "127.0.0.1:${METRICS_PORT}" \
    --protocol quic > "$LOG_CF" 2>&1 &

  LIVE_URL=""
  for i in $(seq 1 20); do
    sleep 2
    if grep -qiE "429|Too Many Requests" "$LOG_CF" 2>/dev/null; then
      echo "[$(date +%T)] WARN: Cloudflare 429 rate-limit hit. Cooling down 60s..."
      pkill -f "cloudflared.*${PORT}" 2>/dev/null || true
      sleep 60
      return 1
    fi

    if [ -z "$LIVE_URL" ]; then
      LIVE_URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$LOG_CF" 2>/dev/null | tail -n 1)
    fi

    if [ -n "$LIVE_URL" ]; then
      CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 4 "${LIVE_URL}/health" || echo "000")
      if [ "$CODE" = "200" ]; then
        echo "$LIVE_URL" > "$OUT_URL"
        command -v termux-clipboard-set >/dev/null 2>&1 && printf "%s" "$LIVE_URL" | termux-clipboard-set
        echo "[$(date +%T)] TUNNEL ACTIVE: $LIVE_URL"
        return 0
      fi
    fi
  done

  echo "[$(date +%T)] ERROR: Tunnel failed to propagate."
  return 1
}

ensure_backend
LIVE_URL=""
until start_tunnel; do
  sleep 5
done

FAIL_COUNT=0
while true; do
  sleep "$CHECK_INTERVAL"
  ensure_backend
  CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "${LIVE_URL}/health" || echo "000")

  if [ "$CODE" = "200" ]; then
    FAIL_COUNT=0
  else
    FAIL_COUNT=$((FAIL_COUNT + 1))
    echo "[$(date +%T)] Health check failed (${FAIL_COUNT}/${FAIL_THRESHOLD}) -> HTTP $CODE"
    if [ "$FAIL_COUNT" -ge "$FAIL_THRESHOLD" ]; then
      echo "[$(date +%T)] Rotating dead tunnel..."
      FAIL_COUNT=0
      until start_tunnel; do
        sleep 5
      done
    fi
  fi
done
