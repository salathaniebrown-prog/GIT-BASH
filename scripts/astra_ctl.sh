#!/data/data/com.termux/files/usr/bin/bash
set -e

BASE="http://localhost:8321"
CMD="${1:-status}"

case "$CMD" in
  status)
    bash ~/projects/GIT-BASH/scripts/astra_mesh_broadcast.sh
    ;;
  rpc)
    METHOD="${2:-ros2.introspect}"
    PARAMS="${3:-{}}"
    curl -sS -X POST "$BASE/api/jsonrpc" -H "Content-Type: application/json" \
      -d "{\"jsonrpc\":\"2.0\",\"id\":158,\"method\":\"$METHOD\",\"params\":$PARAMS}"
    echo ""
    ;;
  twist)
    PROMPT="${2:-drive forward 0.7}"
    curl -sS -X POST "$BASE/api/jsonrpc" -H "Content-Type: application/json" \
      -d "{\"jsonrpc\":\"2.0\",\"id\":158,\"method\":\"ros2.publish_twist\",\"params\":{\"prompt\":\"$PROMPT\"}}"
    echo ""
    ;;
  build)
    curl -sS "$BASE/api/rpc_exec?method=workspace.colcon_build"
    echo ""
    ;;
  aos)
    curl -sS "$BASE/api/aos_backhaul?rca=1"
    echo ""
    ;;
  vault)
    curl -sS "$BASE/api/vault_chain?seal=1"
    echo ""
    ;;
  cluster)
    curl -sS "$BASE/api/cluster_mesh"
    echo ""
    ;;
  report)
    curl -sS "$BASE/api/export_report"
    echo ""
    ;;
  pm2)
    pm2 status
    ;;
  *)
    echo "Usage: bash scripts/astra_ctl.sh [status|rpc|twist|build|aos|vault|cluster|report|pm2]"
    ;;
esac
