#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BASE="$HOME/projects/GIT-BASH"
python3 -m py_compile "$BASE/mcp-servers/plugins_v623/dc_crypto_interconnect_v1101.py"
python3 "$BASE/mcp-servers/plugins_v623/dc_crypto_interconnect_v1101.py" > "$BASE/telemetry/dc_fabric_latest.json"
curl -s -X POST http://localhost:8335/api/v1099/ad_sync > /dev/null || true
cat "$BASE/telemetry/dc_fabric_latest.json"
