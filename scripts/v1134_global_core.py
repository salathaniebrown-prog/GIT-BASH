import hashlib, json, os, socket, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
sys.path.insert(0, str(BASE / "scripts"))

import v1133_failover, v1135_space_telemetry, v1136_space_guard, v1137_ast_healer, v1138_cloud_sentinel, v1140_vector_vault

PID_FILE = Path.home() / ".astra_pids" / "v1130_edge_cloud.pid"
PORTS = (8321, 8325, 8366, 8372)
LOCK = threading.Lock()

STATE = {
    "version": "v1142-AES256-VAULT-MESH",
    "gpu_spot": [
        {"provider": "RunPod", "gpu": "H100 PCIe", "spot_hr": 1.99, "per_gpu": 1.99},
        {"provider": "AWS", "gpu": "8x H100 p5.48xl", "spot_hr": 14.31, "per_gpu": 1.79},
        {"provider": "GCP", "gpu": "8x H100 a3-high", "spot_hr": 38.32, "per_gpu": 4.79},
    ],
    "chain_rpc": {
        "base": {"block": 0, "gwei": 0.0, "ms": 0.0, "status": "INIT"},
        "solana": {"slot": 0, "fee": 5000.0, "ms": 0.0, "status": "INIT"},
    },
    "failover": {},
    "space_guard": {},
    "ast_healer": {},
    "ledger": {"epoch": 1142, "usdc": 18460.00, "merkle": ""},
}

def rpc_call(url, body):
    t0 = time.perf_counter()
    req = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=4.0) as r:
        return json.loads(r.read().decode()), round((time.perf_counter() - t0) * 1000, 1)

def poll_all():
    for fn, key in (
        (v1133_failover.probe_and_route, "failover"),
        (v1136_space_guard.check_disk_and_guard, "space_guard"),
        (v1137_ast_healer.scan_and_heal_repos, "ast_healer"),
    ):
        try:
            res = fn()
            with LOCK:
                STATE[key] = res
        except Exception as e:
            with LOCK:
                STATE[key] = {"error": str(e)}

    try:
        b, ms = rpc_call("https://publicnode.com", {"jsonrpc": "2.0", "method": "eth_blockNumber", "params": [], "id": 1})
        g, _ = rpc_call("https://publicnode.com", {"jsonrpc": "2.0", "method": "eth_gasPrice", "params": [], "id": 2})
        with LOCK:
            STATE["chain_rpc"]["base"] = {"block": int(b["result"], 16), "gwei": round(int(g["result"], 16) / 1e9, 4), "ms": ms, "status": "LIVE"}
    except Exception:
        pass

    try:
        s, ms = rpc_call("https://publicnode.com", {"jsonrpc": "2.0", "id": 1, "method": "getSlot"})
        with LOCK:
            STATE["chain_rpc"]["solana"] = {"slot": int(s["result"]), "fee": 5000.0, "ms": ms, "status": "LIVE"}
    except Exception:
        pass

    try:
        v1140_vector_vault.push_vector_record(STATE["chain_rpc"], STATE["ledger"])
    except Exception:
        pass

def load_html(port):
    f = BASE / "scripts" / ("cockpit_8321.html" if port == 8321 else "deck_hub.html")
    return f.read_text() if f.exists() else f"ASTRA v1142 :{port} ONLINE"

class Handler(BaseHTTPRequestHandler):
    def out(self, data, ctype="application/json"):
        raw = data.encode() if isinstance(data, str) else json.dumps(data).encode()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/index.html", "/hud", "/workflow"):
            self.out(load_html(self.server.server_address[1]), "text/html; charset=utf-8")
        elif p == "/api/v1133/failover":
            with LOCK: self.out({"ok": True, **STATE.get("failover", {})})
        elif p == "/api/v1135/space":
            self.out(v1135_space_telemetry.get_space_telemetry())
        elif p == "/api/v1136/guard":
            with LOCK: self.out(v1136_space_guard.check_disk_and_guard())
        elif p == "/api/v1137/heal":
            with LOCK: self.out(v1137_ast_healer.scan_and_heal_repos())
        elif p == "/api/v1138/sentinel":
            self.out(v1138_cloud_sentinel.run_all(True))
        elif p == "/api/v1140/vault":
            self.out({"ok": True, **v1140_vector_vault.VAULT_STATE})
        elif p == "/api/v1131/gpu_spot":
            with LOCK: self.out({"ok": True, "providers": STATE["gpu_spot"]})
        elif p == "/api/v1131/chain_rpc":
            with LOCK: self.out({"ok": True, **STATE["chain_rpc"]})
        else:
            with LOCK: self.out({"ok": True, "port": self.server.server_address[1], **STATE})

    def do_POST(self):
        p = self.path.split("?")[0]
        if p == "/api/v1133/switch":
            with LOCK:
                STATE["failover"] = v1133_failover.toggle_or_set()
                self.out({"ok": True, **STATE["failover"]})
        elif p == "/api/v1136/orbit":
            with LOCK:
                STATE["space_guard"] = v1136_space_guard.toggle_orbit()
                self.out(STATE["space_guard"])
        elif p == "/api/v1140/sync":
            v = v1140_vector_vault.push_vector_record(STATE["chain_rpc"], STATE["ledger"])
            b = v1140_vector_vault.backup_to_recovery_vault()
            self.out({"ok": True, **b})
        else:
            with LOCK:
                STATE["ledger"]["epoch"] += 1
                ep = STATE["ledger"]["epoch"]
                STATE["ledger"]["merkle"] = hashlib.sha3_256(f"{ep}:{time.time()}".encode()).hexdigest()
                self.out({"ok": True, "sealed": dict(STATE["ledger"])})

    def log_message(self, *a):
        return

class Srv(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

def port_up(p):
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("localhost", p)) == 0

def main():
    PID_FILE.parent.mkdir(parents=True, exist_ok=True)
    PID_FILE.write_text(str(os.getpid()))
    for p in PORTS:
        if not port_up(p):
            threading.Thread(target=Srv(("0.0.0.0", p), Handler).serve_forever, daemon=True).start()
    while True:
        poll_all()
        time.sleep(20)

if __name__ == "__main__":
    main()
