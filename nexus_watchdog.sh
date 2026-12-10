#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock 2>/dev/null || true

while true; do
  # 1. Ensure unified port 8323 is alive
  if ! curl -sf http://localhost:8323/cellular-ai >/dev/null 2>&1; then
    SRV=$(grep -rl "8323" ~/projects/GIT-BASH/*.py 2>/dev/null | grep -vE "giant_robot_port|robot_poller|solar_grid" | head -n 1)
    [ -n "$SRV" ] && nohup python3 "$SRV" > ~/projects/GIT-BASH/port_8323.log 2>&1 &
  fi

  # 2. Ensure headless Solar/Grid Telemetry Bridge is alive
  if ! pgrep -f "[s]olar_grid_ws_bridge.py" >/dev/null 2>&1; then
    nohup python3 ~/projects/GIT-BASH/solar_grid_ws_bridge.py > ~/projects/GIT-BASH/solar_grid.log 2>&1 &
  fi

  sleep 10
done
