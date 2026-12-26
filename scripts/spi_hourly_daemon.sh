#!/data/data/com.termux/files/usr/bin/bash
while true; do
  sleep 3600
  bash "$HOME/projects/GIT-BASH/scripts/rotate_xfrm_spi.sh" >> "$HOME/projects/GIT-BASH/telemetry/spi_rotation.log" 2>&1
done
