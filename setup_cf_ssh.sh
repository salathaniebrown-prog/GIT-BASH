#!/data/data/com.termux/files/usr/bin/bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
touch ~/.ssh/config
chmod 600 ~/.ssh/config

if ! grep -q "astra-cf-ssh" ~/.ssh/config; then
  cat << 'SSHCFG' >> ~/.ssh/config

# astra-cf-ssh: Cloudflare Access SSH ProxyCommand
Host *.salathaniecomcenter.com
  User root
  ServerAliveInterval 30
  ProxyCommand cloudflared access ssh --hostname %h
SSHCFG
  echo "ADDED Cloudflare SSH ProxyCommand to ~/.ssh/config"
else
  echo "Cloudflare SSH ProxyCommand already configured"
fi
