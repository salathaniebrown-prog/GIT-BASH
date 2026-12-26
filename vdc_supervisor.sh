#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
BASE_DIR="$HOME/projects/GIT-BASH"
mkdir -p "$BASE_DIR/logs"
if ! pgrep -f "$BASE_DIR/vdc_unified_core.py" >/dev/null 2>&1; then
    python3 -c 'import os,subprocess; [os.kill(int(l.split()[0]),9) for l in subprocess.check_output(["ps","-eo","pid,args"],text=True).splitlines() if "python3" in l and any(k in l for k in ("vdc_","8380","8390","8400")) and int(l.split()[0])!=os.getpid()]' 2>/dev/null || true
    setsid env PYTHONOPTIMIZE=2 python3 "$BASE_DIR/vdc_unified_core.py" </dev/null >>"$BASE_DIR/logs/vdc_unified_core.log" 2>&1 &
    sleep 3.5
fi
python3 "$BASE_DIR/vdc_check.py"
