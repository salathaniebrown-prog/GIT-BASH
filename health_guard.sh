#!/usr/bin/env bash
cd ~/projects/GIT-BASH
echo "=== ASTRA VDC SPINE HEALTH GUARD [$(date '+%Y-%m-%d %H:%M:%S')] ==="
pm2 jlist | python3 -c '
import sys, json
apps = json.load(sys.stdin)
online = [a for a in apps if a.get("pm2_env",{}).get("status")=="online"]
ram_mb = round(sum(a.get("monit",{}).get("memory",0) for a in online)/1048576, 1)
print("PM2 ONLINE:", f"{len(online)}/{len(apps)}", "| TOTAL SPINE RAM:", ram_mb, "MB")
'
python3 vdc_check.py | grep -E "ONLINE|OWNER"
curl -s http://127.0.0.1:8381 | python3 -c '
import sys, json
d = json.load(sys.stdin)
print("SEALEVEL :8381 | CORES:", d.get("validator_cores"), "| LANES:", d.get("lanes_active"), "| TX:", d.get("tx_executed"), "| PEAK TPS:", d.get("peak_tps"))
'
Z8_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 1 http://127.0.0 || echo "000")
echo " • HP Z8 HOST :8410 (HTTP $Z8_CODE)"
DMA_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 1 http://127.0.0 || echo "000")
echo " • Z8 P2P DMA/PSU :8412 (HTTP $DMA_CODE)"
