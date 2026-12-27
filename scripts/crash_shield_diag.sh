#!/usr/bin/env bash
set -euo pipefail

echo "=== [1] STORAGE & INODE HEADROOM ==="
df -h ~ | tail -n 1

echo "=== [2] ACTIVE TERMUX PID COUNT (SAFE < 24) ==="
PID_CNT=$(ps -e 2>/dev/null | wc -l || echo 0)
echo "Current visible processes: $PID_CNT"

echo "=== [3] MEMORY & SWAP PRESSURE ==="
free -m 2>/dev/null || cat /proc/meminfo | head -n 5

echo "=== [4] LARGEST FILES IN HOME (>50MB) ==="
find ~ -maxdepth 4 -type f -size +50M -exec ls -lh {} + 2>/dev/null | head -n 10 || true
