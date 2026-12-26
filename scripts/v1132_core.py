import hashlib, random, socket, sqlite3, time
from pathlib import Path

DB = Path.home() / "projects" / "GIT-BASH" / "astra_datalab.db"

def db_conn():
    c = sqlite3.connect(str(DB), timeout=15)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA synchronous=NORMAL;")
    return c

def init_v1132():
    c = db_conn()
    c.execute("CREATE TABLE IF NOT EXISTS edge_cloud_nodes (node_id TEXT PRIMARY KEY, tier TEXT, region TEXT, gpus TEXT, latency_ms REAL, load_pct REAL, hourly_yield_usd REAL, status TEXT, updated_at REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS crypto_settlement_ledger (batch_id INTEGER PRIMARY KEY AUTOINCREMENT, chain TEXT, tx_count INTEGER, volume_usd REAL, merkle_root TEXT, edge_node TEXT, created_at REAL)")
    now = time.time()
    nodes = [
        ("DC-ALPHA-EDGE-01", "SOVEREIGN-EDGE", "Greensboro-West", "512x H100", 1.8, 74.2, 412.50, "ONLINE", now),
        ("DC-BETA-EDGE-02", "SOVEREIGN-EDGE", "Piedmont-East", "512x H100", 2.4, 68.9, 398.10, "ONLINE", now),
        ("CLOUD-BURST-AWS", "HYBRID-CLOUD", "us-east-1 (VA)", "64x H200", 11.4, 42.0, 185.75, "STANDBY-SYNC", now),
        ("CLOUD-BURST-GCP", "HYBRID-CLOUD", "us-east4 (Ashburn)", "32x B200", 12.1, 37.5, 164.20, "ACTIVE-BURST", now),
    ]
    c.executemany("INSERT OR REPLACE INTO edge_cloud_nodes VALUES (?,?,?,?,?,?,?,?,?)", nodes)
    if c.execute("SELECT COUNT(*) FROM crypto_settlement_ledger").fetchone()[0] == 0:
        m = hashlib.sha3_256(f"ASTRA-{now}".encode()).hexdigest()
        c.execute("INSERT INTO crypto_settlement_ledger (chain,tx_count,volume_usd,merkle_root,edge_node,created_at) VALUES (?,?,?,?,?,?)", ("BASE-USDC / BTC-L2", 14820, 94250.00, m, "DC-ALPHA-EDGE-01", now))
    c.commit()
    c.close()

def seal_batch():
    now = time.time()
    tx = int(1250 + (now % 850))
    vol = round(15200.0 + (now % 3900), 2)
    m = hashlib.sha3_256(f"BATCH-{now}-{tx}".encode()).hexdigest()
    c = db_conn()
    c.execute("INSERT INTO crypto_settlement_ledger (chain,tx_count,volume_usd,merkle_root,edge_node,created_at) VALUES (?,?,?,?,?,?)", ("BASE-USDC / ETH-L2", tx, vol, m, "DC-ALPHA-EDGE-01", now))
    c.commit()
    c.close()

def burst_failover():
    now = time.time()
    c = db_conn()
    c.execute("UPDATE edge_cloud_nodes SET load_pct=?, status='BURSTING', updated_at=? WHERE node_id='DC-ALPHA-EDGE-01'", (round(random.uniform(82.0, 91.0), 1), now))
    c.execute("UPDATE edge_cloud_nodes SET load_pct=?, status='ABSORBING', updated_at=? WHERE node_id='CLOUD-BURST-GCP'", (round(random.uniform(65.0, 79.0), 1), now))
    c.commit()
    c.close()

def get_state():
    c = db_conn()
    c.row_factory = sqlite3.Row
    nodes = [dict(r) for r in c.execute("SELECT * FROM edge_cloud_nodes ORDER BY tier DESC, node_id ASC").fetchall()]
    batches = [dict(r) for r in c.execute("SELECT * FROM crypto_settlement_ledger ORDER BY batch_id DESC LIMIT 6").fetchall()]
    c.close()
    ports = {}
    for p in (8321, 8325, 8366):
        with socket.socket() as s:
            s.settimeout(0.2)
            ports[p] = "UP" if s.connect_ex(("localhost", p)) == 0 else "DOWN"
    return {"ports": ports, "nodes": nodes, "batches": batches}
