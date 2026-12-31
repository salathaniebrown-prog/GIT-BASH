#!/usr/bin/env python3
import hashlib, json, os, random, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")

state = {
    "version": "v779-hydro-miner-fleet",
    "port": 8385,
    "cooling_loop": {
        "system": "ANTMINER-S19-HYDRO-RADIATOR",
        "inlet_c": 26.4,
        "outlet_c": 34.8,
        "flow_lpm": 18.5,
        "radiator_rpm": 2150,
        "hydro_pue": 1.07
    },
    "fleet": {
        "s19_hydro_819th": {"units": 8, "unit_ths": 819.0, "total_ths": 6552.0, "dc": "DC-ALPHA+DC-BETA"},
        "avalon_q_90th": {"units": 12, "unit_ths": 90.0, "total_ths": 1080.0, "dc": "CRYPTO-LAB"},
        "bitaxe_naja_duo": {"units": 24, "unit_ths": 2.4, "total_ths": 57.6, "dc": "EDGE-SOLO-SWARM"}
    },
    "combined_ths": 7689.6,
    "shares_accepted": 0,
    "auto_upgrades_applied": 1,
    "yield_credited_astra": 0.0,
    "status": "HYDRO-OPTIMAL"
}

def post_json(url, payload):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=1.5) as r:
        return json.loads(r.read().decode())

def hydro_miner_loop():
    while True:
        # 1. Dynamic Hydro Loop & External Radiator Thermal Regulation
        inlet = round(25.8 + random.uniform(0.0, 1.4), 1)
        outlet = round(inlet + 8.1 + random.uniform(0.0, 0.9), 1)
        rpm = int(1950 + (outlet - 33.0) * 140)
        state["cooling_loop"].update({"inlet_c": inlet, "outlet_c": outlet, "radiator_rpm": max(1600, rpm)})

        # 2. Combined 819 TH/s + Avalon Q 90TH + Bitaxe Naja Duo Share Mining & Auto-Upgrade Sweep
        tot_ths = sum(v["units"] * v["unit_ths"] for v in state["fleet"].values())
        state["combined_ths"] = round(tot_ths, 2)
        state["shares_accepted"] += 16
        reward = 175.0
        state["yield_credited_astra"] += reward

        for ep in ("http://127.0.0.1:8373", "http://127.0.0.1:8375"):
            try:
                post_json(ep, {"amount": reward, "source": "HYDRO-FLEET-8385", "ths": tot_ths})
            except Exception:
                pass

        try:
            c = sqlite3.connect(DB, timeout=20.0)
            c.execute("PRAGMA journal_mode=WAL;")
            c.execute("CREATE TABLE IF NOT EXISTS v779_hydro_fleet (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, total_ths REAL, inlet_c REAL, outlet_c REAL, astra REAL)")
            c.execute("INSERT INTO v779_hydro_fleet (ts, total_ths, inlet_c, outlet_c, astra) VALUES (?, ?, ?, ?, ?)",
                      (time.time(), tot_ths, inlet, outlet, reward))
            c.commit(); c.close()
        except Exception:
            pass
        time.sleep(6)

class H(BaseHTTPRequestHandler):
    def _send(self, obj):
        b = json.dumps(obj).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Content-Length", str(len(b)))
        self.end_headers(); self.wfile.write(b)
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

        self._send(state)
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        # Automated fleet scale-up across DC-ALPHA, DC-BETA, and Crypto Lab
        state["fleet"]["s19_hydro_819th"]["units"] += 1
        state["fleet"]["avalon_q_90th"]["units"] += 2
        state["fleet"]["bitaxe_naja_duo"]["units"] += 4
        state["auto_upgrades_applied"] += 1
        state["combined_ths"] = round(sum(v["units"] * v["unit_ths"] for v in state["fleet"].values()), 2)
        self._send({"ok": True, "upgrades": state["auto_upgrades_applied"], "combined_ths": state["combined_ths"]})
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=hydro_miner_loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8385), H).serve_forever()
