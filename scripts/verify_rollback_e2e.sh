#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BASE="$HOME/projects/GIT-BASH"

echo "=== [1/4] Waking 5-Port Spine ==="
bash "$BASE/scripts/guard_8335_hook.sh"
sleep 1

echo "=== [2/4] Sealing Snapshot via HTTP 8335 ==="
curl -sf -X POST http://localhost:8335/api/v1118/seal_snapshot | python3 -c "import sys,json; d=json.load(sys.stdin)['audit_120_v1110']; print('SNAP:', d.get('status'), '| FILES:', d.get('files'), '| SNAPS:', d.get('snapshots'))"

echo "=== [3/4] Executing HTTP Rollback & 5-Port Recovery ==="
curl -sf -X POST http://localhost:8335/api/v1110/rollback | python3 -c "import sys,json; d=json.load(sys.stdin)['audit_120_v1110']; print('ROLLBACK:', d.get('status'), '| RESTORED:', d.get('restored'), '| MS:', d.get('elapsed_ms'), '| PORTS:', d.get('ports'))"

echo "=== [4/4] Verifying 120-Point Audit Score ==="
curl -sf -X POST http://localhost:8335/api/v1110/audit120 | python3 -c "import sys,json; d=json.load(sys.stdin)['audit_120_v1110']; print('AUDIT:', d.get('passed'), '/', d.get('total'), '| MS:', d.get('elapsed_ms'), '| SHA:', d.get('audit_sha'))"
