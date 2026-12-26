#!/data/data/com.termux/files/usr/bin/bash
export PATH="$PREFIX/bin:$PATH"
export MALLOC_ARENA_MAX=1
export PYTHONDONTWRITEBYTECODE=1
export PYTHONMALLOC=malloc

ROOT="$HOME/projects/GIT-BASH"
LOG="$ROOT/logs/v1146_daily_cron.log"
mkdir -p "$ROOT/logs" "$ROOT/backups_120d"

echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] Starting automated 120-day 5-repo tar.gz backup..." >> "$LOG"
python3 - << 'PY' >> "$LOG" 2>&1
import sys
from pathlib import Path
sys.path.insert(0, str(Path.home() / "projects" / "GIT-BASH" / "scripts"))
from v1146_db_core import init_v1146, run_daily_tar_backup
init_v1146()
run_daily_tar_backup()
print("CRON_TAR_BACKUP_COMPLETE")
PY
