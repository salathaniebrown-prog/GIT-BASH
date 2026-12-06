#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

LOG="$HOME/projects/GIT-BASH/logs/backup_prune.log"
KEEP_DB=3
KEEP_TAR=3

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting automated backup rotation..." >> "$LOG"

# 1. Prune old SQLite .db snapshots in ~/astra-backups (keep newest 3)
if [ -d "$HOME/astra-backups" ]; then
  ls -t "$HOME/astra-backups"/auto_*_astra_ai_memory.db 2>/dev/null | tail -n +$((KEEP_DB + 1)) | xargs -r rm -v >> "$LOG" 2>&1 || true
fi

# 2. Prune redundant checkpoint/snapshot tar.gz archives in ~/alstra-workspace/savepoints (keep newest 3)
if [ -d "$HOME/alstra-workspace/savepoints" ]; then
  ls -t "$HOME/alstra-workspace/savepoints"/*.tar.gz 2>/dev/null | tail -n +$((KEEP_TAR + 1)) | xargs -r rm -v >> "$LOG" 2>&1 || true
fi

# 3. Prune old upgrade_snapshots tar.gz (keep newest 2)
if [ -d "$HOME/alstra-workspace/upgrade_snapshots" ]; then
  ls -t "$HOME/alstra-workspace/upgrade_snapshots"/*.tar.gz 2>/dev/null | tail -n +3 | xargs -r rm -v >> "$LOG" 2>&1 || true
fi

FREE_SPACE=$(df -h "$HOME" | awk 'NR==2 {print $4 " free (" $5 " used)"}')
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Rotation complete -> $FREE_SPACE" >> "$LOG"
