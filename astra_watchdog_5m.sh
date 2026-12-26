#!/usr/bin/env bash
REPO="$HOME/projects/GIT-BASH"
while true; do
  bash "$REPO/astra_stack_guard.sh" >/dev/null 2>&1 || true
  sleep 300
done
