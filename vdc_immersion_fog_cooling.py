#!/usr/bin/env python3
import hashlib, json, os, random, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")

state = {
    "version": "v780-immersion-shroud-fog-c6",
    "port": 8387,
    "mode": "SILENT-DIELECTRIC",
    "shroud_ventilation": {
        "shroud_spec": "3D-PRINTED-ASA-DUAL-DUCT-V4",
        "inline_fan_pct": 42,
        "inline_cfm": 680,
        "noise_dba": 37.4,
        "controller": "PID-ENV-AUTO"
    },
    "dielectric_tanks": {
        "fluid": "SYNTHETIC-DIELECTRIC-MAX-HT",
        "tanks_active": 4,
        "tank_temp_c": 38.2,
        "heat_transfer_kw": 148.5,
        "enclosed_seal": "HERMETIC-LOCKED"
    },
    "fog_hashing_c6": {
        "unit": "FOG-HASHING-C6-MANIFOLD",
        "dc_alpha_bridge": "GREENSBORO-WEST-ONLINE",
        "dc_beta_bridge": "PIEDMONT-EAST-SYNCED",
        "combined_pue": 1.03,
        "c6_flow_lpm": 44.0
    },
    "thermal_yield_astra": 0.0,
    "status": "SILENT-MAX-TRANSFER"
}

def post_json(url, payload):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=1.5) as r:
        return json.loads(r.read().decode())

def thermal_controller_loop():
    while True:
        # 1. PID Environmental Controller adjusting 3D-shroud smart inline fans & dielectric bath
        base_t = 37.8 if state["mode"] == "SILENT-DIELECTRIC" else 34.5
        tank_t = round(base_t + random.uniform(0.0, 1.1), 1)
        fan_pct = 38 if state["mode"] == "SILENT-DIELECTRIC" else 76
        dba = round(35.8 + (fan_pct * 0.045), 1)
        cfm = int(fan_pct * 16.2)

        state["dielectric_tanks"]["tank_temp_c"] = tank_t
        state["shroud_ventilation"].update({"inline_fan_pct": fan_pct, "inline_cfm": cfm, "noise_dba": dba})

        # 2. Sync with :8385 Hydro Miner Fleet & credit PUE efficiency bonus to :8373 & :8375
        try:
            urllib.request.urlopen("http://127.0.0.1:8385", timeout=1.2).read()
        except Exception:
            pass

        bonus = 165.0
        state["thermal_yield_astra"] += bonus
        for ep in ("http://127.0.0.1:8373", "http://127.0.0.1:8375"):
            try:
                post_json(ep, {"amount": bonus, "source": "IMMERSION-C6-8387", "pue": 1.03})
            except Exception:
                pass

        try:
            c = sqlite3.connect(DB, timeout=20.0)
            c.execute("PRAGMA journal_mode=WAL;")
            c.execute("CREATE TABLE IF NOT EXISTS v780_immersion_c6 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, mode TEXT, tank_c REAL, dba REAL, fan_pct INT, astra REAL)")
            c.execute("INSERT INTO v780_immersion_c6 (ts, mode, tank_c, dba, fan_pct, astra) VALUES (?, ?, ?, ?, ?, ?)",
                      (time.time(), state["mode"], tank_t, dba, fan_pct, bonus))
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
        state["mode"] = "TURBO-OVERCLOCK" if state["mode"] == "SILENT-DIELECTRIC" else "SILENT-DIELECTRIC"
        self._send({"ok": True, "mode": state["mode"]})
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=thermal_controller_loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8387), H).serve_forever()

# v781 Parametric 3D-Printed Shroud CAD/STL Generator + VDC-POPC (:8374) Thermal Multiplier
SHROUD_SPECS = {
    "s19_hydro_dual120_to_8in": {"intake_w_mm": 244.0, "intake_h_mm": 122.0, "duct_dia_mm": 203.2, "loft_len_mm": 135.0, "wall_mm": 2.8, "material": "ASA-CF"},
    "avalon_q_140_to_8in": {"intake_w_mm": 140.0, "intake_h_mm": 140.0, "duct_dia_mm": 203.2, "loft_len_mm": 115.0, "wall_mm": 2.6, "material": "PETG-HF"},
    "bitaxe_naja_60_to_4in": {"intake_w_mm": 62.0, "intake_h_mm": 62.0, "duct_dia_mm": 101.6, "loft_len_mm": 75.0, "wall_mm": 2.2, "material": "PETG-HF"}
}

def _v781_build_ascii_stl(spec):
    w, h, r, L = spec["intake_w_mm"]/2.0, spec["intake_h_mm"]/2.0, spec["duct_dia_mm"]/2.0, spec["loft_len_mm"]
    pts_b = [(-w,-h,0), (w,-h,0), (w,h,0), (-w,h,0)]
    pts_t = [(-r*0.7,-r*0.7,L), (r*0.7,-r*0.7,L), (r*0.7,r*0.7,L), (-r*0.7,r*0.7,L)]
    lines = ["solid astra_v781_shroud"]
    for i in range(4):
        j = (i + 1) % 4
        for tri in [(pts_b[i], pts_b[j], pts_t[j]), (pts_b[i], pts_t[j], pts_t[i])]:
            lines.append("  facet normal 0.0 0.0 1.0\n    outer loop")
            for p in tri:
                lines.append(f"      vertex {p[0]:.2f} {p[1]:.2f} {p[2]:.2f}")
            lines.append("    endloop\n  endfacet")
    lines.append("endsolid astra_v781_shroud")
    return "\n".join(lines)

def _v781_popc_thermal_loop():
    while True:
        try:
            pue = float(state.get("fog_hashing_c6", {}).get("combined_pue", 1.03))
            dba = float(state.get("shroud_ventilation", {}).get("noise_dba", 37.4))
            mult = round(max(1.10, (1.45 - pue) + (45.0 - dba) * 0.015), 3)
            state["popc_multiplier"] = mult
            payload = {"source": "FOG-C6-8387", "pue": pue, "noise_dba": dba, "popc_multiplier": mult, "heat_kw": 148.5}
            for url in ("http://127.0.0.1:8374", "http://127.0.0.1:8373"):
                try:
                    post_json(url, payload if "8374" in url else {"amount": round(120.0 * mult, 2), "source": "POPC-C6-8387"})
                except Exception:
                    pass
        except Exception:
            pass
        time.sleep(8)

_orig_do_get_v781 = H.do_GET
def _v781_do_get(self):
    if self.path == "/shroud-spec":
        self._send({"ok": True, "version": "v781", "models": SHROUD_SPECS, "stl_endpoint": "http://127.0.0"})
        return
    if self.path == "/shroud.stl":
        stl = _v781_build_ascii_stl(SHROUD_SPECS["s19_hydro_dual120_to_8in"]).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/sla")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(stl)))
        self.end_headers()
        self.wfile.write(stl)
        return
    _orig_do_get_v781(self)

H.do_GET = _v781_do_get
threading.Thread(target=_v781_popc_thermal_loop, daemon=True).start()
