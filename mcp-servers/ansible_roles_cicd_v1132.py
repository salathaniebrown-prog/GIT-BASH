#!/usr/bin/env python3
import hashlib, json, sqlite3, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
ANS = BASE / "ansible_fabric"
DB = BASE / "astra_datalab.db"

def audit_ansible_fabric() -> dict:
    ts = int(time.time())
    yml_files = sorted(ANS.rglob("*.yml"))
    roles = sorted([d.name for d in (ANS / "roles").iterdir() if d.is_dir()]) if (ANS / "roles").exists() else []
    manifest = {
        "ts": ts,
        "version": "v1132",
        "roles": roles,
        "yaml_count": len(yml_files),
        "topologies": ["2-Tier-HQ", "3-Tier-Data-Center"],
        "pipelines": ["AWS-EC2-Boto3", "GitHub-Actions-Rolling", "Azure-DevOps", "AAP-SCM-Pull", "Molecule-Jenkins"],
    }
    digest = hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()

    with sqlite3.connect(str(DB), timeout=15.0) as conn:
        conn.execute("PRAGMA busy_timeout=15000;")
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS ansible_fabric_audit (
            id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, role_count INTEGER, yaml_count INTEGER, sha256 TEXT
        )""")
        conn.execute("INSERT INTO ansible_fabric_audit (ts, role_count, yaml_count, sha256) VALUES (?, ?, ?, ?)",
                     (ts, len(roles), len(yml_files), digest))

    return {"status": "CONVERGED", "roles": len(roles), "yamls": len(yml_files), "sha256": digest[:16]}

if __name__ == "__main__":
    print(json.dumps(audit_ansible_fabric()))
