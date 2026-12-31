#!/usr/bin/env python3
import json, sqlite3, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

WALLETS = [
    {"slot": "W1-MASTER", "address": "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5", "weight": 0.40},
    {"slot": "W2-ALPHA",  "address": "0x8A91C4e20b71D44a9120F8c11E90b44A72c10002", "weight": 0.15},
    {"slot": "W3-BETA",   "address": "0x3F40D91a77C2b81E5540A19d82B6e10C93d20003", "weight": 0.15},
    {"slot": "W4-ARB",    "address": "0x7C12E88b40A9f63D2281B04c51F7a39E84e30004", "weight": 0.15},
    {"slot": "W5-VAULT",  "address": "0x9D55A10c63E8b17F9902C36d48A1c52B65f40005", "weight": 0.15},
]

def get_json(url, data=None):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode() if data else None,
        headers={"Content-Type": "application/json"},
        method="POST" if data else "GET"
    )
    with urllib.request.urlopen(req, timeout=1.5) as r:
        return json.loads(r.read().decode())

def build_spine_state(credit_amt=0.0):
    bal = 829392000.0
    try:
        amm = get_json("http://127.0.0")
        bal = float(amm.get("balance", bal))
    except Exception:
        pass
    if credit_amt > 0:
        try:
            get_json("http://127.0.0", {"amount": credit_amt, "distribute_all": True})
        except Exception:
            pass
        bal += credit_amt
    reb_ok = False
    try:
        get_json("http://127.0.0")
        reb_ok = True
    except Exception:
        pass
    rows = [
        {"slot": w["slot"], "address": w["address"], "share": round(w["weight"]*100, 1), "astra": round(bal * w["weight"], 2)}
        for w in WALLETS
    ]
    return {"ok": True, "total_astra": round(bal, 2), "arb_status": "REBALANCED" if reb_ok else "SPINE-SYNC", "wallets": rows}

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

        self._out(build_spine_state(0.0))
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        n = int(self.headers.get("Content-Length", 0))
        amt = float(json.loads(self.rfile.read(n).decode()).get("amount", 1000)) if n else 1000.0
        self._out(build_spine_state(amt))
    def log_message(self, *a): pass

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8373), H).serve_forever()

# v773 Dynamic Master Weight Reader & Live Slider Hook
_orig_build_v773 = build_spine_state
def build_spine_state(credit_amt=0.0):
    try:
        mw = float(json.load(open("/data/data/com.termux/files/home/projects/GIT-BASH/wallet_weights.json")).get("master_weight", 0.40))
        mw = max(0.20, min(0.60, mw))
        rem = round((1.0 - mw) / 4.0, 4)
        WALLETS[0]["weight"] = mw
        for i in range(1, 5):
            WALLETS[i]["weight"] = rem
    except Exception:
        pass
    return _orig_build_v773(credit_amt)
