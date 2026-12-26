#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

BASE_DIR="$HOME/projects/GIT-BASH"
EXPORT_DIR="$BASE_DIR/exports"
URL_FILE="$EXPORT_DIR/active_tunnel_url.txt"
MODE="${TUNNEL_MODE:-quick}"
TARGET="${TUNNEL_TARGET:-http://127.0.0.1:8088}"

mkdir -p "$EXPORT_DIR"

if [ "$MODE" = "named" ] && [ -n "${CF_TUNNEL_TOKEN:-}" ]; then
  echo "https://salathaniecomcenter.com" > "$URL_FILE"
  exec cloudflared tunnel --no-autoupdate --protocol quic run --token "$CF_TUNNEL_TOKEN"
else
  exec cloudflared tunnel --no-autoupdate --protocol quic --url "$TARGET" --output json 2>&1 \
    | python3 -u "$BASE_DIR/parse_cf_json.py" HTTP "$URL_FILE"
fi
