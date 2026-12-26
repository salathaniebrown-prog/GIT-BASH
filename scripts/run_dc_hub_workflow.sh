#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BASE="$HOME/projects/GIT-BASH"
python3 -m py_compile "$BASE/mcp-servers/plugins_v623/unified_telemetry_8335.py"
python3 -m py_compile "$BASE/mcp-servers/plugins_v623/dc_crypto_interconnect_v1101.py"
python3 -m py_compile "$BASE/mcp-servers/plugins_v623/dc_beta_receiver_8336.py"
bash -n "$BASE/scripts/rotate_xfrm_spi.sh"
bash -n "$BASE/scripts/guard_8335_hook.sh"
bash "$BASE/scripts/guard_8335_hook.sh"
bash "$BASE/scripts/rotate_xfrm_spi.sh"
curl -s -X POST http://localhost:8335/api/v1107/hub_upgrade | python3 -m json.tool
