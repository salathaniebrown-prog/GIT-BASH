#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
ALSTRA="$HOME/alstra-workspace/live-command-center"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"

# 1. Fix line 166 indentation in astra_cloud_gateway_8080.py and start :8080
python3 - << 'PY'
from pathlib import Path
p = Path.home() / "projects/GIT-BASH/astra_cloud_gateway_8080.py"
if p.exists():
    lines = p.read_text().splitlines()
    for i, line in enumerate(lines):
        if 'elif path_only == "/api/memory":' in line and i > 0:
            # Match indentation of previous if/elif block
            for j in range(i - 1, -1, -1):
                s = lines[j].lstrip()
                if s.startswith(("if ", "elif ")):
                    indent = len(lines[j]) - len(s)
                    lines[i] = (" " * indent) + line.lstrip()
                    break
    p.write_text("\n".join(lines) + "\n")
    print("Patched indentation in", p)
PY

nohup python3 -u "$ROOT/astra_cloud_gateway_8080.py" >> "$TMP/gateway_8080.log" 2>&1 &
sleep 1

# 2. Inventory both GIT-BASH and alstra-workspace/live-command-center
echo "=== 1. WORKSPACE FILE COUNTS ==="
echo "GIT-BASH files: $(find "$ROOT" -maxdepth 4 -not -path '*/.*' -not -path '*/__pycache__*' -type f | wc -l)"
[ -d "$ALSTRA" ] && echo "ALSTRA-WORKSPACE files: $(find "$ALSTRA" -maxdepth 4 -not -path '*/.*' -not -path '*/__pycache__*' -type f | wc -l)"

# 3. Unpack & verify Chronicles / Vault entries (readable JSON, not raw hashes)
echo "=== 2. CHRONICLES & VAULT HUMAN-READABLE CHECK ==="
python3 - << 'PY'
import glob, json, os, sqlite3

for path in sorted(glob.glob(os.path.expanduser("~/projects/GIT-BASH/mcp-servers/.json_vault/*.json"))):
    try:
        data = json.loads(open(path).read())
        keys = list(data.keys()) if isinstance(data, dict) else [type(data).__name__]
        print(f"VAULT OK: {os.path.basename(path)} -> keys={keys[:6]}")
    except Exception as e:
        print(f"VAULT RAW/CORRUPT: {os.path.basename(path)} -> {e}")

for db in sorted(glob.glob(os.path.expanduser("~/projects/GIT-BASH/*.db")) + glob.glob(os.path.expanduser("~/alstra-workspace/**/*.db"), recursive=True)):
    try:
        c = sqlite3.connect(db)
        tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%chronicle%' OR name LIKE '%astra%' OR name LIKE '%alstra%'").fetchall()]
        if tables:
            print(f"DB MATCH: {db} -> {tables}")
        c.close()
    except Exception:
        pass
PY

# 4. Confirm all 15 ports UP
python3 -c '
import socket
for p in (8080, 8088, 8090, 8310, 8321, 8322, 8325, 8330, 8335, 8340, 8350, 8355, 8372, 8472, 8501):
    s = socket.socket()
    s.settimeout(0.3)
    print(f":{p} ->", "UP" if s.connect_ex(("127.0.0.1", p)) == 0 else "DOWN")
    s.close()
'
