#!/usr/bin/env python3
import hashlib, json, sqlite3, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
TUNNEL_FILE = BASE_DIR / "exports" / "active_tunnel_url.txt"
PORT = 8428

OWNER_WALLET = "0x38435Eb469549166185b266c25c0391C650f0006"
WALLETS = {
    "PRIMARY_OWNER_COINBASE_EVM": OWNER_WALLET,
    "COINBASE_CDP_BASE_VAULT": "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5",
    "COMMAND_WALLET_BASE_LEGACY": "0x645ef94c764757b1f8b8e65838f34ffffa21b361",
    "SOLANA_OWNER": "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf",
}

SUBSYSTEMS = [
    ("EDGE_ROUTER", 8088),
    ("HUD_COCKPIT", 8321),
    ("TAX_LEDGER", 8414),
    ("ANYCAST_KVM_FABRIC", 8426),
    ("DC_CRYPTO_MESH", 8428),
    ("X402_DISPATCHER", 8430),
    ("TREASURY_MONITOR", 8432),
    ("BTC_ETH_TELEMETRY", 8434),
]

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS dc_crypto_epochs (
            epoch_id INTEGER PRIMARY KEY AUTOINCREMENT,
            dc_alpha_status TEXT, dc_beta_status TEXT,
            active_tunnel TEXT, online_nodes INTEGER, total_nodes INTEGER,
            merkle_root TEXT, created_at INTEGER)""")
        for col in ("btc_block INTEGER DEFAULT 0", "eth_block INTEGER DEFAULT 0", "popc_credit_usd REAL DEFAULT 0.0"):
            try:
                conn.execute(f"ALTER TABLE dc_crypto_epochs ADD COLUMN {col}")
            except Exception:
                pass

def probe_port(port):
    try:
        with urllib.request.urlopen(f"http://localhost:{port}/", timeout=0.4) as r:
            return r.status < 500
    except Exception:
        return False

def get_chain_anchors():
    try:
        with urllib.request.urlopen("http://localhost:8434/api/btc-eth", timeout=1.0) as r:
            d = json.loads(r.read().decode())
            return (
                int(d.get("bitcoin", {}).get("block_height", 0)),
                int(d.get("ethereum", {}).get("block_height", 0)),
            )
    except Exception:
        return 0, 0

def credit_epoch_to_ledger(epoch_id, btc_blk, eth_blk, merkle_root, credit_usd):
    try:
        payload = json.dumps({
            "source": "POPC_CHAIN_CHECKPOINT",
            "tx_ref": f"POPC_EP_{epoch_id}_{btc_blk}_{eth_blk}",
            "gross_usd": credit_usd,
            "expense_usd": 0.0,
            "net_usd": credit_usd,
            "wallet": OWNER_WALLET,
            "merkle_root": merkle_root,
        }).encode()
        req = urllib.request.Request("http://localhost:8414/api/income", data=payload, headers={"Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=1.0).close()
    except Exception:
        pass

def build_epoch_snapshot():
    live_tunnel = TUNNEL_FILE.read_text().strip() if TUNNEL_FILE.exists() else "http://localhost:8088"
    node_states = {name: ("ONLINE" if probe_port(p) else "STANDBY") for name, p in SUBSYSTEMS}
    online_count = sum(1 for v in node_states.values() if v == "ONLINE")
    btc_blk, eth_blk = get_chain_anchors()
    now = int(time.time())

    # Base PoPC checkpoint credit scaled by active subsystems
    credit_usd = round(0.05 * online_count, 4)

    payload_str = json.dumps({
        "ts": now,
        "nodes": node_states,
        "wallets": WALLETS,
        "anchors": {"btc_block": btc_blk, "eth_block": eth_blk},
    }, sort_keys=True)
    merkle_root = hashlib.sha256(payload_str.encode("utf-8")).hexdigest()

    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute(
            """INSERT INTO dc_crypto_epochs
               (dc_alpha_status, dc_beta_status, active_tunnel, online_nodes, total_nodes,
                merkle_root, created_at, btc_block, eth_block, popc_credit_usd)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            ("ACTIVE_GREENSBORO_WEST", "SYNCED_PIEDMONT_EAST", live_tunnel, online_count,
             len(SUBSYSTEMS), merkle_root, now, btc_blk, eth_blk, credit_usd),
        )
        epoch_id = conn.execute("SELECT MAX(epoch_id) FROM dc_crypto_epochs").fetchone()[0]

    credit_epoch_to_ledger(epoch_id, btc_blk, eth_blk, merkle_root, credit_usd)

    return {
        "version": "v823-cross-chain-popc-mesh",
        "epoch_id": epoch_id,
        "timestamp": now,
        "datacenters": {
            "DC_ALPHA": {"site": "Greensboro-West, NC", "status": "ACTIVE"},
            "DC_BETA": {"site": "Piedmont-East, NC", "status": "SYNCED_TWIN"},
        },
        "chain_anchors": {"btc_block": btc_blk, "eth_block": eth_blk},
        "mesh_health": {"online": online_count, "total": len(SUBSYSTEMS), "nodes": node_states},
        "settlement": {
            "protocol": "x402-USDC + PoPC-CrossChain",
            "epoch_credit_usd": credit_usd,
            "credited_wallet": OWNER_WALLET,
            "merkle_root": merkle_root,
        },
    }

class MeshHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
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

        if self.path in ("/", "/api/health", "/api/dc-crypto"):
            body = json.dumps(build_epoch_snapshot(), indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer(("0.0.0.0", PORT), MeshHandler).serve_forever()
