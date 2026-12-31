#!/usr/bin/env python3
import datetime, hashlib, hmac, json, os, shutil, sqlite3, subprocess, time, zoneinfo
from http.server import BaseHTTPRequestHandler

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
GRID_FAILOVER_UNTIL = 0.0
TTS_MUTED = False

def is_quiet_hours():
    hr = datetime.datetime.now(zoneinfo.ZoneInfo("America/New_York")).hour
    return hr >= 22 or hr < 7

def tts_say(msg):
    if shutil.which("termux-tts-speak"):
        subprocess.Popen(["termux-tts-speak", msg], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def init_db():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("PRAGMA journal_mode=WAL;")
        c.execute("CREATE TABLE IF NOT EXISTS vdc_tenants (tenant_id TEXT PRIMARY KEY, dc_zone TEXT, vni INTEGER, h100_slices INTEGER, nvme_tb INTEGER, staked_astra REAL, status TEXT, updated_at REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS settlement_blocks (block_height INTEGER PRIMARY KEY AUTOINCREMENT, prev_hash TEXT, merkle_root TEXT, popc_joules REAL, minted_astra REAL, burned_astra REAL, timestamp REAL)")
        if c.execute("SELECT COUNT(*) FROM settlement_blocks").fetchone()[0] == 0:
            c.execute("INSERT INTO settlement_blocks (prev_hash, merkle_root, popc_joules, minted_astra, burned_astra, timestamp) VALUES (?,?,?,?,?,?)", ("0"*64, hashlib.sha256(b"GENESIS_VDC").hexdigest(), 1480000.0, 1250.0, 312.5, time.time()))

def get_physical_twin():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        g = c.execute("SELECT COALESCE(SUM(h100_slices), 1024) FROM vdc_tenants WHERE status='ACTIVE'").fetchone()[0]
    return {"racks_total": 64, "h100_active": g, "storage_pb": 48.0, "total_kw": round(g * 0.784, 2), "pue": 1.35, "evap_delta_t_c": round(8.4 + (g / 1024.0) * 4.2, 2), "dwdm_gbps": round(1420.0 + (g / 1024.0) * 1380.0, 1), "dwdm_cap_gbps": 3200.0, "generators_ready": 20, "cutover_sec": 90, "power_source": "DIESEL-20X-GEN" if time.time() < GRID_FAILOVER_UNTIL else "DUKE-GRID-PRIMARY"}

def speak_hourly_briefing(force=False):
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        sla = c.execute("SELECT COALESCE(AVG(availability_pct), 99.8) FROM build_perf_metrics").fetchone()[0]
        blk = c.execute("SELECT COALESCE(MAX(block_height), 0) FROM settlement_blocks").fetchone()[0]
    msg = f"Sovereign V D C briefing. Rolling S L A {sla:.2f} percent. Block height {blk}."
    quiet = (not force) and is_quiet_hours()
    if not TTS_MUTED and not quiet: tts_say(msg)
    return {"spoken": (not TTS_MUTED and not quiet), "quiet_hours": is_quiet_hours(), "briefing": msg}
class VDCBridgeHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        b = json.dumps(data, indent=2).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"); self.send_header("Access-Control-Allow-Headers", "Content-Type"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self): self._send(200, {"ok": True})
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

        if self.path == "/api/vdc/physical-twin": return self._send(200, get_physical_twin())
        if self.path == "/api/vdc/status":
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                ts = [dict(zip(("tenant_id","dc_zone","vni","h100_slices","nvme_tb","staked_astra","status","updated_at"), r)) for r in c.execute("SELECT * FROM vdc_tenants").fetchall()]
                tip = c.execute("SELECT block_height, merkle_root, minted_astra, burned_astra FROM settlement_blocks ORDER BY block_height DESC LIMIT 1").fetchone()
            return self._send(200, {"version": "v742", "tenants": ts, "ledger_tip": tip})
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
        global GRID_FAILOVER_UNTIL, TTS_MUTED
        p = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path == "/api/rosetta/account/balance":
            addr = p.get("account_identifier", {}).get("address", "")
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                tip = c.execute("SELECT block_height, merkle_root FROM settlement_blocks ORDER BY block_height DESC LIMIT 1").fetchone() or (1, "0"*64)
                row = c.execute("SELECT astra_bal FROM crypto_wallets WHERE wallet_addr=?", (addr,)).fetchone() or c.execute("SELECT astra_bal FROM crypto_wallets LIMIT 1").fetchone()
            val = str(int(float(row[0] if row else 829000000.0) * 1000000))
            return self._send(200, {"block_identifier": {"index": tip[0], "hash": tip[1]}, "balances": [{"value": val, "currency": {"symbol": "ASTRA", "decimals": 6}}]})
        if self.path == "/api/rosetta/network/status":
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                tip = c.execute("SELECT block_height, merkle_root, timestamp FROM settlement_blocks ORDER BY block_height DESC LIMIT 1").fetchone() or (1, "0"*64, time.time())
            return self._send(200, {"current_block_identifier": {"index": tip[0], "hash": tip[1]}, "current_block_timestamp": int(tip[2]*1000), "peers": [{"peer_id": "DC-ALPHA-GREENSBORO"}, {"peer_id": "DC-BETA-PIEDMONT"}], "sync_status": {"synced": True}})
        if self.path == "/api/vdc/grid-test":
            GRID_FAILOVER_UNTIL = time.time() + 90.0; tts_say("Grid failover active for ninety seconds.")
            return self._send(200, {"failover_active": True, "twin": get_physical_twin()})
        if self.path == "/api/vdc/briefing": return self._send(200, speak_hourly_briefing(force=True))
        if self.path == "/api/vdc/tts-toggle":
            TTS_MUTED = not TTS_MUTED; return self._send(200, {"muted": TTS_MUTED, "quiet_hours": is_quiet_hours()})
        if self.path == "/api/vdc/provision":
            tid = p.get("tenant_id", f"vdc-{int(time.time())}"); sl = int(p.get("h100_slices", 32))
            with sqlite3.connect(DB_PATH, timeout=30.0) as c: c.execute("INSERT OR REPLACE INTO vdc_tenants VALUES (?,?,?,?,?,?,?,?)", (tid, p.get("dc_zone", "DC-ALPHA-GREENSBORO"), int(p.get("vni", 10300)), sl, int(p.get("nvme_tb", 2)), sl*4500.0, "ACTIVE", time.time()))
            return self._send(200, {"provisioned": tid, "h100_slices": sl})
        if self.path == "/api/vdc/reclaim":
            tid = p.get("tenant_id", "")
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                r = c.execute("SELECT h100_slices, staked_astra FROM vdc_tenants WHERE tenant_id=?", (tid,)).fetchone()
                if not r: return self._send(200, {"reclaimed": False})
                c.execute("DELETE FROM vdc_tenants WHERE tenant_id=?", (tid,))
            return self._send(200, {"reclaimed": True, "tenant_id": tid, "refunded_astra": r[1]})
        if self.path == "/api/vdc/settle":
            j, v = float(p.get("joules", 920000)), float(p.get("tx_volume", 150000))
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                last = c.execute("SELECT block_height, merkle_root FROM settlement_blocks ORDER BY block_height DESC LIMIT 1").fetchone() or (0, "0"*64)
                m, b = round((j/10000)*1.45, 6), round(v*0.0025, 6); mr = hashlib.sha256(f"{last[1]}:{j}:{time.time()}".encode()).hexdigest()
                c.execute("INSERT INTO settlement_blocks (prev_hash, merkle_root, popc_joules, minted_astra, burned_astra, timestamp) VALUES (?,?,?,?,?,?)", (last[1], mr, j, m, b, time.time()))
            return self._send(200, {"settled": True, "block": {"height": last[0]+1, "minted": m, "burned": b}})
        self._send(404, {"error": "not_found"})
    def log_message(self, *a): pass
