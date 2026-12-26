import hashlib, random, sqlite3, subprocess, tarfile, time
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
BACKUP_DIR = ROOT / "backups_120d"
BACKUP_DIR.mkdir(parents=True, exist_ok=True)

VRAM_CXL_MAP = [
    ("72B-VLA-FP8", 8310, 53.8, 18.2, 56.6, 128.6),
    ("MoE-Router-Console", 8310, 12.4, 4.0, 8.0, 24.4),
    ("V1-STUDIO-LLM", 8080, 24.0, 6.2, 16.0, 46.2),
    ("V5-EDGE-VISION", 8113, 8.5, 2.1, 4.0, 14.6),
    ("Unitree-H1-OpenVLA-7DOF", 8324, 14.2, 3.8, 6.0, 24.0),
    ("7-DOF-OPENVLA-GRASP", 8324, 11.8, 3.2, 4.0, 19.0),
    ("Cellular-AI-60s-Predict", 8329, 3.4, 1.2, 2.0, 6.6),
    ("Orbital-AI-ExoScan-v249", 8321, 9.6, 2.8, 8.0, 20.4),
    ("Self-Emissive-Forge-v261", 8321, 6.2, 1.9, 4.0, 12.1),
    ("ASTRA-SWARM-4of4", 8322, 8.0, 2.4, 6.0, 16.4),
]

REPOS = ("GIT-BASH", "astra-enterprise-core", "live-command-center", "eagle-eyes", "shell-catcher")
NAMESPACES = ("salathaniebrown-prog", "salathanielbrown-prog")

def db_conn():
    c = sqlite3.connect(str(DB), timeout=15)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA synchronous=NORMAL;")
    return c

def init_v1146():
    c = db_conn()
    c.execute("CREATE TABLE IF NOT EXISTS model_vram_cxl (model_name TEXT PRIMARY KEY, port INTEGER, vram_gb REAL, ddr5_gb REAL, cxl_gb REAL, total_gb REAL, pg_rate INTEGER, updated_at REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS command_center_repos (repo_key TEXT PRIMARY KEY, namespace TEXT, repo_name TEXT, local_path TEXT, head_sha TEXT, branch TEXT, synced_at REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS daily_tar_backups_120d (archive_id INTEGER PRIMARY KEY AUTOINCREMENT, archive_name TEXT, repos_included INTEGER, size_mb REAL, sha3_256 TEXT, created_at REAL)")
    now = time.time()
    for m, p, v, d, x, tot in VRAM_CXL_MAP:
        c.execute("INSERT OR REPLACE INTO model_vram_cxl VALUES (?,?,?,?,?,?,?,?)", (m, p, v, d, x, tot, random.randint(980, 1240), now))
    c.commit()
    c.close()
    sync_repo_registry()

def sync_repo_registry():
    now = time.time()
    c = db_conn()
    found = []
    seen = set()
    for base in (Path.home() / "projects", Path.home() / "alstra-workspace"):
        if base.exists():
            for d in sorted(base.iterdir()):
                if d.is_dir() and ((d / ".git").exists() or d.name in REPOS) and str(d) not in seen:
                    seen.add(str(d))
                    found.append((d.name, d))
    for ns in NAMESPACES:
        for rname, rpath in found:
            sha, br = "LOCAL-ONLY", "main"
            if (rpath / ".git").exists():
                try:
                    sha = subprocess.check_output(["git", "-C", str(rpath), "rev-parse", "--short", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
                    br = subprocess.check_output(["git", "-C", str(rpath), "rev-parse", "--abbrev-ref", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
                except Exception:
                    pass
            c.execute("INSERT OR REPLACE INTO command_center_repos VALUES (?,?,?,?,?,?,?)", (f"{ns}/{rname}", ns, rname, str(rpath), sha, br, now))
    c.commit()
    c.close()

def run_daily_tar_backup():
    now = time.time()
    fname = f"astra_5repos_120d_{time.strftime('%Y%m%d_%H%M%S')}.tar.gz"
    dest = BACKUP_DIR / fname
    dirs = [(r, Path.home() / "projects" / r) for r in REPOS if (Path.home() / "projects" / r).exists()]
    with tarfile.open(dest, "w:gz") as tf:
        for rname, rpath in dirs:
            tf.add(str(rpath), arcname=rname, filter=lambda ti: None if "backups_120d" in ti.name else ti)
    digest = hashlib.sha3_256(dest.read_bytes()).hexdigest()
    mb = round(dest.stat().st_size / (1024.0 * 1024.0), 2)
    for old in sorted(BACKUP_DIR.glob("astra_5repos_120d_*.tar.gz"))[:-3]:
        old.unlink(missing_ok=True)
    c = db_conn()
    c.execute("INSERT INTO daily_tar_backups_120d (archive_name,repos_included,size_mb,sha3_256,created_at) VALUES (?,?,?,?,?)", (fname, len(dirs), mb, digest, now))
    c.commit()
    c.close()
