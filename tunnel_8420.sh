#!/data/data/com.termux/files/usr/bin/bash
cd ~/projects/GIT-BASH
mkdir -p exports

if [ -f "$HOME/.cloudflared/config.yml" ]; then
  echo "https://alstrasalathaniecomcenter.com" > exports/active_tunnel_url.txt
  exec cloudflared tunnel --config "$HOME/.cloudflared/config.yml" run
else
  rm -f exports/cf_tunnel.log
  cloudflared tunnel --url http://127.0.0.1:8088 --no-autoupdate > exports/cf_tunnel.log 2>&1 &
  CF_PID=$!
  for i in $(seq 1 15); do
    URL=$(grep -oE 'https://[a-zA-Z0-9.-]+\.trycloudflare\.com' exports/cf_tunnel.log | head -n 1)
    if [ -n "$URL" ]; then
      echo "$URL" > exports/active_tunnel_url.txt
      break
    fi
    sleep 1
  done
  wait $CF_PID
fi
