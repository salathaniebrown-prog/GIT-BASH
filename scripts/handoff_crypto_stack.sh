#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP" "$ROOT/backups"

termux-wake-lock 2>/dev/null || true
rm -f "$ROOT/.git/index.lock"

pgrep -f "[h]ttp.server 8321" >/dev/null || \
  nohup python3 -m http.server 8321 --directory "$ROOT" >> "$TMP/http_8321.log" 2>&1 &

pgrep -f "[v]ault_8330_live.py" >/dev/null || \
  nohup python3 -u "$ROOT/mcp-servers/vault_8330_live.py" >> "$TMP/vault_8330.log" 2>&1 &

pgrep -f "[v]583_kernel_runtime.py" >/dev/null || \
  PYTHONPATH="$ROOT/mcp-servers:$ROOT/mcp-servers/plugins_v623" \
  nohup nice -n 10 python3 -u "$ROOT/mcp-servers/v583_kernel_runtime.py" >> "$TMP/v583_kernel.log" 2>&1 &

sleep 1
echo "=== CRYPTO & x402 SETTLEMENT LIVE STATE ==="
curl -s http://localhost:8335/ | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps({'crypto_x402':d.get('crypto_x402'),'wisdom':d.get('wisdom_governor'),'ports':d.get('ports')}, indent=2))"

python3 -c '
import sqlite3, json
from pathlib import Path
root = Path.home() / "projects" / "GIT-BASH"
db = root / "astra_kernel_wal.db"
out = root / "backups" / "x402_crypto_handoff_ledger.json"
rows = []
if db.exists():
    c = sqlite3.connect(str(db))
    cur = c.cursor()
    cur.execute("SELECT name FROM sqlite_master WHERE type=\x27table\x27 AND name=\x27x402_crypto_ledger\x27;")
    if cur.fetchone():
        cur.execute("SELECT id, ts, tx_num, credits, pqc, merkle FROM x402_crypto_ledger ORDER BY id DESC LIMIT 25;")
        rows = [{"id":r[0],"ts":r[1],"tx_num":r[2],"credits":r[3],"pqc":r[4],"merkle":r[5]} for r in cur.fetchall()]
    c.close()
out.write_text(json.dumps({"ledger_entries": rows}, indent=2))
print("EXPORTED LEDGER:", out, f"({len(rows)} rows)")
'
