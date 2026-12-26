import time, json, sqlite3, hashlib
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_kernel_wal.db"
STATE_FILE = ROOT / "backups" / "v627_crypto_state.json"

def load_crypto():
    if STATE_FILE.exists():
        try:
            return json.loads(STATE_FILE.read_text())
        except Exception:
            pass
    return {
        "wallets_active": 5,
        "chains": "BTC | EVM | SEALEVEL",
        "x402_settled": 148,
        "credits_pool": 4200,
        "pqc_algo": "ML-KEM-1024",
        "merkle_head": "c57baef0f9a1"
    }

def save_crypto(st):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(st))

def settle_x402_batch(amount=100):
    st = load_crypto()
    st["x402_settled"] = int(st.get("x402_settled", 148)) + 1
    st["credits_pool"] = int(st.get("credits_pool", 4200)) + int(amount)
    raw = f"{time.time()}:{st['x402_settled']}:{st['credits_pool']}".encode()
    merkle = hashlib.sha256(raw).hexdigest()[:14]
    st["merkle_head"] = merkle
    save_crypto(st)

    conn = sqlite3.connect(str(DB_PATH))
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("CREATE TABLE IF NOT EXISTS x402_crypto_ledger (id INTEGER PRIMARY KEY, ts INTEGER, tx_num INTEGER, credits INTEGER, pqc TEXT, merkle TEXT);")
    conn.execute(
        "INSERT INTO x402_crypto_ledger (ts, tx_num, credits, pqc, merkle) VALUES (?, ?, ?, ?, ?);",
        (int(time.time()), st["x402_settled"], st["credits_pool"], st["pqc_algo"], merkle)
    )
    conn.commit()
    conn.close()
    return st

def get_state():
    return {"crypto_x402": load_crypto()}

def handle_post(path, raw):
    if path != "/api/v627/x402_settle":
        return None
    amt = 100
    if raw:
        try:
            amt = int(json.loads(raw).get("credits", 100))
        except Exception:
            pass
    return {"ok": True, "crypto_x402": settle_x402_batch(amt)}
