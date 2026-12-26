#!/data/data/com.termux/files/usr/bin/bash
set -e

echo "[1/3] Ensuring core mesh (8321) & trinity-core are locked..."
pm2 restart astra-mesh-8321 --max-memory-restart 180M --exp-backoff-restart-delay=3000
sleep 2

echo "[2/3] Bringing up telemetry bus & port bridge with strict RAM caps..."
for app in mesh-30d-bus alstra-ports-mesh hud-host-8098 alstra-cockpit-8132; do
  echo " -> Starting $app (cap: 110M)..."
  pm2 restart "$app" --max-memory-restart 110M --exp-backoff-restart-delay=4000 2>/dev/null || true
  sleep 2
done

echo "[3/3] Saving PM2 state & checking RAM..."
pm2 save
pm2 status
free -h
