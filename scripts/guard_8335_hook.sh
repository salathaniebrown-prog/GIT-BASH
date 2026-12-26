#!/data/data/com.termux/files/usr/bin/bash
BASE="$HOME/projects/GIT-BASH"
LOG_DIR="$BASE/telemetry"
mkdir -p "$LOG_DIR"

port_up() {
  python3 -c "import socket,sys; s=socket.socket(); s.settimeout(0.2); sys.exit(0 if s.connect_ex(('127.0.0.1',$1))==0 else 1)" 2>/dev/null
}

# 1. Port 8335 (Unified Telemetry + AD + DC Fabric + Merkle)
if ! port_up 8335; then
  pkill -f "unified_telemetry_8335.py" 2>/dev/null || true
  nohup python3 "$BASE/mcp-servers/plugins_v623/unified_telemetry_8335.py" > "$LOG_DIR/unified_8335.log" 2>&1 &
fi

# 2. Port 8336 (DC-BETA Receiver)
if ! port_up 8336; then
  pkill -f "dc_beta_receiver_8336.py" 2>/dev/null || true
  nohup python3 "$BASE/mcp-servers/plugins_v623/dc_beta_receiver_8336.py" > "$LOG_DIR/dc_beta_8336.log" 2>&1 &
fi

# 3. Port 8321 (Three.js Spatial Cockpit mesh_3d.py with HTTP Fallback)
if ! port_up 8321; then
  M3D=$(find "$BASE" -maxdepth 3 -name "mesh_3d.py" | head -n 1)
  if [ -n "$M3D" ]; then
    nohup python3 "$M3D" > "$LOG_DIR/mesh_3d_8321.log" 2>&1 &
  else
    nohup python3 -m http.server 8321 --directory "$BASE" > "$LOG_DIR/http_8321.log" 2>&1 &
  fi
fi

# 4. Port 8090 (Forensic / Investor Audit Server)
if ! port_up 8090; then
  F8090=$(find "$BASE" -maxdepth 3 -name "*8090*.py" | head -n 1)
  if [ -n "$F8090" ]; then
    nohup python3 "$F8090" > "$LOG_DIR/forensic_8090.log" 2>&1 &
  else
    nohup python3 -m http.server 8090 --directory "$BASE" > "$LOG_DIR/http_8090.log" 2>&1 &
  fi
fi

# 5. Port 8350 (ASTRA / Single-Process DC Spine with Fallback Responder)
if ! port_up 8350; then
  S8350=$(find "$BASE" -maxdepth 3 \( -name "astra_single_process_dc.py" -o -name "*8350*.py" \) ! -name "spine_fallback_8350.py" | head -n 1)
  if [ -n "$S8350" ]; then
    nohup python3 "$S8350" > "$LOG_DIR/spine_8350.log" 2>&1 &
  else
    nohup python3 "$BASE/mcp-servers/plugins_v623/spine_fallback_8350.py" > "$LOG_DIR/spine_fallback_8350.log" 2>&1 &
  fi
fi

# 6. Hourly SPI Rotation Daemon
if ! pgrep -f "spi_hourly_daemon.sh" >/dev/null 2>&1; then
  cat << 'LOOP' > "$BASE/scripts/spi_hourly_daemon.sh"
#!/data/data/com.termux/files/usr/bin/bash
while true; do
  sleep 3600
  bash "$HOME/projects/GIT-BASH/scripts/rotate_xfrm_spi.sh" >> "$HOME/projects/GIT-BASH/telemetry/spi_rotation.log" 2>&1
done
LOOP
  chmod +x "$BASE/scripts/spi_hourly_daemon.sh"
  nohup bash "$BASE/scripts/spi_hourly_daemon.sh" > "$LOG_DIR/spi_rotation.log" 2>&1 &
fi

for p in 8090 8321 8335 8336 8350; do
  if port_up "$p"; then echo "[✓] PORT $p: LISTENING"; else echo "[!] PORT $p: STARTING"; fi
done

ss -tln 2>/dev/null | grep -q ":8330 " || nohup python3 ~/projects/GIT-BASH/mcp-servers/plugins_v623/v1164_visual_port_ui_and_8330_guard.py 8330 >/dev/null 2>&1 &
python3 ~/projects/GIT-BASH/scripts/v1110_pm2_max18_guard.py
