#!/data/data/com.termux/files/usr/bin/bash
set -e

BASE_URL="http://localhost:8321"
MODE="${1:-all}"

rpc_call() {
  local id="$1"
  local method="$2"
  local params="$3"
  echo ">>> [JSON-RPC] $method"
  curl -sS -X POST "$BASE_URL/api/jsonrpc" \
    -H "Content-Type: application/json" \
    -d "{\"jsonrpc\":\"2.0\",\"id\":$id,\"method\":\"$method\",\"params\":$params}"
  echo -e "\n"
}

case "$MODE" in
  guard)
    echo "=== AEGIS-PRIME OVERNIGHT LOG (LAST 15) ==="
    tail -n 15 ~/projects/GIT-BASH/logs/aegis_sleep_guard.log 2>/dev/null || echo "No guard log entries yet"
    ;;
  nodes)
    rpc_call 101 "ros2.introspect" "{}"
    ;;
  twist)
    PROMPT="${2:-drive forward 0.7 and turn left}"
    rpc_call 102 "ros2.publish_twist" "{\"prompt\":\"$PROMPT\"}"
    ;;
  build)
    PKG="${2:-}"
    rpc_call 103 "workspace.colcon_build" "{\"package\":\"$PKG\"}"
    ;;
  aos)
    echo ">>> [AOS 10G ETH BACKHAUL + UNSUPERVISED AE-RCA]"
    curl -sS "$BASE_URL/api/aos_backhaul?rca=1"
    echo -e "\n"
    ;;
  all)
    echo "=== 1. AEGIS-PRIME OVERNIGHT AUDIT ==="
    tail -n 8 ~/projects/GIT-BASH/logs/aegis_sleep_guard.log 2>/dev/null || echo "Guard log clean"
    echo ""
    rpc_call 201 "rpc.list_tools" "{}"
    rpc_call 202 "ros2.introspect" "{}"
    rpc_call 203 "ros2.publish_twist" "{\"prompt\":\"advance 0.6\"}"
    rpc_call 204 "workspace.colcon_build" "{}"
    echo ">>> [5. AOS BACKHAUL TELEMETRY]"
    curl -sS "$BASE_URL/api/aos_backhaul"
    echo -e "\n=== SUITE COMPLETE ==="
    ;;
  *)
    echo "Usage: bash scripts/astra_curl_suite.sh [all|guard|nodes|twist \"prompt\"|build|aos]"
    ;;
esac
