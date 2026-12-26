#!/data/data/com.termux/files/usr/bin/bash
# DISK_GUARD_V826: Keep only newest vault bundle and require >=500MB free before bundling
find "$HOME/projects/GIT-BASH" -maxdepth 3 \( -name "*.bundle" -o -name "*.tar.gz" \) -printf "%T@ %p\n" 2>/dev/null | sort -nr | tail -n +2 | awk '{print $2}' | xargs -r rm -f
FREE_KB=$(df -Pk "$HOME" | awk 'NR==2 {print $4}')
if [ "${FREE_KB:-0}" -lt 512000 ]; then
  echo "VAULT_SKIP_LOW_DISK: Only $((FREE_KB / 1024))MB free (<500MB required). Run: vdc clean"
  exit 0
fi
ls -1t exports/*.bundle 2>/dev/null | tail -n +3 | xargs -r rm -f
set -e
cd ~/projects/GIT-BASH
TS=$(date +%Y%m%d_%H%M%S)
mkdir -p backups

sqlite3 astra_datalab.db "PRAGMA wal_checkpoint(TRUNCATE);"
sqlite3 astra_datalab.db "VACUUM INTO 'backups/astra_datalab_${TS}.db';"
git bundle create "backups/astra_repo_${TS}.bundle" HEAD

ls -1t backups/astra_datalab_*.db 2>/dev/null | tail -n +2 | xargs -r rm -f
ls -1t backups/astra_repo_*.bundle 2>/dev/null | tail -n +2 | xargs -r rm -f
echo "VAULT SNAPSHOT OK: ${TS}"
sqlite3 ~/projects/GIT-BASH/astra_vdc_floor.db "UPDATE storage_tiers SET updated_at=strftime('%s','now') WHERE tier_id='TIER0-NVME-36TB';" 2>/dev/null || true
