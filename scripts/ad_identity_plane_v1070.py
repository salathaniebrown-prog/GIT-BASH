import json, sqlite3, time, hashlib
from pathlib import Path

DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
BASE_DN = "DC=astra,DC=alstra,DC=local"
REALM = "ASTRA.ALSTRA.LOCAL"

def _db():
    c = sqlite3.connect(DB_PATH, timeout=30)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA busy_timeout=30000;")
    c.execute("""CREATE TABLE IF NOT EXISTS ad_directory_objects (
        dn TEXT PRIMARY KEY, cn TEXT, ou TEXT, obj_class TEXT,
        spn TEXT, twin_site TEXT, enabled INT, updated_ts REAL
    )""")
    c.execute("""CREATE TABLE IF NOT EXISTS ad_kerberos_tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, principal TEXT,
        realm TEXT, spn TEXT, tgt_sha256 TEXT, expires_ts REAL
    )""")
    return c

def seed_forest():
    ts = round(time.time(), 2)
    seeds = [
        (f"CN=DC-ALPHA-01,OU=VDC_CONTROLLERS,{BASE_DN}", "DC-ALPHA-01", "VDC_CONTROLLERS", "computer", "ldap/dc-alpha.astra.local", "ALPHA", 1, ts),
        (f"CN=DC-BETA-01,OU=VDC_CONTROLLERS,{BASE_DN}", "DC-BETA-01", "VDC_CONTROLLERS", "computer", "ldap/dc-beta.astra.local", "BETA", 1, ts),
        (f"CN=svc-ai-pilots,OU=AI_PILOTS,{BASE_DN}", "svc-ai-pilots", "AI_PILOTS", "serviceAccount", "ai-pilot/deck-8366", "ALPHA", 1, ts),
        (f"CN=svc-bash-workers,OU=BASH_WORKERS,{BASE_DN}", "svc-bash-workers", "BASH_WORKERS", "serviceAccount", "bash-exec/guard-8435", "ALPHA", 1, ts),
        (f"CN=svc-forensic-vault,OU=SECOPS_GUARD,{BASE_DN}", "svc-forensic-vault", "SECOPS_GUARD", "serviceAccount", "forensic/vault-8090", "BETA", 1, ts),
    ]
    with _db() as c:
        c.executemany("INSERT OR IGNORE INTO ad_directory_objects VALUES(?,?,?,?,?,?,?,?)", seeds)
        total = c.execute("SELECT COUNT(*) FROM ad_directory_objects").fetchone()[0]
        tgts = c.execute("SELECT COUNT(*) FROM ad_kerberos_tickets").fetchone()[0]
    return {"version": "v1070", "realm": REALM, "base_dn": BASE_DN, "objects": total, "tgts_issued": tgts, "ts": ts}

def issue_tgt(user="svc-ai-pilots", spn="krbtgt/ASTRA.ALSTRA.LOCAL"):
    seed_forest()
    ts = round(time.time(), 2)
    exp = round(ts + 28800, 2)
    principal = f"{user}@{REALM}"
    raw = json.dumps({"ts": ts, "principal": principal, "spn": spn, "exp": exp}, sort_keys=True)
    tgt = hashlib.sha256(raw.encode()).hexdigest()
    with _db() as c:
        c.execute("INSERT INTO ad_kerberos_tickets(ts,principal,realm,spn,tgt_sha256,expires_ts) VALUES(?,?,?,?,?,?)",
                  (ts, principal, REALM, spn, tgt, exp))
    return {"action": "KERBEROS_TGT_ISSUED", "principal": principal, "spn": spn, "tgt_sha256": tgt, "expires_in_sec": 28800}

def ldap_search(ou="ALL"):
    seed_forest()
    with _db() as c:
        if ou.upper() == "ALL":
            rows = c.execute("SELECT dn,cn,ou,obj_class,spn,twin_site FROM ad_directory_objects").fetchall()
        else:
            rows = c.execute("SELECT dn,cn,ou,obj_class,spn,twin_site FROM ad_directory_objects WHERE ou=?", (ou.upper(),)).fetchall()
    return {"realm": REALM, "count": len(rows), "entries": [{"dn": r[0], "cn": r[1], "ou": r[2], "class": r[3], "spn": r[4], "site": r[5]} for r in rows]}
