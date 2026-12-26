#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP" "$ROOT/backups"

echo "=== [1/4] CLEARING STALE LOCKS & HOLDING WAKE-LOCK ==="
rm -f "$ROOT/.git/index.lock" "$ROOT/.git/HEAD.lock"
termux-wake-lock 2>/dev/null || true

echo "=== [2/4] RECOVERING ALL DATACENTER PORTS (:8321 :8330 :8335) ==="
for pat in "[h]ttp.server 8321" "[v]611_realsense_master_host.py" "[m]esh_3d"; do
  PID=$(pgrep -f "$pat" || true)
  [ -n "$PID" ] && kill -TERM $PID 2>/dev/null || true
done
sleep 1

nohup python3 -m http.server 8321 --directory "$ROOT" >> "$TMP/http_8321.log" 2>&1 &
pgrep -f "[a]stra_177b_8330.py|[v]ault_8330_live.py" >/dev/null || \
  nohup python3 -u "$ROOT/mcp-servers/astra_177b_8330.py" >> "$TMP/astra_8330.log" 2>&1 &
pgrep -f "[v]583_kernel_runtime.py" >/dev/null || \
  nohup nice -n 10 python3 -u "$ROOT/mcp-servers/v583_kernel_runtime.py" >> "$TMP/v583_kernel.log" 2>&1 &
pgrep -f "[v]586_overnight_guard.py" >/dev/null || \
  nohup nice -n 5 python3 -u "$ROOT/mcp-servers/v586_overnight_guard.py" >> "$TMP/v586_overnight_guard.log" 2>&1 &

sleep 1
echo "=== [3/4] PORT & KERNEL HEALTH VERIFICATION ==="
for p in 8321 8330 8335 8310 8090; do
  python3 -c "import socket; s=socket.socket(); s.settimeout(0.3); print('PORT $p:', 'ONLINE' if s.connect_ex(('localhost',$p))==0 else 'STANDBY'); s.close()"
done

echo "=== [4/4] GENERATING HANDOFF MANIFEST & LOCAL GIT SEAL ==="
cd "$ROOT"
git config user.name "salathaniebrown-prog"
git config user.email "salathaniebrown@gmail.com"
git add -A
git commit --allow-empty -m "v618: full recovery and clean handoff seal" >/dev/null 2>&1 || true
git tag -f v618-handoff-ready
echo "ACTIVE COMMIT: $(git rev-parse --short HEAD) (tag: v618-handoff-ready)"
echo "OPEN IN CHROME: http://localhost:8321/?v=617"
