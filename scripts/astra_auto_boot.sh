#!/data/data/com.termux/files/usr/bin/bash
export TMPDIR="${TMPDIR:-/data/data/com.termux/files/usr/tmp}"
export PYTHONMALLOC=malloc
export MALLOC_ARENA_MAX=2
export PYTHONDONTWRITEBYTECODE=1

SCRIPTS="$HOME/projects/GIT-BASH/scripts"
MCPS="$HOME/projects/GIT-BASH/mcp-servers"

command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock 2>/dev/null || true
python3 -B "$SCRIPTS/db_integrity_watchdog.py" >> "$TMPDIR/astra_boot.log" 2>&1

start_if_down() {
    local pat="$1"
    local cmd="$2"
    local log="$3"
    if ! pgrep -f "$pat" >/dev/null 2>&1; then
        nohup nice -n 10 python3 -B -Ou $cmd >> "$TMPDIR/$log" 2>&1 &
        sleep 1
    fi
}

start_if_down "[f]orensic_8090.py" "$MCPS/forensic_8090.py" "forensic8090.log"
start_if_down "[o]vernight_sentinel_guard.py" "$SCRIPTS/overnight_sentinel_guard.py" "overnight_sentinel.log"
start_if_down "[p]c_gfx_compression_deck_8365.py" "$MCPS/pc_gfx_compression_deck_8365.py" "deck8366.log"
