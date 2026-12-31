#!/usr/bin/env python3
import json, sqlite3, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
PORT = 8436

OWNER_WALLET = "0x38435Eb469549166185b266c25c0391C650f0006"
ACTIVE_PORTS = [8088, 8321, 8414, 8426, 8428, 8430, 8432, 8434, 8436]

def month_key():
    return time.strftime("%Y-%m", time.gmtime())

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS vendor_build_credits (
            alloc_id INTEGER PRIMARY KEY AUTOINCREMENT,
            vendor_name TEXT,
            billing_cycle TEXT,
            monthly_credits_usd REAL,
            used_credits_usd REAL DEFAULT 0.0,
            bound_ports TEXT,
            status TEXT,
            updated_at INTEGER,
            UNIQUE(vendor_name, billing_cycle)
        )""")
        cycle = month_key()
        now = int(time.time())
        conn.execute(
            """INSERT OR IGNORE INTO vendor_build_credits
               (vendor_name, billing_cycle, monthly_credits_usd, used_credits_usd, bound_ports, status, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            ("OpenAI OpCo, LLC", cycle, 20.00, 0.00, json.dumps(ACTIVE_PORTS), "ACTIVE_LOCAL_QUOTA", now),
        )
    sync_to_ledger(cycle)

def sync_to_ledger(cycle):
    try:
        payload = json.dumps({
            "source": "OPENAI_OPCO_LLC_BUILD_CREDITS",
            "tx_ref": f"OPENAI_OPCO_BUILD_20_{cycle}",
            "gross_usd": 20.00,
            "expense_usd": 0.00,
            "net_usd": 20.00,
            "wallet": OWNER_WALLET,
            "merkle_root": f"VENDOR_ALLOC_{cycle}",
        }).encode()
        req = urllib.request.Request(
            "http://localhost:8414/api/income",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        urllib.request.urlopen(req, timeout=1.0).close()
    except Exception:
        pass

class CreditHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return

    def _send(self, code, data):
        raw = json.dumps(data, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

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

        if self.path in ("/", "/api/health", "/api/credits"):
            cycle = month_key()
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                conn.execute(
                    """INSERT OR IGNORE INTO vendor_build_credits
                       (vendor_name, billing_cycle, monthly_credits_usd, used_credits_usd, bound_ports, status, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?)""",
                    ("OpenAI OpCo, LLC", cycle, 20.00, 0.00, json.dumps(ACTIVE_PORTS), "ACTIVE_LOCAL_QUOTA", int(time.time())),
                )
                rows = conn.execute(
                    "SELECT vendor_name, billing_cycle, monthly_credits_usd, used_credits_usd, bound_ports, status, updated_at "
                    "FROM vendor_build_credits WHERE billing_cycle = ?",
                    (cycle,),
                ).fetchall()
            vendors = []
            for r in rows:
                rem = round(float(r[2]) - float(r[3]), 4)
                vendors.append({
                    "vendor": r[0],
                    "billing_cycle": r[1],
                    "monthly_allocation_usd": r[2],
                    "used_usd": r[3],
                    "remaining_usd": rem,
                    "bound_ports": json.loads(r[4]),
                    "status": r[5],
                    "updated_at": r[6],
                })
            self._send(200, {"status": "ONLINE", "version": "v825-vendor-build-credits", "allocations": vendors})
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
        if self.path == "/api/credits/consume":
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode() or "{}") if ln > 0 else {}
            vendor = body.get("vendor", "OpenAI OpCo, LLC")
            spend = float(body.get("amount_usd", 0.0))
            cycle = month_key()
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                conn.execute(
                    "UPDATE vendor_build_credits SET used_credits_usd = used_credits_usd + ?, updated_at = ? "
                    "WHERE vendor_name = ? AND billing_cycle = ?",
                    (spend, int(time.time()), vendor, cycle),
                )
            self._send(200, {"status": "METERED", "vendor": vendor, "cycle": cycle, "debited_usd": spend})
        else:
            self._send(404, {"error": "not_found"})

if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer(("0.0.0.0", PORT), CreditHandler).serve_forever()
