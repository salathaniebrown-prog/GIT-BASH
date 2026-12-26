#!/bin/bash
cd "$HOME/projects/GIT-BASH" || exit 1
mkdir -p exports "$HOME/.shortcuts" "$HOME/.termux/boot"

sync_mesh() {
  if ! pgrep -f "astra_cloud_gateway_8080.py" >/dev/null 2>&1; then
    PYTHONOPTIMIZE=2 MALLOC_ARENA_MAX=2 nohup python3 astra_cloud_gateway_8080.py > "$TMPDIR/gateway_8080.log" 2>&1 &
    sleep 1
  fi
  if ! pgrep -f "cockpit_noninvasive_proxy_8322.py" >/dev/null 2>&1; then
    PYTHONOPTIMIZE=2 MALLOC_ARENA_MAX=2 nohup python3 cockpit_noninvasive_proxy_8322.py > "$TMPDIR/proxy_8322.log" 2>&1 &
    sleep 1
  fi
  if ! pgrep -f "cloudflared tunnel" >/dev/null 2>&1; then
    nohup cloudflared tunnel --url http://localhost:8322 --metrics localhost:20243 --output json > "$TMPDIR/cf_tunnel_8322.json" 2>&1 &
    sleep 4
  fi
  URL=$(grep -oE 'https://[a-zA-Z0-9.-]+\.trycloudflare\.com' "$TMPDIR/cf_tunnel_8322.json" 2>/dev/null | head -n 1)
  [ -n "$URL" ] && echo "$URL" > exports/active_cockpit_3d_url.txt
}

if [ "$1" = "--loop" ]; then
  while true; do sync_mesh; sleep 900; done
else
  sync_mesh
  pgrep -f "astra_autostart_guard.sh --loop" >/dev/null 2>&1 || nohup "$HOME/projects/GIT-BASH/astra_autostart_guard.sh" --loop >/dev/null 2>&1 &
fi
