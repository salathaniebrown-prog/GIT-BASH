#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true

VAULT_DIR="/data/data/com.termux/files/home/projects/GIT-BASH/vault_deep_memory"
mkdir -p "$VAULT_DIR"
LEDGER="$VAULT_DIR/vault_ledger.ndjson"

echo "[KEEPALIVE] Deep Memory & Socket Supervisor active (PID $$)"
while true; do
  TS=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  CODE=$(curl -s -m 3 -o /dev/null -w "%{http_code}" http://localhost:8321 || echo "000")
  
  if [ "$CODE" != "200" ]; then
    echo "{\"ts\":\"$TS\",\"event\":\"RECOVER_8321\",\"prev_code\":\"$CODE\"}" >> "$LEDGER"
    pm2 restart astra-mesh-8321 --max-memory-restart 180M --exp-backoff-restart-delay=3000 >/dev/null 2>&1
  else
    # Periodic deep-memory state checkpoint (atomic append)
    MEM_FREE=$(free -m | awk '/Mem:/ {print $7}')
    echo "{\"ts\":\"$TS\",\"event\":\"HEARTBEAT_OK\",\"port\":8321,\"avail_mb\":$MEM_FREE}" >> "$LEDGER"
  fi
  sleep 15
done
