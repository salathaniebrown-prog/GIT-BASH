#!/usr/bin/env python3
import hashlib, json, os, sqlite3, subprocess, time
from http.server import BaseHTTPRequestHandler
import vdc_crypto_exchange as exch, vdc_enterprise_hsm as hsm

BASE = os.path.expanduser("~/projects/GIT-BASH")
DB = os.path.join(BASE, "vdc_ledger.db")

def init_dev_rewards():
    with sqlite3.connect(DB, timeout=30.0) as c:
        c.execute("CREATE TABLE IF NOT EXISTS dev_commit_claims (commit_hash TEXT PRIMARY KEY, subject TEXT, reward_astra REAL, hsm_sig TEXT, claimed_at REAL)")

def claim_git_commits(limit=15):
    init_dev_rewards()
    out = subprocess.check_output(["git", "-C", BASE, "log", f"-n{limit}", "--pretty=format:%H|%s"], text=True)
    new_cnt, earned = 0, 0.0
    with sqlite3.connect(DB, timeout=30.0) as c:
        for line in out.strip().splitlines():
            if "|" not in line: continue
            ch, subj = line.split("|", 1)
            if c.execute("SELECT 1 FROM dev_commit_claims WHERE commit_hash=?", (ch,)).fetchone(): continue
            rew = 500.0 if any(k in subj.lower() for k in ("hsm", "vault", "master", "core", "rosetta")) else 250.0
            sig = hsm.hsm_sign_tx("SLOT-02-DEV-BOUNTY", "HYBRID-ECDSA-MLDSA65", f"{ch}:{rew}")["signature"]
            c.execute("INSERT INTO dev_commit_claims VALUES (?,?,?,?,?)", (ch, subj[:80], rew, sig, time.time()))
            new_cnt += 1; earned += rew
        if earned > 0:
            c.execute("UPDATE crypto_wallets SET astra_bal = astra_bal + ?, updated_at = ? WHERE rowid = 1", (earned, time.time()))
        tot_earned = c.execute("SELECT COALESCE(SUM(reward_astra), 0) FROM dev_commit_claims").fetchone()[0]
        tot_commits = c.execute("SELECT COUNT(*) FROM dev_commit_claims").fetchone()[0]
    if earned > 0: exch.sync_all_online_wallets()
    return {"version": "v754", "newly_claimed_commits": new_cnt, "earned_now_astra": earned, "total_commits_paid": tot_commits, "total_dev_earned_astra": tot_earned}
class DevBountyHandler(BaseHTTPRequestHandler):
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

        if self.path == "/api/dev/stats":
            init_dev_rewards()
            with sqlite3.connect(DB, timeout=30.0) as c:
                tot = c.execute("SELECT COALESCE(SUM(reward_astra), 0), COUNT(*) FROM dev_commit_claims").fetchone()
            return self._send(200, {"version": "v754", "owner": "Salathaniebrown@gmail.com", "total_dev_earned_astra": tot[0], "verified_commits": tot[1]})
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
        if self.path == "/api/dev/claim-commits": return self._send(200, claim_git_commits(25))
        self._send(404, {"error": "not_found"})
    def log_message(self, *a): pass
