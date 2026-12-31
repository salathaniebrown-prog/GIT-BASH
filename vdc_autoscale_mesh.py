#!/usr/bin/env python3
import json, os, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
PORT = 8376
DATALAB_URL = "http://127.0.0"
MAX_H100_CLUSTER = 1024

def poll_datalab_mempool():
    try:
        with urllib.request.urlopen(DATALAB_URL, timeout=1.5) as r:
            data = json.loads(r.read().decode())
            return float(data.get("surge_ratio", 0.42)), int(data.get("pending_tx", 1200))
    except Exception:
        return 0.42, 1200

def evaluate_autoscale_and_slashing():
    surge_ratio, pending_tx = poll_datalab_mempool()
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS slashing_events (
                event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                tenant_id TEXT,
                slashed_astra REAL,
                burned_astra REAL,
                liquidity_pool_astra REAL,
                reason TEXT,
                timestamp REAL
            )
        """)
        total_slices = conn.execute("SELECT COALESCE(SUM(h100_slices), 0) FROM vdc_tenants WHERE status='ACTIVE'").fetchone()[0]
        if surge_ratio >= 0.75 and total_slices < MAX_H100_CLUSTER:
            add_slices = min(64, MAX_H100_CLUSTER - total_slices)
            tid = f"vdc-surge-{int(time.time())}"
            zone = "DC-ALPHA-GREENSBORO" if total_slices % 128 == 0 else "DC-BETA-PIEDMONT"
            vni = 10400 + (total_slices % 500)
            conn.execute(
                "INSERT INTO vdc_tenants VALUES (?,?,?,?,?,?,?,?)",
                (tid, zone, vni, add_slices, 4, add_slices * 4500.0, "ACTIVE", time.time())
            )

        degraded = conn.execute("SELECT tenant_id, staked_astra FROM vdc_tenants WHERE status='DEGRADED'").fetchall()
        for tid, stake in degraded:
            penalty = round(stake * 0.025, 4)
            burn_cut = round(penalty * 0.5, 4)
            liq_cut = round(penalty - burn_cut, 4)
            conn.execute("UPDATE vdc_tenants SET staked_astra = MAX(0, staked_astra - ?), status='SLASHED', updated_at=? WHERE tenant_id=?",
                         (penalty, time.time(), tid))
            conn.execute("INSERT INTO slashing_events (tenant_id, slashed_astra, burned_astra, liquidity_pool_astra, reason, timestamp) VALUES (?,?,?,?,?,?)",
                         (tid, penalty, burn_cut, liq_cut, "NODE_HEARTBEAT_TIMEOUT", time.time()))
    return {"surge_ratio": surge_ratio, "pending_tx": pending_tx, "allocated_h100": total_slices}

def background_loop():
    while True:
        evaluate_autoscale_and_slashing()
        time.sleep(5)

def build_spatial_payload():
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        rows = conn.execute("SELECT tenant_id, dc_zone, vni, h100_slices, staked_astra, status FROM vdc_tenants").fetchall()
        tip = conn.execute("SELECT block_height, merkle_root, minted_astra, burned_astra FROM settlement_blocks ORDER BY block_height DESC LIMIT 1").fetchone()
        slash_sum = conn.execute("SELECT COALESCE(SUM(liquidity_pool_astra), 0.0) FROM slashing_events").fetchone()[0]
    racks = []
    for idx, (tid, zone, vni, slices, stake, status) in enumerate(rows):
        x_offset = -18.0 if "ALPHA" in zone else 18.0
        racks.append({
            "id": tid,
            "zone": zone,
            "vni": vni,
            "pos": [x_offset + (idx % 8) * 2.2, 0.0, (idx // 8) * 3.0],
            "height_scale": round(max(0.5, slices / 128.0), 2),
            "color": "#00ffcc" if status == "ACTIVE" else "#ff3366",
            "staked_astra": stake
        })
    return {
        "version": "v700",
        "cockpit_target": ":8321",
        "cross_vdc_liquidity_astra": slash_sum,
        "ledger_tip": tip,
        "spatial_racks": racks
    }

class AutoscaleSpatialHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        body = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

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

        if self.path == "/api/vdc/spatial-scene":
            self._send(200, build_spatial_payload())
        elif self.path == "/api/vdc/autoscale/tick":
            self._send(200, evaluate_autoscale_and_slashing())
        else:
            self._send(404, {"error": "not_found"})

    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        length = int(self.headers.get("Content-Length", 0))
        payload = json.loads(self.rfile.read(length) or b"{}")
        if self.path == "/api/vdc/slash-trigger":
            tid = payload.get("tenant_id")
            with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
                conn.execute("UPDATE vdc_tenants SET status='DEGRADED', updated_at=? WHERE tenant_id=?", (time.time(), tid))
            res = evaluate_autoscale_and_slashing()
            self._send(200, {"slashing_evaluated": True, "tenant_id": tid, "state": res})
        else:
            self._send(404, {"error": "not_found"})

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    threading.Thread(target=background_loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), AutoscaleSpatialHandler).serve_forever()
