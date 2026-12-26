#!/usr/bin/env bash
set -euo pipefail
termux-wake-lock 2>/dev/null || true
(PID=$(pgrep -f "[v]583_kernel_runtime.py" || true); [ -n "$PID" ] && kill -TERM $PID 2>/dev/null || true; sleep 1; nohup nice -n 10 python3 -u ~/projects/GIT-BASH/mcp-servers/v583_kernel_runtime.py >> "$PREFIX/tmp/v583_kernel.log" 2>&1 &)
sleep 1
curl -s -X POST http://localhost:8335/api/v619/push_ports | python3 -m json.tool
