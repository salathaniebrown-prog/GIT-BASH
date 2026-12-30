#!/usr/bin/env bash
set -euo pipefail

# Instant Ephemeral Containerized Desktop Launcher (Docker/Podman or Termux X11/VNC)
IMAGE="${EPHEMERAL_DESKTOP_IMG:-ghcr.io/linuxserver/webtop:ubuntu-xfce}"
PORT="${EPHEMERAL_DESKTOP_PORT:-3005}"

if command -v docker >/dev/null 2>&1; then
  echo "[*] Starting stateless --rm ephemeral desktop on http://localhost:${PORT}..."
  exec docker run --rm -it \
    --name astra-ephemeral-desktop \
    --shm-size="2gb" \
    --tmpfs /tmp:rw,noexec,nosuid,size=1g \
    -p "127.0.0.1:${PORT}:3000" \
    -v "${HOME}/projects/GIT-BASH:/workspace:ro" \
    "${IMAGE}"
elif command -v vncserver >/dev/null 2>&1; then
  echo "[*] Starting ephemeral Termux VNC desktop session on :1..."
  vncserver -kill :1 >/dev/null 2>&1 || true
  exec vncserver :1 -geometry 1280x720 -depth 24
else
  echo "[*] Ephemeral desktop ready: install 'tigervnc xfce4' (Termux) or 'docker' (Linux host) to launch."
fi
