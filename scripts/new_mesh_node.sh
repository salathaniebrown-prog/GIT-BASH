#!/usr/bin/env bash
KIND="${1:-api}"
PORT="${2:-8415}"
NAME="${3:-ASTRA-NODE-$PORT}"
BASE="$HOME/projects/GIT-BASH"
mkdir -p "$BASE/mcp-servers" "$BASE/reports"
if [ "$KIND" = "dc" ]; then
  cp -f "$BASE/templates/datacenter_twin_template/dc_rack_twin.py" "$BASE/mcp-servers/node_${PORT}.py"
else
  cp -f "$BASE/templates/api_service_template/spine_api_service.py" "$BASE/mcp-servers/node_${PORT}.py"
fi
python3 -c "import json,pathlib,time; f=pathlib.Path('$BASE/reports/v945_mesh_audit.json'); d=json.loads(f.read_text()) if f.exists() else {'custom_nodes':[]}; d.setdefault('custom_nodes',[]).append({'name':'$NAME','kind':'$KIND','port':int($PORT),'script':'mcp-servers/node_${PORT}.py','ts':time.strftime('%Y-%m-%d %H:%M:%S')}); f.write_text(json.dumps(d,indent=2))"
echo "[/] CREATED $NAME ($KIND) -> mcp-servers/node_${PORT}.py & REGISTERED IN AUDIT"
