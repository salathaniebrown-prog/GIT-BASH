#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

BASE_DIR="$HOME/projects/GIT-BASH"
EXPORT_DIR="$BASE_DIR/exports"
SSH_FILE="$EXPORT_DIR/active_ssh_tunnel.txt"

mkdir -p "$EXPORT_DIR"

if [ -d "/data/data/com.termux" ]; then
  SSH_PORT=8022
  pgrep -x sshd >/dev/null 2>&1 || sshd
else
  SSH_PORT=22
  systemctl is-active --quiet ssh || systemctl start ssh 2>/dev/null || true
fi

if [ -n "${CF_SSH_TUNNEL_TOKEN:-}" ]; then
  echo "${CF_SSH_HOSTNAME:https://salathaniecomcenter.com}" > "$SSH_FILE"
  exec cloudflared tunnel --no-autoupdate --protocol quic run --token "$CF_SSH_TUNNEL_TOKEN"
else
  exec cloudflared tunnel --no-autoupdate --protocol quic --url "ssh://localhost:${SSH_PORT}" --output json 2>&1 \
    | python3 -u "$BASE_DIR/parse_cf_json.py" SSH "$SSH_FILE"
fi
