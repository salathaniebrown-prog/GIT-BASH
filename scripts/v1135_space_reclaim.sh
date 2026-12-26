#!/data/data/com.termux/files/usr/bin/bash
echo "=== BEFORE CLEANUP ==="
df -h "$HOME" | tail -n 1

# 1. Truncate oversized logs (>5MB) while keeping file handles intact
find "$HOME/projects" -type f -name "*.log" -size +5M -exec truncate -s 64K {} +

# 2. Remove stale backup files & Python bytecode caches
find "$HOME/projects" -type f \( -name "*.bak.*" -o -name "*.tmp" \) -delete
find "$HOME/projects" -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true

# 3. Vacuum & checkpoint SQLite WAL databases cleanly
python3 - << 'PY'
import sqlite3
from pathlib import Path
for db in Path.home().glob("projects/**/*.db"):
    try:
        con = sqlite3.connect(db, timeout=30.0)
        con.execute("PRAGMA busy_timeout=30000;")
        con.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        con.execute("VACUUM;")
        con.close()
        print("COMPACTED DB:", db.name)
    except Exception as e:
        print("SKIPPED DB:", db.name, e)
PY

# 4. Prune pip/pkg caches & aggressively repack all 5 git repos
rm -rf "$HOME/.cache/pip" "$PREFIX/var/cache/apt/archives/"*.deb 2>/dev/null || true
for r in GIT-BASH astra-enterprise-core live-command-center eagle-eyes shell-catcher; do
  DIR="$HOME/projects/$r"
  if [ -d "$DIR/.git" ]; then
    cd "$DIR" && git reflog expire --expire=now --all && git gc --prune=now --aggressive >/dev/null 2>&1
    echo "PACKED REPO: $r ($(du -sh .git | cut -f1))"
  fi
done

echo "=== AFTER CLEANUP ==="
df -h "$HOME" | tail -n 1
