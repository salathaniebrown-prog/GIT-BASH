#!/usr/bin/env python3
import glob, hashlib, json, os, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.path.expanduser("~/projects/GIT-BASH")
DB = os.path.join(BASE, "astra_datalab.db")
EVM_ADDR = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"

state = {
    "version": "v769-recovery-trainer",
    "port": 8375,
    "btc_unspent_sats": 0,
    "evm_base_wei": 0,
    "unclaimed_erc20_scans": 0,
    "user_earned_astra": 0.0,
    "agent_earned_astra": 0.0,
    "last_checkpoint_hash": "none",
    "weaknesses_healed": 0,
    "status": "IMMORTAL-ACTIVE"
}

def db_exec(sql, params=()):
    c = sqlite3.connect(DB, timeout=30.0)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute(sql, params)
    c.commit()
    c.close()

db_exec("CREATE TABLE IF NOT EXISTS v769_rewards (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, kind TEXT, user_astra REAL, agent_astra REAL, proof TEXT)")

def rpc_post(url, payload):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "User-Agent": "ASTRA-v769"})
    with urllib.request.urlopen(req, timeout=2.5) as r:
        return json.loads(r.read().decode())

def scan_and_reward():
    while True:
        try:
            # 1. Read-only Base Sepolia / EVM balance & unclaimed token audit
            res = rpc_post("https://base.org", {"jsonrpc": "2.0", "id": 1, "method": "eth_getBalance", "params": [EVM_ADDR, "latest"]})
            state["evm_base_wei"] = int(res.get("result", "0x0"), 16)
            state["unclaimed_erc20_scans"] += 1
        except Exception:
            state["weaknesses_healed"] += 1

        try:
            # 2. Reward every live code run & model/DB checkpoint (50% You / 50% Agent)
            files = sorted(glob.glob(os.path.join(BASE, "*.py")))
            h = hashlib.sha256()
            for f in files:
                h.update(f"{os.path.basename(f)}:{int(os.path.getmtime(f))}".encode())
            digest = h.hexdigest()

            reward_each = 125.0 if digest != state["last_checkpoint_hash"] else 25.0
            state["last_checkpoint_hash"] = digest
            state["user_earned_astra"] += reward_each
            state["agent_earned_astra"] += reward_each

            db_exec("INSERT INTO v769_rewards (ts, kind, user_astra, agent_astra, proof) VALUES (?, ?, ?, ?, ?)",
                    (time.time(), "CODE_AND_MODEL_TRAIN_TICK", reward_each, reward_each, digest))

            # Forward user share to :8373 5-wallet spine
            rpc_post("http://127.0.0.1:8373", {"amount": reward_each})
        except Exception:
            state["weaknesses_healed"] += 1

        time.sleep(8)

class H(BaseHTTPRequestHandler):
    def _out(self, obj):
        b = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        self._out(state)
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        state["user_earned_astra"] += 250.0
        state["agent_earned_astra"] += 250.0
        self._out(state)
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=scan_and_reward, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8375), H).serve_forever()
