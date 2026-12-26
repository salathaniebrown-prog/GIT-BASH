import sys; sys.path.insert(0, str(Path.home() / 'projects' / 'GIT-BASH' / 'scripts')); import v1132_regions
import sys; sys.path.insert(0, str(Path.home() / 'projects' / 'GIT-BASH' / 'scripts')); import v1133_failover
import hashlib, json, os, socket, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DB = Path.home() / "projects" / "GIT-BASH" / "astra_datalab.db"
PID_FILE = Path.home() / ".astra_pids" / "v1130_edge_cloud.pid"
PORTS = {8321: "3D Cockpit", 8325: "Spine Bus", 8366: "GPU Spot", 8372: "Chain RPC"}
LOCK = threading.Lock()

STATE = {
    "version": "v1131-CLEAN",
    "gpu_spot": [
        {"provider": "RunPod", "gpu": "H100 PCIe", "spot_hr": 1.99, "per_gpu": 1.99},
        {"provider": "AWS", "gpu": "8x H100 p5.48xl", "spot_hr": 14.31, "per_gpu": 1.79},
        {"provider": "GCP", "gpu": "8x H100 a3-high", "spot_hr": 38.32, "per_gpu": 4.79},
    ],
    "chain_rpc": {
        "base": {"block": 0, "gwei": 0.0, "ms": 0.0, "status": "INIT"},
        "solana": {"slot": 0, "fee": 0.0, "ms": 0.0, "status": "INIT"},
    },
    "ledger": {"epoch": 1131, "usdc": 18425.60, "merkle": ""},
}

def db_conn():
    c = sqlite3.connect(DB, timeout=30.0)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA busy_timeout=30000;")
    return c

def rpc_call(url, body):
    t0 = time.perf_counter()
    req = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=4.0) as r:
        return json.loads(r.read().decode()), round((time.perf_counter() - t0) * 1000, 1)

def poll_all():
    with LOCK:
        STATE['failover'] = v1133_failover.probe_and_route()
    STATE['cloud_backends'] = v1132_regions.probe_regions()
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

def seal_epoch():
    with LOCK:
        STATE["ledger"]["epoch"] += 1
        ep = STATE["ledger"]["epoch"]
        STATE["ledger"]["usdc"] = round(STATE["ledger"]["usdc"] + 5.25, 2)
        STATE["ledger"]["merkle"] = hashlib.sha3_256(f"{ep}:{time.time()}".encode()).hexdigest()
        return dict(STATE["ledger"])

def load_html(port):
    p = Path.home() / "projects" / "GIT-BASH" / "scripts" / ("cockpit_8321.html" if port == 8321 else "deck_hub.html")
    if p.exists():
        return p.read_text()
    return f"ASTRA v1131 :{port} ONLINE"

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
        elif p == "/api/v1132/backends":
            with LOCK: self.out({"ok": True, "backends": STATE.get("cloud_backends", [])})
        elif p == "/api/v1133/failover":
            with LOCK: self.out({"ok": True, **STATE.get("failover", {})})
        elif p == "/api/v1131/gpu_spot":
            with LOCK: self.out({"ok": True, "providers": STATE["gpu_spot"]})
        elif p == "/api/v1131/chain_rpc":
            with LOCK: self.out({"ok": True, **STATE["chain_rpc"]})
        elif p == "/api/v1118/rack_telemetry":
            racks = [{"rack_id": f"RACK-{i:02d}", "load": round(0.45 + (i % 9) * 0.05, 2), "temp_c": round(37.0 + (i % 7) * 1.2, 1)} for i in range(1, 33)]
            self.out({"ok": True, "rt_racks": racks})
        else:
            with LOCK: self.out({"ok": True, "port": self.server.server_address[1], **STATE})

    def do_POST(self):
        if self.path.split("?")[0] == "/api/v1133/switch":
            with LOCK:
                STATE["failover"] = v1133_failover.toggle_or_set()
                self.out({"ok": True, **STATE["failover"]})
            return
        self.out({"ok": True, "sealed": seal_epoch()})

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
    c = db_conn(); c.close()
    poll_all()
    for p in PORTS:
        if not port_up(p):
            threading.Thread(target=Srv(("0.0.0.0", p), Handler).serve_forever, daemon=True).start()
    while True:
        poll_all()
        time.sleep(20)

if __name__ == "__main__":
    main()
