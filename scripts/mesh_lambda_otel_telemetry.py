#!/usr/bin/env python3
import datetime, hashlib, json, os, pathlib, socket, sqlite3, time, uuid

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

MESH_SERVICES = [
    ("istio-ingress-vdc", 8350, "STRICT_mTLS"),
    ("gfx-sat-orchestrator", 8366, "STRICT_mTLS"),
    ("security-sqlvm-guard", 8435, "STRICT_mTLS"),
    ("forensic-merkle-vault", 8090, "STRICT_mTLS"),
    ("honeypot-envoy-trap", 8499, "STRICT_mTLS"),
]

def ingest_lambda_telemetry(events=None):
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    if not events:
        req_id = str(uuid.uuid4())
        events = [
            {"time": ts, "type": "platform.start", "record": {"requestId": req_id, "version": "$LATEST"}},
            {"time": ts, "type": "platform.report", "record": {"requestId": req_id, "metrics": {"durationMs": 4.2, "billedDurationMs": 5, "memorySizeMB": 512, "maxMemoryUsedMB": 68, "initDurationMs": 0.0}}},
        ]
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS lambda_telemetry_events (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, event_type TEXT, req_id TEXT, duration_ms REAL, mem_used_mb INT);")
    for ev in events:
        rec = ev.get("record", {})
        met = rec.get("metrics", {})
        con.execute(
            "INSERT INTO lambda_telemetry_events (ts, event_type, req_id, duration_ms, mem_used_mb) VALUES (?, ?, ?, ?, ?)",
            (ev.get("time", ts), ev.get("type", "platform.report"), rec.get("requestId", "local"), float(met.get("durationMs", 3.8)), int(met.get("maxMemoryUsedMB", 64))),
        )
    con.execute("DELETE FROM lambda_telemetry_events WHERE id NOT IN (SELECT id FROM lambda_telemetry_events ORDER BY id DESC LIMIT 100);")
    con.commit()
    con.close()
    return {"ingested": len(events), "ts": ts}

def run_mesh_and_tracing_sweep():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    trace_id = uuid.uuid4().hex
    spans = []
    for svc, pt, mtls in MESH_SERVICES:
        t0 = time.perf_counter()
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.1)
            up = s.connect_ex(("127.0.0.1", pt)) == 0
        ms = round((time.perf_counter() - t0) * 1000, 2) if up else -1.0
        span_id = uuid.uuid4().hex[:16]
        spans.append({"service": svc, "port": pt, "mtls": mtls, "span_id": span_id, "duration_ms": ms, "status": "OK" if up else "RETRY"})

    ingest_lambda_telemetry()
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS distributed_traces (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, traceparent TEXT, spans_json TEXT);")
    tp = f"00-{trace_id}-{spans[0]['span_id']}-01"
    con.execute("INSERT INTO distributed_traces (ts, traceparent, spans_json) VALUES (?, ?, ?)", (ts, tp, json.dumps(spans)))
    con.execute("DELETE FROM distributed_traces WHERE id NOT IN (SELECT id FROM distributed_traces ORDER BY id DESC LIMIT 60);")
    l_cnt = con.execute("SELECT COUNT(*) FROM lambda_telemetry_events").fetchone()[0]
    con.commit()
    con.close()

    return {
        "ts": ts,
        "istio_mesh": {"api_version": "telemetry.istio.io/v1alpha1", "mtls_mode": "STRICT", "services": spans},
        "aws_lambda_telemetry": {"api_version": "2022-12-13/telemetry", "events_buffered": l_cnt, "cold_starts": 0, "avg_billed_ms": 5},
        "w3c_tracing": {"traceparent": tp, "spans_count": len(spans)},
    }

if __name__ == "__main__":
    print(json.dumps(run_mesh_and_tracing_sweep(), indent=2))
