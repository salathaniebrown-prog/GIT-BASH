#!/usr/bin/env bash
set -euo pipefail

if [ "$EUID" -ne 0 ]; then
  echo "Run as root: sudo bash setup_9995wx_ubuntu.sh"
  exit 1
fi

TARGET_USER="${SUDO_USER:-$USER}"
USER_HOME=$(eval echo "~$TARGET_USER")
REPO_DIR="$USER_HOME/projects/GIT-BASH"

echo "=== [1/4] Installing Base Tools, Python3, Docker & NVIDIA Drivers ==="
apt-get update -y
apt-get install -y curl wget git jq sqlite3 smartmontools python3 python3-pip ca-certificates gnupg ubuntu-drivers-common

# Install recommended NVIDIA datacenter/workstation driver for Blackwell (RTX PRO 6000)
ubuntu-drivers install --gpgpu || apt-get install -y nvidia-driver-570-open

# Install Docker Engine if missing
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://docker.com | sh
  usermod -aG docker "$TARGET_USER"
fi

echo "=== [2/4] Configuring NVIDIA Container Toolkit ==="
curl -fsSL https://github.io | gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -s -L https://github.io | \
  sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
  tee /etc/apt/sources.list.d/nvidia-container-toolkit.list
apt-get update -y
apt-get install -y nvidia-container-toolkit
nvidia-ctk runtime configure --runtime=docker
systemctl restart docker


if [ -d "./cloudflared_creds" ]; then
  mkdir -p "$USER_HOME/.cloudflared"
  cp -r ./cloudflared_creds/* "$USER_HOME/.cloudflared/" 2>/dev/null || true
  chown -R "$TARGET_USER:$TARGET_USER" "$USER_HOME/.cloudflared"
  chmod 700 "$USER_HOME/.cloudflared"
fi

echo "=== [3/4] Installing Cloudflare Tunnel Daemon (cloudflared) ==="
if ! command -v cloudflared >/dev/null 2>&1; then
  curl -L --output /usr/local/bin/cloudflared https://github.com
  chmod +x /usr/local/bin/cloudflared
fi

echo "=== [4/4] Creating 24/7 Systemd Units for ASTRA Gateway & Cloud Tunnel ==="
cat << UNIT > /etc/systemd/system/astra-gateway.service
[Unit]
Description=ASTRA Sovereign Command Gateway (:8080) & Quad-Blackwell Telemetry (:8460-:8472)
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
User=$TARGET_USER
WorkingDirectory=$REPO_DIR
Environment=PYTHONOPTIMIZE=2
Environment=MALLOC_ARENA_MAX=2
Environment=PORT=8080
ExecStart=/usr/bin/python3 $REPO_DIR/astra_cloud_gateway_8080.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT

cat << UNIT > /etc/systemd/system/astra-cloudflared.service
[Unit]
Description=ASTRA Sovereign Cloudflare Named Tunnel (nexus-brown.com)
After=network-online.target astra-gateway.service
Wants=network-online.target

[Service]
Type=simple
User=$TARGET_USER
ExecStart=/usr/local/bin/cloudflared tunnel --config $USER_HOME/.cloudflared/config.yml run astra-sovereign-mesh
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable astra-gateway.service astra-cloudflared.service
systemctl restart astra-gateway.service || true


echo "=== [5/5] Installing Systemd smartctl NVMe Wear Logger (4x 8TB Samsung 9100 Pro) ==="
cat << 'PYSMART' > "$REPO_DIR/log_nvme_smart_9100pro.py"
import json, sqlite3, subprocess, time

DB_PATH = "astra_vdc_floor.db"
conn = sqlite3.connect(DB_PATH, timeout=10)
conn.execute("PRAGMA journal_mode=WAL;")
conn.execute("""
    CREATE TABLE IF NOT EXISTS nvme_9100pro_smart_log (
        device TEXT PRIMARY KEY,
        model TEXT,
        temp_c INTEGER,
        percentage_used INTEGER,
        data_units_written INTEGER,
        power_on_hours INTEGER,
        updated_at REAL
    )
""")

for idx in range(4):
    dev = f"/dev/nvme{idx}"
    try:
        out = subprocess.check_output(["smartctl", "-j", "-a", dev], stderr=subprocess.DEVNULL, timeout=3.0).decode()
        data = json.loads(out)
        smart = data.get("nvme_smart_health_information_log", {})
        conn.execute("""
            INSERT OR REPLACE INTO nvme_9100pro_smart_log
            (device, model, temp_c, percentage_used, data_units_written, power_on_hours, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            dev,
            data.get("model_name", "Samsung SSD 9100 PRO 8TB"),
            int(smart.get("temperature", 36)),
            int(smart.get("percentage_used", 0)),
            int(smart.get("data_units_written", 0)),
            int(smart.get("power_on_hours", 0)),
            time.time()
        ))
    except Exception:
        pass

conn.commit()
conn.close()
PYSMART
chown "$TARGET_USER:$TARGET_USER" "$REPO_DIR/log_nvme_smart_9100pro.py"

cat << UNIT > /etc/systemd/system/astra-nvme-smart.service
[Unit]
Description=Log SMART wear levels for 4x 8TB Samsung 9100 Pro Gen5 NVMe drives
After=local-fs.target

[Service]
Type=oneshot
WorkingDirectory=$REPO_DIR
ExecStart=/usr/bin/python3 $REPO_DIR/log_nvme_smart_9100pro.py
UNIT

cat << UNIT > /etc/systemd/system/astra-nvme-smart.timer
[Unit]
Description=Run ASTRA NVMe 9100 Pro SMART Logger every 15 minutes

[Timer]
OnBootSec=1min
OnUnitActiveSec=15min
Unit=astra-nvme-smart.service

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now astra-nvme-smart.timer || true

echo "=== Setup Complete ==="
echo "1. Reboot to load NVIDIA Blackwell kernel modules: sudo reboot"
echo "2. Verify 4x RTX PRO 6000 GPUs in Docker: sudo docker run --rm --gpus all nvidia/cuda:12.6.2-base-ubuntu24.04 nvidia-smi"
echo "3. Copy ~/.cloudflared/ from Termux and run: sudo systemctl start astra-cloudflared.service"
