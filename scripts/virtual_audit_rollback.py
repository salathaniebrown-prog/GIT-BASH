import os, json, time, sqlite3, hashlib
from datetime import datetime, timezone

BASE = os.path.expanduser("~/projects/GIT-BASH")
DB = os.path.join(BASE, "astra_datalab.db")
LEDGER = os.path.join(BASE, "snapshots", "virtual_audit_events.ndjson")
LOCK_DIR = os.path.join(BASE, "snapshots", "locks")
os.makedirs(LOCK_DIR, exist_ok=True)

def _last_event():
    if not os.path.exists(LEDGER):
        return 0, "0" * 64
    last_line = ""
    with open(LEDGER, "r") as f:
        for line in f:
            if line.strip(): last_line = line.strip()
    if not last_line:
        return 0, "0" * 64
    obj = json.loads(last_line)
    return int(obj.get("seq", 0)), obj.get("sha256", "0" * 64)

def record_audit_event(action, payload_dict, event_key=None):
    seq, prev_sha = _last_event()
    next_seq = seq + 1
    key = event_key or f"seq_{next_seq}_{int(time.time()*1000)}"
    lock_path = os.path.join(LOCK_DIR, f"{key}.lock")
    try:
        fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, str(os.getpid()).encode())
        os.close(fd)
    except FileExistsError:
        return {"status": "SKIPPED_DUPLICATE", "key": key}

    ev = {
        "seq": next_seq,
        "key": key,
        "ts": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
        "action": action,
        "payload": payload_dict,
        "prev_sha256": prev_sha
    }
    raw = json.dumps(ev, sort_keys=True)
    ev["sha256"] = hashlib.sha256(raw.encode()).hexdigest()
    with open(LEDGER, "a") as f:
        f.write(json.dumps(ev) + "\n")
    return ev

def rollback_and_autoreplay():
    from dc_snapshot_recover import restore_latest_snapshot
    snap_res = restore_latest_snapshot()
    if not os.path.exists(LEDGER) or not os.path.exists(DB):
        return {"rollback": snap_res, "replayed": 0, "skipped_overlap": 0}

    conn = sqlite3.connect(DB, timeout=30.0)
    conn.execute("PRAGMA busy_timeout=30000;")
    cols = [r[1] for r in conn.execute("PRAGMA table_info(wf_execution_receipts)").fetchall()]
    non_pk = [c for c in cols if c.lower() != "id"]
    sha_col = next((c for c in non_pk if "sha" in c.lower() or "hash" in c.lower()), None)
    existing = set()
    if sha_col:
        existing = {r[0] for r in conn.execute(f"SELECT {sha_col} FROM wf_execution_receipts").fetchall()}

    replayed, skipped = 0, 0
    with open(LEDGER, "r") as f:
        for line in f:
            if not line.strip(): continue
            ev = json.loads(line)
            h = ev.get("sha256", "")
            if h in existing:
                skipped += 1
                continue
            if non_pk:
                vals = []
                for c in non_pk:
                    cl = c.lower()
                    if "ts" in cl or "time" in cl: vals.append(ev["ts"])
                    elif "work" in cl or "name" in cl or "wf" in cl: vals.append(f"autoreplay_{ev['action']}")
                    elif "sha" in cl or "hash" in cl or "receipt" in cl: vals.append(h)
                    else: vals.append(json.dumps(ev["payload"]))
                conn.execute(f"INSERT INTO wf_execution_receipts ({','.join(non_pk)}) VALUES ({','.join(['?']*len(non_pk))})", vals)
                existing.add(h)
                replayed += 1
    conn.commit()
    conn.close()
    record_audit_event("ROLLBACK_AUTOREPLAY", {"replayed": replayed, "skipped": skipped})
    return {"rollback": snap_res, "replayed_clean": replayed, "skipped_overlap": skipped}

if __name__ == "__main__":
    ev = record_audit_event("AUDIT_PULSE", {"node": "DC-ALPHA+BETA", "mode": "NO_OVERLAP"})
    print("VIRTUAL AUDIT OK | SEQ:", ev.get("seq"), "| SHA:", str(ev.get("sha256"))[:16])
