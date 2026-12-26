#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BASE="$HOME/projects/GIT-BASH"

# 1. Seal pre-upgrade atomic snapshot
python3 "$BASE/scripts/audit_120_fast_rollback.py" snap pre_mach50

# 2. Tune SQLite WAL databases for zero-stall memory-mapped throughput
for db in "$HOME/projects/GIT-BASH"/*.db "$HOME/projects"/*/*.db; do
  [ -f "$db" ] || continue
  python3 -c "import sqlite3; c=sqlite3.connect('$db'); c.execute('PRAGMA journal_mode=WAL;'); c.execute('PRAGMA synchronous=NORMAL;'); c.execute('PRAGMA temp_store=MEMORY;'); c.execute('PRAGMA mmap_size=268435456;'); c.close()" 2>/dev/null || true
done

# 3. Pre-compile Python bytecode across all 5 local repositories for instant startup
for repo in GIT-BASH astra-enterprise-core live-command-center eagle-eyes shell-catcher; do
  RDIR="$HOME/projects/$repo"
  [ -d "$RDIR" ] && python3 -m compileall -q -f "$RDIR" 2>/dev/null || true
done

# 4. Ensure single-PID supervisor & ports 8335/8336 are awake
[ -f "$BASE/scripts/guard_8335_hook.sh" ] && bash "$BASE/scripts/guard_8335_hook.sh"

# 5. Run 120-point millisecond audit; auto-rollback if any core script fails
AUDIT_OUT=$(python3 "$BASE/scripts/audit_120_fast_rollback.py" audit)
echo "$AUDIT_OUT"
