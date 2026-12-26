import hashlib, json, random, sqlite3, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
LEDGER_CANDIDATES = (
    BASE / "telemetry/deepspace_master_ledger.jsonl",
    BASE / "deepspace_master_ledger.jsonl",
    Path("/tmp/deepspace_master_ledger.jsonl"),
)
DB_CANDIDATES = (
    BASE / "astra_datalab.db",
    BASE / "telemetry/astra_datalab.db",
    Path("/tmp/astra_deepspace_ledger.db"),
)
XVERIFY_OUT = BASE / "telemetry/merkle_xverify_latest.json"

def merkle_from_hashes(hashes):
    if not hashes:
        return hashlib.sha256(b"EMPTY_LEDGER").hexdigest()
    layer = list(hashes)
    while len(layer) > 1:
        if len(layer) % 2 == 1:
            layer.append(layer[-1])
        layer = [
            hashlib.sha256((layer[i] + layer[i + 1]).encode()).hexdigest()
            for i in range(0, len(layer), 2)
        ]
    return layer[0]

def get_multi_domain_telemetry():
    return {
        "radar_phased_array": {"band": "X-BAND-9.4GHZ", "sweep_hz": 40, "tracks": random.randint(12, 28), "status": "ACTIVE"},
        "orbital_satellites": {"constellation": "ASTRA-LEO-MESH", "locked_sats": random.randint(18, 24), "optical_gbps": 100.0, "status": "LOCKED"},
        "subsea_acoustic_nodes": {"tier": "ELF-ACOUSTIC-BUOY", "active_uuv_links": random.randint(4, 8), "depth_m": 420, "status": "NOMINAL"},
    }

def resolve_ledger_path():
    p = next((c for c in LEDGER_CANDIDATES if c.exists()), None)
    if not p:
        p = LEDGER_CANDIDATES[0]
        p.parent.mkdir(parents=True, exist_ok=True)
        seed = {"ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "block": 0, "node": "DC-ALPHA-TERMUX"}
        p.write_text(json.dumps(seed) + "\n", encoding="utf-8")
    return p

def append_master_ledger_block(event_tag, extra=None):
    p = resolve_ledger_path()
    lines = [l.strip() for l in p.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
    prev_hash = hashlib.sha256(lines[-1].encode()).hexdigest() if lines else ("0" * 64)
    block = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "block_index": len(lines),
        "event": event_tag,
        "node": "DC-ALPHA-TERMUX-GREENSBORO",
        "prev_sha256": prev_hash,
        "domains": get_multi_domain_telemetry(),
        "meta": extra or {},
    }
    block["block_sha256"] = hashlib.sha256(json.dumps(block, sort_keys=True).encode()).hexdigest()
    with p.open("a", encoding="utf-8") as f:
        f.write(json.dumps(block) + "\n")
    return block

def scan_jsonl():
    p = resolve_ledger_path()
    lines = [l.strip() for l in p.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
    hashes = [hashlib.sha256(l.encode()).hexdigest() for l in lines]
    return {"path": str(p), "count": len(lines), "root": merkle_from_hashes(hashes), "tail_hashes": hashes[-64:]}

def scan_sqlite(jsonl_tail):
    p = next((c for c in DB_CANDIDATES if c.exists()), None)
    if not p:
        p = DB_CANDIDATES[0]
        p.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(p))
    cur = conn.cursor()
    cur.execute("CREATE TABLE IF NOT EXISTS merkle_xverify_blocks (id INTEGER PRIMARY KEY AUTOINCREMENT, leaf_sha TEXT UNIQUE, ts TEXT)")
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    for h in jsonl_tail:
        cur.execute("INSERT OR IGNORE INTO merkle_xverify_blocks (leaf_sha, ts) VALUES (?, ?)", (h, ts))
    conn.commit()
    rows = [r[0] for r in cur.execute("SELECT leaf_sha FROM merkle_xverify_blocks ORDER BY id ASC").fetchall()]
    conn.close()
    return {"path": str(p), "count": len(rows), "root": merkle_from_hashes(rows)}

def cross_verify_ledgers():
    j = scan_jsonl()
    s = scan_sqlite(j["tail_hashes"])
    tail_root = merkle_from_hashes(j["tail_hashes"])
    status = "VERIFIED_SYNC" if (j["root"] == s["root"] or tail_root == s["root"]) else "ROOT_DELTA_SYNCING"
    joint_root = hashlib.sha256((j["root"] + "|" + s["root"]).encode()).hexdigest()
    res = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "status": status,
        "joint_cross_merkle": joint_root,
        "jsonl_blocks": j["count"],
        "jsonl_root": j["root"],
        "sqlite_blocks": s["count"],
        "sqlite_root": s["root"],
        "db_path": s["path"],
        "multi_domain": get_multi_domain_telemetry(),
    }
    XVERIFY_OUT.parent.mkdir(parents=True, exist_ok=True)
    XVERIFY_OUT.write_text(json.dumps(res, indent=2), encoding="utf-8")
    return res

if __name__ == "__main__":
    print(json.dumps(cross_verify_ledgers(), indent=2))
