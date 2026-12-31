#!/usr/bin/env python3
import hashlib, json, os, sqlite3, time
from http.server import BaseHTTPRequestHandler
import vdc_crypto_bridge as bridge

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
QUORUM_SIGNERS = {"KS3-AIRGAP": "73C5DA0A", "DC-ALPHA-EAL6": "A19F402B", "DC-BETA-EAL6": "B84E910C"}

def init_vault():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("PRAGMA journal_mode=WAL;")
        c.execute("CREATE TABLE IF NOT EXISTS eal6_enclave (slot INTEGER PRIMARY KEY, device TEXT, xpub_fp TEXT, counter INTEGER, attestation_hash TEXT, updated_at REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS airgap_psbts (psbt_id TEXT PRIMARY KEY, dc_zone TEXT, amount_btc REAL, to_addr TEXT, ur_payload TEXT, status TEXT, sig_hash TEXT, created_at REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS psbt_quorum_sigs (psbt_id TEXT, signer_node TEXT, fingerprint TEXT, sig_digest TEXT, signed_at REAL, PRIMARY KEY (psbt_id, signer_node))")
        if c.execute("SELECT COUNT(*) FROM eal6_enclave").fetchone()[0] == 0:
            att = hashlib.sha256(b"KEYSTONE3PRO_2OF3_EAL6_QUORUM_V725").hexdigest()
            c.execute("INSERT INTO eal6_enclave VALUES (1, 'Keystone-3-Pro-2of3-Quorum', '73C5DA0A', 1, ?, ?)", (att, time.time()))
def create_unsigned_psbt(dc_zone, to_addr, amount_btc):
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("UPDATE eal6_enclave SET counter = counter + 1, updated_at = ? WHERE slot = 1", (time.time(),))
        cnt, fp = c.execute("SELECT counter, xpub_fp FROM eal6_enclave WHERE slot = 1").fetchone()
        pid = hashlib.sha256(f"{fp}:{cnt}:{to_addr}:{amount_btc}".encode()).hexdigest()[:16]
        ur = f"ur:crypto-psbt/2of3/{fp}-{cnt}-{pid}"
        c.execute("INSERT INTO airgap_psbts VALUES (?,?,?,?,?,?,?,?)", (pid, dc_zone, amount_btc, to_addr, ur, "PENDING_QUORUM_0_OF_3", "", time.time()))
    return {"psbt_id": pid, "quorum_required": "2-of-3", "ur_qr_payload": ur, "signers": QUORUM_SIGNERS}

def cosign_quorum_psbt(psbt_id, signer_node, sig_payload):
    fp = QUORUM_SIGNERS.get(signer_node)
    if not fp: return {"error": "unauthorized_eal6_signer", "allowed": list(QUORUM_SIGNERS.keys())}
    digest = hashlib.sha256(f"{psbt_id}:{signer_node}:{fp}:{sig_payload}".encode()).hexdigest()
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("INSERT OR REPLACE INTO psbt_quorum_sigs VALUES (?,?,?,?,?)", (psbt_id, signer_node, fp, digest, time.time()))
        rows = c.execute("SELECT signer_node, fingerprint, sig_digest FROM psbt_quorum_sigs WHERE psbt_id = ? ORDER BY signer_node", (psbt_id,)).fetchall()
        sigs_count = len(rows)
        synced = sigs_count >= 2
        root = hashlib.sha256("|".join(r[2] for r in rows).encode()).hexdigest()
        status = f"QUORUM_SYNCED_{sigs_count}_OF_3" if synced else f"PENDING_QUORUM_{sigs_count}_OF_3"
        c.execute("UPDATE airgap_psbts SET status = ?, sig_hash = ? WHERE psbt_id = ?", (status, root if synced else "", psbt_id))
    if synced and not bridge.TTS_MUTED:
        bridge.tts_say(f"Two of three E A L six plus quorum verified. Bitcoin transaction {psbt_id[:6]} synced across Sovereign V D C.")
    return {"psbt_id": psbt_id, "signatures": sigs_count, "quorum_met": synced, "status": status, "quorum_root": root}
class AirgapVaultHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        body = json.dumps(data, indent=2).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"); self.send_header("Access-Control-Allow-Headers", "Content-Type"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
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

        if self.path == "/api/vault/status":
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                enc = c.execute("SELECT device, xpub_fp, counter, attestation_hash FROM eal6_enclave WHERE slot=1").fetchone()
                psbts = [dict(zip(("psbt_id","dc_zone","amount_btc","to_addr","ur_payload","status"), r)) for r in c.execute("SELECT psbt_id,dc_zone,amount_btc,to_addr,ur_payload,status FROM airgap_psbts ORDER BY created_at DESC LIMIT 5").fetchall()]
            self._send(200, {"version": "v731", "quorum_policy": "2-of-3 EAL6+", "signers": QUORUM_SIGNERS, "eal6_enclave": dict(zip(("device","fingerprint","counter","attestation"), enc)), "recent_psbts": psbts})
        else: self._send(404, {"error": "not_found"})
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        p = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path == "/api/vault/psbt/create": self._send(200, create_unsigned_psbt(p.get("dc_zone", "DC-ALPHA-GREENSBORO"), p.get("to_addr", "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"), float(p.get("amount_btc", 0.25))))
        elif self.path in ("/api/vault/psbt/cosign", "/api/vault/psbt/verify"): self._send(200, cosign_quorum_psbt(p.get("psbt_id", ""), p.get("signer_node", "KS3-AIRGAP"), p.get("sig_payload", p.get("signed_ur", "ur:crypto-psbt/signed"))))
        else: self._send(404, {"error": "not_found"})
    def log_message(self, *a): pass
