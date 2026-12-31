#!/usr/bin/env python3
import csv, io, json, sqlite3, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
EXPORT_DIR = BASE_DIR / "exports"
PORT = 8414

POWER_RATE_KWH = 0.112
SPLIT_RULES = {
    "owner_net_pct": 0.70,
    "hardware_opex_pct": 0.20,
    "tax_reserve_pct": 0.10,
}

def init_db():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS revenue_ledger (
            entry_id INTEGER PRIMARY KEY AUTOINCREMENT,
            source TEXT, tx_ref TEXT UNIQUE,
            gross_usd REAL, expense_usd REAL, net_usd REAL,
            wallet TEXT, merkle_root TEXT, created_at INTEGER)""")
        cnt = conn.execute("SELECT COUNT(*) FROM revenue_ledger").fetchone()[0]
        if cnt == 0:
            conn.execute(
                """INSERT INTO revenue_ledger
                   (source, tx_ref, gross_usd, expense_usd, net_usd, wallet, merkle_root, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    "CLIENT_AI_TRAINING",
                    "INIT_CLIENT_AI_TRAINING_001",
                    250.00,
                    14.50,
                    235.50,
                    "0x38435Eb469549166185b266c25c0391C650f0006",
                    "GENESIS_ANCHOR",
                    int(time.time()),
                ),
            )

def build_tax_report():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        ledger_rows = conn.execute(
            "SELECT entry_id, source, tx_ref, gross_usd, expense_usd, net_usd, wallet, created_at "
            "FROM revenue_ledger ORDER BY entry_id ASC"
        ).fetchall()
        try:
            x402_cnt, x402_usdc = conn.execute(
                "SELECT COUNT(*), COALESCE(SUM(amount_usdc), 0.0) FROM x402_settlements"
            ).fetchone()
        except Exception:
            x402_cnt, x402_usdc = 0, 0.0
        try:
            epoch_cnt = conn.execute("SELECT COUNT(*) FROM dc_crypto_epochs").fetchone()[0]
        except Exception:
            epoch_cnt = 0
        try:
            treasury = conn.execute("""
                SELECT label, chain, address, native_bal, usdc_bal, polled_at
                FROM treasury_snapshots
                WHERE snap_id IN (SELECT MAX(snap_id) FROM treasury_snapshots GROUP BY label)
            """).fetchall()
        except Exception:
            treasury = []

    gross_total = round(sum(r[3] for r in ledger_rows), 6)
    expense_total = round(sum(r[4] for r in ledger_rows), 6)
    net_total = round(sum(r[5] for r in ledger_rows), 6)
    treasury_usdc = round(sum(t[4] for t in treasury), 6)

    splits = {
        "owner_take_usd": round(net_total * SPLIT_RULES["owner_net_pct"], 4),
        "hardware_opex_usd": round(net_total * SPLIT_RULES["hardware_opex_pct"], 4),
        "tax_reserve_usd": round(net_total * SPLIT_RULES["tax_reserve_pct"], 4),
    }

    return {
        "version": "v819-tax-split-exporter",
        "generated_at": int(time.time()),
        "jurisdiction": "US-NC (Greensboro)",
        "utility_rate_usd_kwh": POWER_RATE_KWH,
        "summary": {
            "ledger_entries": len(ledger_rows),
            "gross_usd": gross_total,
            "expense_usd": expense_total,
            "net_usd": net_total,
            "x402_settled_jobs": x402_cnt,
            "x402_settled_usdc": round(x402_usdc, 6),
            "dc_crypto_epochs": epoch_cnt,
            "live_treasury_usdc": treasury_usdc,
        },
        "revenue_splits": splits,
        "treasury_wallets": [
            {"label": t[0], "chain": t[1], "address": t[2], "native": t[3], "usdc": t[4], "polled_at": t[5]}
            for t in treasury
        ],
        "entries": [
            {
                "entry_id": r[0], "source": r[1], "tx_ref": r[2],
                "gross_usd": r[3], "expense_usd": r[4], "net_usd": r[5],
                "wallet": r[6], "created_at": r[7],
            }
            for r in ledger_rows
        ],
    }

def render_csv(report):
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["entry_id", "source", "tx_ref", "gross_usd", "expense_usd", "net_usd", "owner_70pct", "opex_20pct", "tax_10pct", "wallet", "created_at"])
    for e in report["entries"]:
        net = float(e["net_usd"])
        w.writerow([
            e["entry_id"], e["source"], e["tx_ref"],
            e["gross_usd"], e["expense_usd"], net,
            round(net * 0.70, 4), round(net * 0.20, 4), round(net * 0.10, 4),
            e["wallet"], e["created_at"],
        ])
    return buf.getvalue()

class TaxHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def _send(self, code, ctype, raw, extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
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

        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        if parsed.path in ("/", "/api/health", "/api/tax", "/api/tax/export"):
            rep = build_tax_report()
            fmt = (qs.get("format", ["json"])[0]).lower()
            if fmt == "csv":
                csv_txt = render_csv(rep)
                (EXPORT_DIR / "tax_ledger_latest.csv").write_text(csv_txt, encoding="utf-8")
                self._send(200, "text/csv; charset=utf-8", csv_txt.encode("utf-8"),
                           {"Content-Disposition": 'attachment; filename="astra_tax_ledger.csv"'})
            else:
                js_txt = json.dumps(rep, indent=2)
                (EXPORT_DIR / "tax_ledger_latest.json").write_text(js_txt, encoding="utf-8")
                self._send(200, "application/json", js_txt.encode("utf-8"))
        else:
            self._send(404, "application/json", b'{"error":"not_found"}')

    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path == "/api/income":
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode() or "{}") if ln > 0 else {}
            gross = float(body.get("gross_usd", body.get("total_usdc", 0.0)))
            exp = float(body.get("expense_usd", round(gross * 0.01, 6)))
            net = float(body.get("net_usd", round(gross - exp, 6)))
            tx_ref = body.get("tx_ref") or f"LEDGER_{int(time.time() * 1000)}"
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                conn.execute(
                    """INSERT OR IGNORE INTO revenue_ledger
                       (source, tx_ref, gross_usd, expense_usd, net_usd, wallet, merkle_root, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        body.get("source", "X402_SETTLEMENT"),
                        tx_ref,
                        gross,
                        exp,
                        net,
                        body.get("wallet", "0x38435Eb469549166185b266c25c0391C650f0006"),
                        body.get("merkle_root", ""),
                        int(time.time()),
                    ),
                )
            self._send(200, "application/json", json.dumps({"status": "RECORDED", "tx_ref": tx_ref, "net_usd": net}).encode())
        else:
            self._send(404, "application/json", b'{"error":"not_found"}')

if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer(("0.0.0.0", PORT), TaxHandler).serve_forever()
