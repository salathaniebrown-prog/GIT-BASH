import hashlib, json, os, sqlite3, time, urllib.request

BASE = os.path.expanduser("~/projects/GIT-BASH")
VAULT_DIR = os.path.join(BASE, ".json_vault", "aos_chain")
DB_PATH = os.path.join(BASE, ".json_vault", "astra_chain_v147.db")
os.makedirs(VAULT_DIR, exist_ok=True)

def _init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS telemetry_chain (
            seq INTEGER PRIMARY KEY AUTOINCREMENT,
            ts INTEGER NOT NULL,
            prev_hash TEXT NOT NULL,
            entry_hash TEXT NOT NULL,
            sigma REAL,
            gbps REAL,
            rpc_ok INTEGER,
            payload_json TEXT NOT NULL
        )
    """)
    conn.commit()
    return conn

def record_snapshot():
    conn = _init_db()
    row = conn.execute("SELECT entry_hash FROM telemetry_chain ORDER BY seq DESC LIMIT 1").fetchone()
    prev_hash = row[0] if row else "0" * 64

    aos = json.loads(urllib.request.urlopen("http://localhost:8321/api/aos_backhaul", timeout=3).read().decode())
    rpc_body = json.dumps(dict(jsonrpc="2.0", id=int(time.time()), method="ros2.introspect", params={})).encode()
    req = urllib.request.Request("http://localhost:8321/api/jsonrpc", data=rpc_body, headers={"Content-Type": "application/json"})
    rpc = json.loads(urllib.request.urlopen(req, timeout=3).read().decode())

    ts = int(time.time())
    ae = aos.get("autoencoder", {})
    sigma = float(ae.get("anomaly_sigma", 0.0))
    gbps = float(aos.get("backhaul_gbps", 0.0))
    rpc_ok = 1 if rpc.get("result", {}).get("exit_code", 1) == 0 else 0

    canonical = json.dumps(dict(ts=ts, prev_hash=prev_hash, aos=aos, rpc=rpc), sort_keys=True)
    entry_hash = hashlib.sha256(canonical.encode()).hexdigest()

    conn.execute(
        "INSERT INTO telemetry_chain (ts, prev_hash, entry_hash, sigma, gbps, rpc_ok, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (ts, prev_hash, entry_hash, sigma, gbps, rpc_ok, canonical)
    )
    conn.commit()
    total = conn.execute("SELECT COUNT(*) FROM telemetry_chain").fetchone()[0]
    conn.close()

    snap_file = os.path.join(VAULT_DIR, f"chain_{ts}_{entry_hash[:10]}.json")
    with open(snap_file, "w") as f:
        f.write(canonical)

    files = sorted(os.listdir(VAULT_DIR))
    for old in files[:-40]:
        try:
            os.remove(os.path.join(VAULT_DIR, old))
        except Exception:
            pass

    return dict(seq=total, ts=ts, prev_hash=prev_hash[:12], entry_hash=entry_hash[:12], sigma=sigma, gbps=gbps, rpc_ok=rpc_ok)

def verify_chain():
    conn = _init_db()
    rows = conn.execute("SELECT seq, prev_hash, entry_hash, payload_json FROM telemetry_chain ORDER BY seq ASC").fetchall()
    conn.close()
    expected_prev = "0" * 64
    for seq, prev_h, ent_h, payload in rows:
        calc = hashlib.sha256(payload.encode()).hexdigest()
        if prev_h != expected_prev or calc != ent_h:
            return dict(valid=False, broken_at_seq=seq, total_blocks=len(rows))
        expected_prev = ent_h
    return dict(valid=True, total_blocks=len(rows), head_hash=expected_prev[:16])

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "verify":
        print(json.dumps(verify_chain()))
    else:
        print(json.dumps(record_snapshot()))
