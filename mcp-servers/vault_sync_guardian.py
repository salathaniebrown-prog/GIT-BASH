import os, sys, time, json, hmac, hashlib, sqlite3, shutil
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
MIRRORS = list((
    Path.home() / "astra-enterprise-core",
    Path.home() / "live-command-center",
    Path.home() / "alstra-workspace-live-command-center",
    Path.home() / "eagle-eyes",
))
KEY_FILE = BASE / ".vault_hmac_key"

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
        layer = list(
            hashlib.sha256((layer[i] + layer[i + 1]).encode()).hexdigest()
            for i in range(0, len(layer), 2)
        )
    return layer[0]

def run_vault_sync():
    dbs = sorted(BASE.glob("*.db"))
    key = get_hmac_key()
    ts = int(time.time())
    entries = list()
    for db in dbs:
        digest = hash_file(db)
        entries.append(dict(name=db.name, sha256=digest, bytes=db.stat().st_size))

    root = merkle_root(list(e.get("sha256") for e in entries))
    sig = hmac.new(key, f"{ts}:{root}".encode(), hashlib.sha256).hexdigest()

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
        conn.execute(
            "INSERT INTO vault_sync_ledger (ts, merkle_root, hmac_sig, db_count, status) "
            "VALUES (?, ?, ?, ?, ?)",
            (ts, root, sig, len(entries), "PROTECTED_VERIFIED"),
        )
        conn.commit()
        conn.close()

    synced_repos = list()
    manifest = dict(
        ts=ts,
        node="GREENSBORO-EARTH-CLONE-01",
        protection="ACTIVE_WAL_HMAC_MERKLE",
        merkle_root=root,
        hmac_sig=sig,
        databases=entries,
    )
    manifest_path = BASE / "vault_sync_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    for repo in MIRRORS:
        if (repo / ".git").is_dir():
            dst_dir = repo / "mcp-servers"
            dst_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(Path(__file__), dst_dir / "vault_sync_guardian.py")
            shutil.copy2(manifest_path, repo / "vault_sync_manifest.json")
            synced_repos.append(repo.name)

    manifest["synced_mirrors"] = synced_repos
    return manifest

if __name__ == "__main__":
    print(json.dumps(run_vault_sync(), indent=2))
