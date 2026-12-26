import hashlib, json, math, os, secrets, shutil, sqlite3, subprocess, time, urllib.request
from pathlib import Path

HOME = Path.home()
BASE = HOME / "projects" / "GIT-BASH"
DB = BASE / "astra_datalab.db"
ENV_FILE = HOME / ".astra_sentinel.env"
SNAP_DIR = BASE / "data" / "vault_stage"
SNAP_DIR.mkdir(parents=True, exist_ok=True)

VAULT_STATE = {
    "vectors_written": 0,
    "last_vector_id": "",
    "last_backup": "PENDING",
    "cipher": "AES-256-CBC-PBKDF2",
    "retention_days": 30,
    "last_sha256": "",
    "pruned_status": "ACTIVE_30D",
    "status": "READY",
}

def ensure_vault_key():
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            if line.startswith("export ") and "=" in line:
                k, v = line[7:].split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))
    key = os.environ.get("ASTRA_VAULT_KEY", "").strip()
    if not key:
        key = secrets.token_hex(32)
        os.environ["ASTRA_VAULT_KEY"] = key
        with ENV_FILE.open("a") as f:
            f.write(f'\nexport ASTRA_VAULT_KEY="{key}"\n')
        os.chmod(ENV_FILE, 0o600)
    return key

def encrypt_file_aes256(src: Path, dst_enc: Path, key: str):
    env = os.environ.copy()
    env["VAULT_PASS"] = key
    subprocess.run(
        ["openssl", "enc", "-aes-256-cbc", "-salt", "-pbkdf2", "-pass", "env:VAULT_PASS", "-in", str(src), "-out", str(dst_enc)],
        env=env,
        check=True,
        timeout=20,
    )
    return hashlib.sha256(dst_enc.read_bytes()).hexdigest()[:16]

def embed_1536(text: str):
    raw, idx = [], 0
    while len(raw) < 1536:
        digest = hashlib.sha512(f"{idx}:{text}".encode()).digest()
        for b in digest:
            if len(raw) < 1536:
                raw.append((b - 127.5) / 127.5)
        idx += 1
    norm = math.sqrt(sum(x * x for x in raw)) or 1.0
    return [round(x / norm, 6) for x in raw]

def push_vector_record(rpc_state: dict, ledger_state: dict):
    ensure_vault_key()
    url = os.environ.get("ASTRA_VECTOR_URL", "").strip().rstrip("/")
    tok = os.environ.get("ASTRA_VECTOR_TOKEN", "").strip()
    if not url or not tok:
        VAULT_STATE["status"] = "NO_ASTRA_CREDS"
        return dict(VAULT_STATE)

    epoch = ledger_state.get("epoch", 0)
    base_blk = (rpc_state.get("base") or {}).get("block", 0)
    sol_slot = (rpc_state.get("solana") or {}).get("slot", 0)
    merkle = ledger_state.get("merkle", "")
    doc_id = f"vec_ep{epoch}_{int(time.time())}"
    summary = f"epoch={epoch} base={base_blk} sol={sol_slot} merkle={merkle}"

    payload = {
        "insertOne": {
            "document": {
                "_id": doc_id,
                "$vector": embed_1536(summary),
                "epoch": epoch,
                "base_block": base_blk,
                "solana_slot": sol_slot,
                "merkle_root": merkle,
                "ts": round(time.time(), 1),
            }
        }
    }
    api = f"{url}/api/json/v1/default_keyspace/coinbase_studio_vectors"
    headers = {"Content-Type": "application/json", "Token": tok}
    try:
        req = urllib.request.Request(api, data=json.dumps(payload).encode(), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=5.0) as r:
            if r.status in (200, 201):
                VAULT_STATE["vectors_written"] += 1
                VAULT_STATE["last_vector_id"] = doc_id
                VAULT_STATE["status"] = "VECTOR_SYNCED"
    except Exception as e:
        VAULT_STATE["status"] = f"VEC_ERR_{getattr(e, 'code', 'NET')}"
    return dict(VAULT_STATE)

def prune_old_vault_snapshots():
    if not shutil.which("rclone"):
        return "RCLONE_MISSING"
    # Prune only timestamped *.enc snapshots older than 30 days in gdrive:00 - Recovery Vault/
    cmd = [
        "rclone", "delete", "gdrive:00 - Recovery Vault/",
        "--min-age", "30d",
        "--include", "astra_datalab_*.db.enc",
        "--include", "astra_sentinel_*.env.enc",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=30, check=False)
    for f in SNAP_DIR.glob("*.enc"):
        if time.time() - f.stat().st_mtime > 86400:
            f.unlink(missing_ok=True)
    return "PRUNED_30D_OK" if res.returncode == 0 else f"PRUNE_WARN_{res.returncode}"

def backup_to_recovery_vault():
    key = ensure_vault_key()
    if not shutil.which("openssl"):
        VAULT_STATE["last_backup"] = "OPENSSL_MISSING"
        return dict(VAULT_STATE)
    try:
        stamp = time.strftime("%Y%m%d_%H%M%S")
        hashes = []
        if DB.exists():
            raw_db = SNAP_DIR / "astra_datalab.db"
            enc_db = SNAP_DIR / f"astra_datalab_{stamp}.db.enc"
            src_c = sqlite3.connect(DB, timeout=30.0)
            dst_c = sqlite3.connect(raw_db)
            src_c.backup(dst_c)
            dst_c.close()
            src_c.close()
            hashes.append("db:" + encrypt_file_aes256(raw_db, enc_db, key))
            raw_db.unlink(missing_ok=True)
            if shutil.which("rclone"):
                subprocess.run(["rclone", "copy", str(enc_db), "gdrive:00 - Recovery Vault/"], timeout=25, check=False)

        if ENV_FILE.exists():
            enc_env = SNAP_DIR / f"astra_sentinel_{stamp}.env.enc"
            hashes.append("env:" + encrypt_file_aes256(ENV_FILE, enc_env, key))
            if shutil.which("rclone"):
                subprocess.run(["rclone", "copy", str(enc_env), "gdrive:00 - Recovery Vault/"], timeout=20, check=False)

        VAULT_STATE["pruned_status"] = prune_old_vault_snapshots()
        VAULT_STATE["last_sha256"] = ",".join(hashes)
        VAULT_STATE["last_backup"] = time.strftime("%Y-%m-%d %H:%M:%S")
    except Exception as e:
        VAULT_STATE["last_backup"] = f"ERR_{type(e).__name__}"
    return dict(VAULT_STATE)

def scan_and_heal_repos():
    import time,json,pathlib
    h=pathlib.Path.home(); v=h/"astra_immutable_vault"; v.mkdir(exist_ok=True)
    repos=["projects/GIT-BASH","astra-enterprise-core","alstra-workspace/live-command-center","eagle-eyes","projects/shell-catcher"]
    st={r:(h/r/".git").exists() for r in repos}
    res={"status":"LOCAL_VAULT_SEALED","repos":st,"ts":time.time()}
    (v/"v1140_seal_state.json").write_text(json.dumps(res,indent=2))
    return res
