#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
mkdir -p "$ROOT/backups"
cd "$ROOT"

echo "=== 1. RESPAWN 8080, 8090, 8099 VIA :8310 TELEMETRY ==="
for P in 8080 8090 8099; do
  curl -s -X POST "http://127.0.0" || true
  echo ""
done
sleep 2

echo "=== 2. WORKFLOWS, MODELS & PLUGINS INVENTORY ==="
find "$ROOT" -maxdepth 3 \( -name "*model*" -o -name "*workflow*" -o -name "*mesh*" -o -name "*8080*" -o -name "*8090*" -o -name "*8099*" -o -path "*/plugins*" \) | sort

echo "=== 3. PM2 & RUNNING PYTHON PROCESSES ==="
pm2 status 2>/dev/null || true
pgrep -af "python3" || true

echo "=== 4. EXPORT FULL 60-DAY AUDIT JSON ==="
python3 - << 'PY'
import sqlite3, glob, os, json, socket, subprocess, time

root = os.path.expanduser("~/projects/GIT-BASH")
ports = [8080, 8090, 8099, 8310, 8321, 8325, 8330, 8335, 8340, 8350, 8355, 8472]
port_status = {}
for p in ports:
    s = socket.socket()
    s.settimeout(0.3)
    port_status[str(p)] = "UP" if s.connect_ex(("127.0.0.1", p)) == 0 else "DOWN"
    s.close()

dbs = {}
for db in sorted(glob.glob(os.path.join(root, "*.db"))):
    try:
        c = sqlite3.connect(db)
        tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        dbs[os.path.basename(db)] = {t: c.execute(f"SELECT COUNT(*) FROM '{t}'").fetchone()[0] for t in tables}
        c.close()
    except Exception as e:
        dbs[os.path.basename(db)] = {"error": str(e)}

commits = subprocess.check_output(["git", "log", "--since=60 days ago", "--oneline"], cwd=root).decode().splitlines()
report = {
    "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
    "ports": port_status,
    "commit_count_60d": len(commits),
    "recent_commits": commits[:30],
    "databases": dbs
}
out = os.path.join(root, "backups", "audit_60day_full.json")
with open(out, "w") as f:
    json.dump(report, f, indent=2)
print("PORTS:", port_status)
print("60D COMMITS:", len(commits))
print("SAVED AUDIT:", out)
PY
