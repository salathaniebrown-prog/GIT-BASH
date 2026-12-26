#!/data/data/com.termux/files/usr/bin/bash
set -e

cd ~/projects/GIT-BASH || exit 1

echo "[1/4] Creating local emergency backup..."
mkdir -p ~/astra-backups
tar -czf ~/astra-backups/pre_recover_$(date +%Y%m%d_%H%M%S).tar.gz --exclude='.git' .

echo "[2/4] Committing local state to main..."
git add -A
git commit -m "Local recovery checkpoint before crash-loop stabilization" || echo "Working tree clean"
git tag -f "stable-local-$(date +%Y%m%d)"

echo "[3/4] Stopping crash-looping PM2 processes..."
pm2 stop all
pm2 delete alstra-full-cockp astra-mesh-8321 2>/dev/null || true

echo "[4/4] Starting core mesh server with strict memory cap..."
pm2 start mcp-servers/mesh_3d.py --name astra-mesh-8321 --interpreter python3 --max-memory-restart 180M --exp-backoff-restart-delay=3000
pm2 save --force
