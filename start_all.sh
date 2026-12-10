#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true
pkill -9 -f "[g]iant_robot_port.py" 2>/dev/null || true

SRV8323=$(grep -rl "8323" ~/projects/GIT-BASH/*.py 2>/dev/null | grep -vE "giant_robot_port|robot_poller" | head -n 1)
if [ -n "$SRV8323" ]; then
  pkill -9 -f "[$(basename "$SRV8323" | cut -c1)]$(basename "$SRV8323" | cut -c2-)" 2>/dev/null || true
  sleep 1
  nohup python3 "$SRV8323" > ~/projects/GIT-BASH/port_8323.log 2>&1 &
  echo "Started unified 8323 server: $SRV8323"
fi

sleep 2
curl -s http://localhost:8323/cellular-ai | python3 -m json.tool
curl -s http://localhost:8323/neuro-telemetry | python3 -m json.tool
