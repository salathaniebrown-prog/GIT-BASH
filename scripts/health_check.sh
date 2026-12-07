#!/data/data/com.termux/files/usr/bin/bash
echo "=== ASTRA SPATIAL CORE HEALTH CHECK ==="
for ep in vision_physics business_kpi alstra_exec_def crypto_stack car_crypto infra_nodes mbaas_core horizons_exo htop_mesh body_motion_context ledger_stream git_seal; do
  printf "%-20s -> " "$ep"
  curl -s --max-time 2 "http://localhost:8321/api/$ep" | head -c 70 || printf "UNREACHABLE"
  echo ""
done
printf "%-20s -> " "edge_ml_8113"
curl -s --max-time 2 "http://localhost:8113/" | head -c 70 || printf "STANDBY"
echo ""
printf "%-20s -> " "ws_ledger_8322"
python3 - <<'PY'
import socket, base64, os
try:
    s = socket.create_connection(("127.0.0.1", 8322), timeout=2.5)
    key = base64.b64encode(os.urandom(16)).decode()
    s.sendall(f"GET / HTTP/1.1\r\nHost: localhost:8322\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
    hdr = s.recv(1024).decode("utf-8", errors="ignore")
    if "101 Switching Protocols" in hdr:
        f = s.recv(512)
        print("ONLINE (101 OK) |", f[2:].decode("utf-8", errors="ignore")[:50] if len(f) > 2 else "")
    else:
        print("HANDSHAKE_FAILED")
    s.close()
except Exception as e:
    print("OFFLINE:", type(e).__name__)
PY
