#!/data/data/com.termux/files/usr/bin/bash
echo "=== ASTRA 5-PORT MESH BROADCAST & LATENCY MATRIX ==="
for PORT in 8321 8310 8322 8088 8090; do
  OUT=$(curl -s -o /dev/null -w "HTTP:%{http_code} TIME:%{time_total}s" --max-time 1.5 "http://localhost:$PORT/" || echo "OFFLINE")
  printf "PORT %-5s -> %s\n" "$PORT" "$OUT"
done
echo "=== VAULT CHAIN HEAD ==="
curl -s "http://localhost:8321/api/vault_chain?seal=1"
echo ""
