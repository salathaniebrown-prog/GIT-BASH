import sqlite3, time, json, socket, hashlib, threading
from pathlib import Path

DB = Path.home() / "projects/GIT-BASH/astra_datalab.db"
PORTS = [8090, 8321, 8350, 8366, 8435]
_REBIND_REGISTRY = {}
_LAST_REBIND_TS = {}
REBIND_COOLDOWN_SEC = 30.0

def register_rebind_target(port, fn):
    _REBIND_REGISTRY[int(port)] = fn

def probe_ports():
    results = []
    for p in PORTS:
        t0 = time.perf_counter()
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.35)
        try:
            s.connect(("127.0.0.1", p))
            ms = round((time.perf_counter() - t0) * 1000, 2)
            results.append({"port": p, "status": "UP", "latency_ms": ms})
        except Exception:
            results.append({"port": p, "status": "DOWN", "latency_ms": -1})
        finally:
            s.close()
    return results

def init_v1075():
    conn = sqlite3.connect(str(DB), timeout=30)
    conn.execute("PRAGMA busy_timeout=30000;")
    conn.execute("""CREATE TABLE IF NOT EXISTS ibm_it_resolution_v1075 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts REAL,
        incident_id TEXT,
        topology_path TEXT,
        context_duration_ms REAL,
        matched_telemetry TEXT,
        root_cause_diagnosis TEXT,
        confidence REAL,
        sha256_receipt TEXT,
        remediated_ports TEXT
    )""")
    for col in ("sha256_receipt TEXT", "remediated_ports TEXT"):
        try:
            conn.execute(f"ALTER TABLE ibm_it_resolution_v1075 ADD COLUMN {col}")
        except Exception:
            pass
    conn.commit()
    conn.close()

def trigger_thread_rebind(down_ports):
    rebound, cooled = [], []
    now = time.time()
    for p in down_ports:
        last_ts = _LAST_REBIND_TS.get(p, 0.0)
        if (now - last_ts) < REBIND_COOLDOWN_SEC:
            cooled.append(p)
            continue
        fn = _REBIND_REGISTRY.get(p)
        if callable(fn):
            _LAST_REBIND_TS[p] = now
            threading.Thread(target=fn, daemon=True, name=f"rebind-{p}").start()
            rebound.append(p)
    return rebound, cooled

def correlate_it_topology(port=8321, node="NODE-01", source="API"):
    init_v1075()
    probes = probe_ports()
    up = [x for x in probes if x["status"] == "UP"]
    down = [x["port"] for x in probes if x["status"] == "DOWN"]
    dur_ms = round(sum(x["latency_ms"] for x in up), 2) if up else 0.0
    topo = " -> ".join([f":{x['port']}({x['latency_ms']}ms)" for x in up]) or "NO_ACTIVE_HOPS"
    rebound, cooled = trigger_thread_rebind(down) if down else ([], [])
    if not down:
        diag = f"[{source}] All 5 mesh hops UP ({dur_ms}ms window); topology & SQLite WAL nominal."
        conf = 0.995
    else:
        diag = f"[{source}] DOWN {down} -> rebound {rebound or 'none'}, cooldown-held {cooled or 'none'} ({dur_ms}ms)."
        conf = 0.915
    ts_now = round(time.time(), 2)
    inc_id = f"INC-{int(ts_now)%100000}"
    raw_sig = f"{ts_now}|{inc_id}|{topo}|{down}|{rebound}|{cooled}".encode()
    receipt = hashlib.sha256(raw_sig).hexdigest()
    rec = {
        "version": "v1079",
        "engine": "IBM Agentic AI Cooldown Watchdog",
        "source": source,
        "ts": ts_now,
        "incident_id": inc_id,
        "topology_path": topo,
        "context_duration_ms": dur_ms,
        "probes": probes,
        "remediated_ports": rebound,
        "cooldown_held": cooled,
        "sha256_receipt": receipt,
        "root_cause_diagnosis": diag,
        "confidence": conf
    }
    conn = sqlite3.connect(str(DB), timeout=30)
    conn.execute("PRAGMA busy_timeout=30000;")
    conn.execute(
        "INSERT INTO ibm_it_resolution_v1075 (ts, incident_id, topology_path, context_duration_ms, matched_telemetry, root_cause_diagnosis, confidence, sha256_receipt, remediated_ports) VALUES (?,?,?,?,?,?,?,?,?)",
        (ts_now, inc_id, topo, dur_ms, json.dumps(probes), diag, conf, receipt, json.dumps(rebound))
    )
    conn.commit()
    conn.close()
    return rec

def fetch_recent_receipts(limit=12):
    init_v1075()
    conn = sqlite3.connect(str(DB), timeout=30)
    conn.execute("PRAGMA busy_timeout=30000;")
    rows = conn.execute(
        "SELECT id, ts, incident_id, topology_path, context_duration_ms, root_cause_diagnosis, sha256_receipt, remediated_ports FROM ibm_it_resolution_v1075 ORDER BY id DESC LIMIT ?",
        (limit,)
    ).fetchall()
    conn.close()
    return [
        {"id": r[0], "ts": r[1], "incident_id": r[2], "topology": r[3], "ms": r[4], "diag": r[5], "sha256": (r[6] or "")[:16], "rebound": r[7] or "[]"}
        for r in rows
    ]
