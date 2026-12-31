#!/usr/bin/env python3
import base64, hashlib, hmac, json, os, sqlite3, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from astra_rpc_verifier import verify_onchain_tx

try:
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    from cryptography.hazmat.primitives import serialization
    HAS_ED25519 = True
except Exception:
    HAS_ED25519 = False

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
KEY_DIR = BASE_DIR / "exports" / "keys"
AUDIT_LOG = BASE_DIR / "exports" / "x402_settlements.jsonl"
PORT = 8430

WALLETS = {
    "BASE_EVM": "0x38435Eb469549166185b266c25c0391C650f0006",
    "BASE_CDP_VAULT": "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5",
    "SOLANA": "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf",
}

TARGETS = {
    "gpu_inference": ("pve-gpu-02 (10x RTX 5060 Ti)", "http://127.0.0", 8408),
    "cpu_kvm": ("pve-z8-01 (HP Z8 Dual-Xeon)", "http://127.0.0", 8410),
}

def load_signer():
    KEY_DIR.mkdir(parents=True, exist_ok=True)
    if HAS_ED25519:
        pf = KEY_DIR / "astra_ed25519.pem"
        if pf.exists():
            priv = serialization.load_pem_private_key(pf.read_bytes(), password=None)
        else:
            priv = Ed25519PrivateKey.generate()
            pf.write_bytes(priv.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.PKCS8,
                serialization.NoEncryption(),
            ))
            os.chmod(pf, 0o600)
        pub = base64.b64encode(priv.public_key().public_bytes(
            serialization.Encoding.Raw, serialization.PublicFormat.Raw
        )).decode("ascii")
        return ("ED25519", pub, lambda m: base64.b64encode(priv.sign(m)).decode("ascii"))
    sf = KEY_DIR / "astra_hmac.key"
    if not sf.exists():
        sf.write_bytes(os.urandom(32))
        os.chmod(sf, 0o600)
    sec = sf.read_bytes()
    return ("HMAC-SHA256", hashlib.sha256(sec).hexdigest()[:24], lambda m: hmac.new(sec, m, hashlib.sha256).hexdigest())

ALGO, PUB_ID, SIGN_FN = load_signer()

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS x402_settlements (
            settlement_id INTEGER PRIMARY KEY AUTOINCREMENT,
            tx_ref TEXT UNIQUE, chain TEXT, recipient_wallet TEXT,
            amount_usdc REAL, workload_type TEXT, target_node TEXT,
            epoch_id INTEGER, merkle_root TEXT, signature TEXT,
            dispatch_status TEXT, created_at INTEGER)""")

def latest_epoch():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        row = conn.execute("SELECT epoch_id, merkle_root FROM dc_crypto_epochs ORDER BY epoch_id DESC LIMIT 1").fetchone()
        if row:
            return row[0], row[1]
    return 0, hashlib.sha256(f"genesis-{int(time.time())}".encode()).hexdigest()

def post_json(url, payload):
    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=1.0) as r:
            return r.status < 500
    except Exception:
        return False

def settle_and_dispatch(body, pay_hdr):
    now = int(time.time())
    chain = str(body.get("chain", "BASE_EVM")).upper()
    wallet = WALLETS.get(chain, WALLETS["BASE_EVM"])
    amt = float(body.get("amount_usdc", 0.25))
    wtype = body.get("workload_type", "gpu_inference")
    ok_tx, rpc_note = verify_onchain_tx(chain, body.get('tx_hash', pay_hdr))
    if not ok_tx:
        return {'status': 'REJECTED_UNVERIFIED_TX', 'rpc': rpc_note}
    if wtype not in TARGETS:
        wtype = "gpu_inference"
    tx_ref = body.get("tx_ref") or hashlib.sha256(f"{pay_hdr}:{now}:{amt}".encode()).hexdigest()[:24]
    ep_id, mroot = latest_epoch()
    msg = json.dumps({"tx_ref": tx_ref, "chain": chain, "wallet": wallet, "amt": amt, "ep": ep_id, "root": mroot, "ts": now}, sort_keys=True).encode()
    sig = SIGN_FN(msg)
    node_name, node_url, node_port = TARGETS[wtype]
    ok = post_json(node_url, {"tx_ref": tx_ref, "workload": body.get("payload", {}), "merkle_root": mroot})
    d_stat = f"DISPATCHED:{node_port}" if ok else f"QUEUED:{node_port}"
    post_json("http://127.0.0", {"source": f"X402_{chain}", "tx_ref": tx_ref, "gross_usd": amt, "net_usd": round(amt * 0.99, 6), "wallet": wallet})
    rec = {"tx_ref": tx_ref, "chain": chain, "recipient_wallet": wallet, "amount_usdc": amt, "workload_type": wtype, "target_node": node_name, "epoch_id": ep_id, "merkle_root": mroot, "signer_algo": ALGO, "signer_pub": PUB_ID, "signature": sig, "dispatch_status": d_stat, "created_at": now}
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("INSERT OR IGNORE INTO x402_settlements (tx_ref, chain, recipient_wallet, amount_usdc, workload_type, target_node, epoch_id, merkle_root, signature, dispatch_status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                     (tx_ref, chain, wallet, amt, wtype, node_name, ep_id, mroot, sig, d_stat, now))
    with AUDIT_LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec) + "\n")
    return rec

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def _send(self, code, data, hdrs=None):
        raw = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        for k, v in (hdrs or {}).items():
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

        if self.path in ("/", "/api/health", "/api/settlements"):
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                cnt, tot = conn.execute("SELECT COUNT(*), COALESCE(SUM(amount_usdc),0) FROM x402_settlements").fetchone()
            ep_id, mroot = latest_epoch()
            self._send(200, {"status": "ONLINE", "version": "v816", "signer": {"algo": ALGO, "pub": PUB_ID}, "latest_anchor": {"epoch_id": ep_id, "merkle_root": mroot}, "totals": {"settled_jobs": cnt, "settled_usdc": round(tot, 6)}, "wallets": WALLETS})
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
        if self.path == "/api/dispatch":
            pay = self.headers.get("X-PAYMENT", "").strip()
            if not pay:
                self._send(402, {"error": "Payment Required", "accepts": [{"network": "base", "asset": "USDC", "payTo": WALLETS["BASE_CDP_VAULT"], "amount": "0.25"}, {"network": "solana", "asset": "USDC", "payTo": WALLETS["SOLANA"], "amount": "0.25"}]}, {"X-Payment-Required": "x402-usdc"})
                return
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode() or "{}") if ln > 0 else {}
            self._send(200, {"status": "SETTLED_AND_DISPATCHED", "receipt": settle_and_dispatch(body, pay)})
        else:
            self._send(404, {"error": "not_found"})

if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
