import json, socket, sqlite3, time, hashlib, secrets, urllib.request
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
EVM_WALLET = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"
SOL_WALLET = "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf"
def _db():
    c = sqlite3.connect(DB_PATH, timeout=30)
    c.execute("PRAGMA journal_mode=WAL;"); c.execute("PRAGMA busy_timeout=30000;")
    c.execute("CREATE TABLE IF NOT EXISTS compute_invoices_v1085 (invoice_id TEXT PRIMARY KEY, ts REAL, client_org TEXT, gpu_hours REAL, usd_amount REAL, chain TEXT, token TEXT, pay_to_wallet TEXT, status TEXT, receipt_sha256 TEXT)")
    return c
def create_compute_invoice(client="ENTERPRISE-AI-CLIENT", hours=10.0, rate=2.45, chain="BASE", token="USDC"):
    ts = round(time.time(), 2)
    inv_id = "INV-" + secrets.token_hex(4).upper()
    usd = round(float(hours) * float(rate), 2)
    wallet = SOL_WALLET if chain.upper() == "SOLANA" else EVM_WALLET
    sha = hashlib.sha256(json.dumps({"id": inv_id, "ts": ts, "client": client, "usd": usd, "wallet": wallet}, sort_keys=True).encode()).hexdigest()
    with _db() as c:
        c.execute("INSERT INTO compute_invoices_v1085 VALUES(?,?,?,?,?,?,?,?,?,?)", (inv_id, ts, client, float(hours), usd, chain.upper(), token.upper(), wallet, "AWAITING_NONCUSTODIAL_TX", sha))
        total_invs = c.execute("SELECT COUNT(*) FROM compute_invoices_v1085").fetchone()[0]
    return {"version": "v1085", "invoice_id": inv_id, "client": client, "gpu_hours": hours, "usd_due": usd, "chain": chain.upper(), "token": token.upper(), "pay_to_wallet": wallet, "total_invoices": total_invs, "receipt_sha256": sha}
def system_pulse():
    ts = round(time.time(), 2)
    up = []
    for p in (8090, 8321, 8350, 8366, 8435):
        try:
            if urllib.request.urlopen(f"http://localhost:{p}/", timeout=1.0).getcode() == 200: up.append(p)
        except Exception: pass
    for p in (8499, 3890):
        try:
            sk = socket.create_connection(("localhost", p), timeout=0.8); sk.close(); up.append(p)
        except Exception: pass
    ram = 0
    try:
        for l in Path("/proc/meminfo").read_text().splitlines():
            if l.startswith("MemAvailable:"): ram = int(l.split()[1]) // 1024; break
    except Exception: pass
    with _db() as c:
        ad_cnt = c.execute("SELECT COUNT(*) FROM ad_directory_objects").fetchone()[0]
        inv_cnt = c.execute("SELECT COUNT(*) FROM compute_invoices_v1085").fetchone()[0]
    sha = hashlib.sha256(json.dumps({"ts": ts, "up": up, "ram": ram, "ad": ad_cnt}, sort_keys=True).encode()).hexdigest()
    return {"version": "v1085", "ts": ts, "ports_online": up, "online_count": f"{len(up)}/7", "free_ram_mb": ram, "ad_objects": ad_cnt, "invoices_issued": inv_cnt, "receipt_sha256": sha}
