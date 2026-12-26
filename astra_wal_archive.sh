#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

REPO="$HOME/projects/GIT-BASH"
SNAP_DIR="$REPO/local_snapshots"
mkdir -p "$SNAP_DIR"

python3 - << 'PY'
import sqlite3, pathlib
db = pathlib.Path.home() / "projects/GIT-BASH/astra_v343_worlds.db"
if db.exists():
    con = sqlite3.connect(str(db), timeout=15.0)
    con.execute("PRAGMA wal_checkpoint(TRUNCATE);")
    con.close()
    print("[WAL-OK] Checkpointed astra_v343_worlds.db")
PY

TS=$(date +"%Y%m%d_%H%M%S")
tar -czf "$SNAP_DIR/astra_local_${TS}.tar.gz" -C "$REPO" grafana astra_v343_worlds.db 2>/dev/null || true
ls -1t "$SNAP_DIR"/astra_local_*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm -f
echo "[ARCHIVE-OK] Saved local snapshot -> $SNAP_DIR/astra_local_${TS}.tar.gz"
