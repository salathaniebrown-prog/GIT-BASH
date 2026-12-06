#!/data/data/com.termux/files/usr/bin/bash
BASE="$HOME/projects/GIT-BASH/mcp-servers"
clear
echo "=========================================="
echo "  GIT-BASH // 5-NODE MORNING BRIEFING"
echo "=========================================="
python "$BASE/morning_report.py"
echo "=========================================="
echo "3D HUD: http://127.0.0.1:8320"
read -rp "Press Enter to close..."
