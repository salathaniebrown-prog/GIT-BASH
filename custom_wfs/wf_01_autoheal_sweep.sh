#!/data/data/com.termux/files/usr/bin/bash
if ! pgrep -f '[v]431_autoheal_spine.py' >/dev/null 2>&1; then
  setsid python3 -u "$HOME/projects/GIT-BASH/mcp-servers/v431_autoheal_spine.py" </dev/null >> "$PREFIX/tmp/astra_v431_autoheal.log" 2>&1 &
fi
echo 'AUTO-HEAL SPINE ACTIVE'
