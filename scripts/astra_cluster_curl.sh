#!/data/data/com.termux/files/usr/bin/bash
set -e

CMD="${1:-status}"
BASE="http://localhost:8321"

case "$CMD" in
  status)
    echo "=== ASTRA MULTI-NODE CLUSTER FAN-OUT ==="
    curl -sS "$BASE/api/cluster_mesh"
    echo ""
    ;;
  bind)
    NODE_ID="${2:?Usage: bind NODE_ID http://100.x.x.x:8321 [ROLE]}"
    NODE_URL="${3:?Usage: bind NODE_ID http://100.x.x.x:8321 [ROLE]}"
    ROLE="${4:-JETSON_LINUX_PEER}"
    echo ">>> BINDING $NODE_ID -> $NODE_URL ($ROLE)"
    curl -sS "$BASE/api/cluster_mesh?node=$NODE_ID&url=$NODE_URL&role=$ROLE&transport=TAILSCALE_LAN"
    echo ""
    ;;
  twist-all)
    PROMPT="${2:-drive forward 0.6}"
    echo ">>> FANNING OUT TWIST ('$PROMPT') TO ALL ONLINE MESH PEERS"
    URLS=$(python3 -c 'import json; d=json.load(open("'"$HOME"'/projects/GIT-BASH/.json_vault/cluster_peers.json")); print("\n".join(v["url"] for v in d.values()))')
    for U in $URLS; do
      echo "-> $U"
      curl -sS --max-time 2 -X POST "$U/api/jsonrpc" \
        -H "Content-Type: application/json" \
        -d "{\"jsonrpc\":\"2.0\",\"id\":151,\"method\":\"ros2.publish_twist\",\"params\":{\"prompt\":\"$PROMPT\"}}" || echo "   [STANDBY / NON-RPC PORT]"
      echo ""
    done
    ;;
  *)
    echo "Usage: bash scripts/astra_cluster_curl.sh [status | bind NODE_ID URL [ROLE] | twist-all \"prompt\"]"
    ;;
esac
