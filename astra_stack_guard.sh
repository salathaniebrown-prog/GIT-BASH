#!/usr/bin/env bash
REPO="$HOME/projects/GIT-BASH"
LOGD="${PREFIX:-$TMPDIR}"
CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 1 "http://localhost:8395/api/deck/all" || true)
if [ "$CODE" != "200" ]; then
  pkill -9 -f "astra_hypervisor_single.py" 2>/dev/null || true
  nohup python3 -u "$REPO/mcp-servers/astra_hypervisor_single.py" >> "$LOGD/astra_hyper.log" 2>&1 &
  sleep 1
  echo "[REVIVED] 11-PORT FULL-STACK HYPERVISOR"
else
  echo "[HEALTHY] 11-PORT FULL-STACK HYPERVISOR (HTTP 200)"
fi
