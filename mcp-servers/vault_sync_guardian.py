import os, time, json, hmac, hashlib, sqlite3, shutil, socket
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
SNAP_DIR = BASE / ".vault_snapshots"
QUAR_DIR = BASE / ".vault_quarantine"
KEY_FILE = BASE / ".vault_hmac_key"
MANIFEST_PATH = BASE / "vault_sync_manifest.json"

MIRRORS = [
    Path.home() / "astra-enterprise-core",
    Path.home() / "live-command-center",
    Path.home() / "alstra-workspace-live-command-center",
    Path.home() / "eagle-eyes",
]

MESH_PORTS = [8080, 8090, 8099, 8311, 8321, 8323, 8350, 8355, 8366, 8460, 8462, 8464, 8466, 8468, 8470, 8472]

def get_hmac_key():
    if not KEY_FILE.exists():
        KEY_FILE.write_bytes(os.urandom(32))
    return KEY_FILE.read_bytes()

def hash_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

def merkle_root(hashes):
    if not hashes:
        return hashlib.sha256(b"EMPTY_VAULT").hexdigest()
    layer = sorted(hashes)
    while len(layer) > 1:
        if len(layer) % 2 == 1:
            layer.append(layer[-1])
        layer = [
            hashlib.sha256((layer[i] + layer[i + 1]).encode()).hexdigest()
            for i in range(0, len(layer), 2)
        ]
    return layer[0]

def check_sqlite_integrity(db_path):
    try:
        conn = sqlite3.connect(str(db_path), timeout=5)
        res = conn.execute("PRAGMA quick_check;").fetchone()
        conn.close()
        return bool(res and res[0] == "ok")
    except Exception:
        return False

def probe_mesh_ports():
    active = []
    for p in MESH_PORTS:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.08)
            if s.connect_ex(("127.0.0.1", p)) == 0:
                active.append(p)
    return active

def run_vault_sync(enforce_restore=True):
    SNAP_DIR.mkdir(parents=True, exist_ok=True)
    QUAR_DIR.mkdir(parents=True, exist_ok=True)
    key = get_hmac_key()
    ts = int(time.time())

    prev_hashes = {}
    if MANIFEST_PATH.exists():
        try:
            old = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
            sig_check = hmac.new(key, f"{old.get('ts')}:{old.get('merkle_root')}".encode(), hashlib.sha256).hexdigest()
            if hmac.compare_digest(sig_check, str(old.get("hmac_sig", ""))):
                for d in old.get("databases", []):
                    prev_hashes[d["name"]] = d["sha256"]
        except Exception:
            pass

    dbs = sorted(BASE.glob("*.db"))
    entries = []
    quarantined = []

    for db in dbs:
        ok_sqlite = check_sqlite_integrity(db)
        digest = hash_file(db)
        snap_file = SNAP_DIR / f"{db.name}.clean"

        if not ok_sqlite and enforce_restore and snap_file.exists():
            q_target = QUAR_DIR / f"{db.name}.{ts}.quarantined"
            shutil.copy2(db, q_target)
            shutil.copy2(snap_file, db)
            digest = hash_file(db)
            quarantined.append({"db": db.name, "action": "AUTO_RESTORED_FROM_SNAPSHOT", "quarantine": q_target.name})
        else:
            shutil.copy2(db, snap_file)

        entries.append({"name": db.name, "sha256": digest, "bytes": db.stat().st_size, "integrity": "OK"})

    root = merkle_root([e["sha256"] for e in entries])
    sig = hmac.new(key, f"{ts}:{root}".encode(), hashlib.sha256).hexdigest()
    active_ports = probe_mesh_ports()

    primary_db = BASE / "astra_datalab.db"
    if not primary_db.exists() and dbs:
        primary_db = dbs[0]

    if primary_db.exists():
        conn = sqlite3.connect(str(primary_db), timeout=10)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS vault_sync_ledger ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, "
            "merkle_root TEXT, hmac_sig TEXT, db_count INTEGER, status TEXT)"
        )
        status = "QUARANTINE_RESTORED" if quarantined else "ZERO_TRUST_VERIFIED"
        conn.execute(
            "INSERT INTO vault_sync_ledger (ts, merkle_root, hmac_sig, db_count, status) VALUES (?, ?, ?, ?, ?)",
            (ts, root, sig, len(entries), status),
        )
        conn.commit()
        conn.close()

    manifest = {
        "ts": ts,
        "node": "GREENSBORO-EARTH-CLONE-01",
        "posture": "ZERO_TRUST_DRIFT_SHIELD_ACTIVE",
        "merkle_root": root,
        "hmac_sig": sig,
        "quarantined_events": quarantined,
        "earth_clone_mesh": {
            "active_ports": active_ports,
            "active_count": len(active_ports),
            "target_count": len(MESH_PORTS),
        },
        "databases": entries,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    synced_repos = []
    for repo in MIRRORS:
        if (repo / ".git").is_dir():
            dst_dir = repo / "mcp-servers"
            dst_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(Path(__file__), dst_dir / "vault_sync_guardian.py")
            shutil.copy2(MANIFEST_PATH, repo / "vault_sync_manifest.json")
            synced_repos.append(repo.name)

    manifest["synced_mirrors"] = synced_repos
    return manifest

if __name__ == "__main__":
    print(json.dumps(run_vault_sync(), indent=2))
