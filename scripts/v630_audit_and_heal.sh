#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP" "$ROOT/backups"
cd "$ROOT"

echo "=== 1. 60-DAY GIT & FILE AUDIT ==="
git log --since="60 days ago" --oneline -n 20 || true
echo "--- Missing / Deleted Tracked Files ---"
git ls-files -d || true

echo "=== 2. 60-DAY SQLITE WAL LEDGER AUDIT ==="
python3 - << 'PY'
import sqlite3, glob, os
for db in glob.glob(os.path.expanduser("~/projects/GIT-BASH/*.db")):
    try:
        c = sqlite3.connect(db)
        tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        counts = {t: c.execute(f"SELECT COUNT(*) FROM '{t}'").fetchone()[0] for t in tables}
        print(f"DB: {os.path.basename(db)} -> {counts}")
        c.close()
    except Exception as e:
        print(f"DB: {os.path.basename(db)} -> ERROR: {e}")
PY

echo "=== 3. LIVE 11-PORT MATRIX CHECK & RESPAWN ==="
python3 - << 'PY'
import socket, urllib.request
PORTS = [8080, 8090, 8099, 8310, 8321, 8325, 8330, 8335, 8340, 8350, 8355]
down = []
for p in PORTS:
    s = socket.socket()
    s.settimeout(0.3)
    up = s.connect_ex(("127.0.0.1", p)) == 0
    s.close()
    print(f":{p} -> {'UP' if up else 'DOWN'}")
    if not up:
        down.append(p)
        try:
            req = urllib.request.Request(f"http://127.0.0{p}", method="POST")
            urllib.request.urlopen(req, timeout=1.5)
            print(f"  -> Triggered respawn for :{p}")
        except Exception as e:
            print(f"  -> Respawn endpoint failed for :{p}: {e}")
PY

echo "=== 4. POST-HEAL ASTATUS ==="
sleep 2
astatus || true
