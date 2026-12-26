#!/data/data/com.termux/files/usr/bin/bash
BEFORE_MB=$(free -m | awk '/Mem:/ {print $7}')

# 1. Kill any stray background Python/Node/proot hogs while protecting active 8321 core
pkill -9 -f "proot|ubuntu|ros2|vault_ledger_v147|trinity_core|mediapipe_edge_ml|radium_mcp_server" 2>/dev/null || true
pm2 kill 2>/dev/null || true

# 2. Clear Termux temp caches & Python bytecode artifacts
rm -rf "$TMPDIR"/*.tmp "$TMPDIR"/pip-* ~/.cache/pip 2>/dev/null || true
find ~/projects/GIT-BASH -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true

# 3. Trigger in-process glibc/bionic malloc_trim + GC + WAL/ledger checkpoint on port 8321
python3 ~/projects/GIT-BASH/mcp-servers/astra_storage_self_opt.py
curl -s -m 3 "http://localhost:8321/api/run_all_exact_order" >/dev/null 2>&1 || true

# 4. Run Python heap compaction pass
python3 -c 'import ctypes, gc; gc.collect(); ctypes.CDLL("libc.so").malloc_trim(0)' 2>/dev/null || true
python3 ~/projects/GIT-BASH/mcp-servers/astra_storage_self_opt.py

AFTER_MB=$(free -m | awk '/Mem:/ {print $7}')
GAIN=$((AFTER_MB - BEFORE_MB))
echo "[CLEAN NOW] Available RAM: ${BEFORE_MB}MB -> ${AFTER_MB}MB (Net: +${GAIN}MB)"
free -h

# Update Termux notification if termux-api is installed
command -v termux-notification >/dev/null 2>&1 && termux-notification \
  --id "astra-clean-now" \
  --title "ASTRA RAM Cleaner Active (${AFTER_MB}MB Free)" \
  --content "Tap button below to purge RAM & seal vault" \
  --button1 "CLEAN NOW" \
  --button1-action "bash /data/data/com.termux/files/home/projects/GIT-BASH/clean_now.sh" \
  --ongoing 2>/dev/null || true
