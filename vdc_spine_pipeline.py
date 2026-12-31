#!/usr/bin/env python3
import json, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

state = {
    "version": "v771-unified-spine-pipeline",
    "port": 8379,
    "pipeline": "DC-ALPHA(:8321) -> DC-BETA(:8345) -> DATALAB(:8372) -> 5WALLET(:8373) -> COTRAIN(:8375)",
    "cycles": 0,
    "total_routed_astra": 0.0,
    "ram_mode": "LEAN-SPINE",
    "status": "ONLINE"
}

def req_json(url, payload=None):
    r = urllib.request.Request(
        url,
        data=json.dumps(payload).encode() if payload else None,
        headers={"Content-Type": "application/json"},
        method="POST" if payload else "GET"
    )
    with urllib.request.urlopen(r, timeout=1.5) as resp:
        return json.loads(resp.read().decode())

def execute_spine_pass(boost_astra=100.0):
    # 1. Read Dual-DC Feeder (:8377) + Crypto Datalab (:8372)
    for ep in ("http://127.0.0.1:8377", "http://127.0.0"):
        try:
            req_json(ep)
        except Exception:
            pass
    # 2. Push straight into 5-Wallet Splitter (:8373) & Co-Trainer (:8375)
    for ep in ("http://127.0.0.1:8373", "http://127.0.0.1:8375"):
        try:
            req_json(ep, {"amount": boost_astra, "source": "SPINE-PIPELINE-8379"})
        except Exception:
            pass
    state["cycles"] += 1
    state["total_routed_astra"] += boost_astra
    return state

def loop():
    while True:
        execute_spine_pass(100.0)
        time.sleep(10)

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
        self._out(execute_spine_pass(500.0))
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8379), H).serve_forever()

# v772 Hourly Local SQLite WAL + Git Auto-Checkpoint (Zero Off-Device Push)
def _v772_hourly_checkpoint():
    import os, sqlite3, subprocess
    base = os.path.expanduser("~/projects/GIT-BASH")
    os.makedirs(os.path.join(base, "backups"), exist_ok=True)
    while True:
        try:
            db = os.path.join(base, "astra_datalab.db")
            if os.path.exists(db):
                c = sqlite3.connect(db, timeout=20.0)
                c.execute("PRAGMA wal_checkpoint(TRUNCATE);")
                c.close()
                ts = time.strftime("%Y%m%d_%H%M")
                subprocess.run(["cp", "-f", db, os.path.join(base, "backups", f"astra_datalab_{ts}.db")], check=False)
            subprocess.run(["git", "-C", base, "add", "-A"], check=False)
            subprocess.run(["git", "-C", base, "commit", "-m", f"v772-auto-checkpoint: {time.strftime('%Y-%m-%d %H:%M')}"], check=False)
        except Exception:
            pass
        time.sleep(3600)

threading.Thread(target=_v772_hourly_checkpoint, daemon=True).start()

# v774 One-Click JSON + CSV Ledger Audit Exporter -> ~/projects/GIT-BASH/backups/
_orig_do_post_v774 = H.do_POST
def _v774_do_post(self):
    if self.path == "/export":
        import csv, os
        base = os.path.expanduser("~/projects/GIT-BASH")
        bdir = os.path.join(base, "backups")
        os.makedirs(bdir, exist_ok=True)
        ts = time.strftime("%Y%m%d_%H%M%S")
        snap = {"ts": ts, "spine": state, "wallets": {}, "chain_watch": {}, "cotrain": {}, "dual_dc": {}}
        for key, url in [("wallets", "http://127.0.0.1:8373"), ("chain_watch", "http://127.0.0.1:8374"), ("cotrain", "http://127.0.0.1:8375"), ("dual_dc", "http://127.0.0.1:8377")]:
            try:
                snap[key] = req_json(url)
            except Exception:
                pass
        jpath = os.path.join(bdir, f"astra_ledger_audit_{ts}.json")
        cpath = os.path.join(bdir, f"astra_ledger_audit_{ts}.csv")
        json.dump(snap, open(jpath, "w"), indent=2)
        with open(cpath, "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["slot", "address", "share_pct", "astra_balance"])
            for row in snap.get("wallets", {}).get("wallets", []):
                w.writerow([row.get("slot"), row.get("address"), row.get("share"), row.get("astra")])
        self._out({"ok": True, "json": os.path.basename(jpath), "csv": os.path.basename(cpath)})
        return
    _orig_do_post_v774(self)

H.do_POST = _v774_do_post

# v774 One-Click JSON + CSV Ledger Audit Exporter -> ~/projects/GIT-BASH/backups/
_orig_do_post_v774 = H.do_POST
def _v774_do_post(self):
    if self.path == "/export":
        import csv, os
        base = os.path.expanduser("~/projects/GIT-BASH")
        bdir = os.path.join(base, "backups")
        os.makedirs(bdir, exist_ok=True)
        ts = time.strftime("%Y%m%d_%H%M%S")
        snap = {"ts": ts, "spine": state, "wallets": {}, "chain_watch": {}, "cotrain": {}, "dual_dc": {}}
        for key, url in [("wallets", "http://127.0.0.1:8373"), ("chain_watch", "http://127.0.0.1:8374"), ("cotrain", "http://127.0.0.1:8375"), ("dual_dc", "http://127.0.0.1:8377")]:
            try:
                snap[key] = req_json(url)
            except Exception:
                pass
        jpath = os.path.join(bdir, f"astra_ledger_audit_{ts}.json")
        cpath = os.path.join(bdir, f"astra_ledger_audit_{ts}.csv")
        json.dump(snap, open(jpath, "w"), indent=2)
        with open(cpath, "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["slot", "address", "share_pct", "astra_balance"])
            for row in snap.get("wallets", {}).get("wallets", []):
                w.writerow([row.get("slot"), row.get("address"), row.get("share"), row.get("astra")])
        self._out({"ok": True, "json": os.path.basename(jpath), "csv": os.path.basename(cpath)})
        return
    _orig_do_post_v774(self)

H.do_POST = _v774_do_post
