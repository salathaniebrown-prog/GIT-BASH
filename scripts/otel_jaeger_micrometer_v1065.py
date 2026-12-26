#!/usr/bin/env python3
import datetime, hashlib, json, os, pathlib, random, sqlite3, time, uuid

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
CFG_DIR = HOME / "projects/GIT-BASH/templates/tracing"
CFG_DIR.mkdir(parents=True, exist_ok=True)

SPRING_MICROMETER_YML = """spring:
  application:
    name: astra-datacenter-gateway
management:
  tracing:
    sampling:
      probability: 1.0 # Overridden dynamically by Adaptive Tail Sampler
  otlp:
    tracing:
      endpoint: http://127.0.0
logging:
  pattern:
    level: "%5p [${spring.application.name:},%X{traceId:-},%X{spanId:-}]"
"""

BASH_FASTAPI_OTEL = """#!/data/data/com.termux/files/usr/bin/bash
export OTEL_SERVICE_NAME="astra-fastapi-worker"
export OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:8366"
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.25"
echo "[✓] FastAPI OTel Auto-Instrumentation Env Armed -> $OTEL_EXPORTER_OTLP_ENDPOINT"
"""

def _write_polyglot_configs():
    (CFG_DIR / "spring_boot_micrometer_application.yml").write_text(SPRING_MICROMETER_YML, encoding="utf-8")
    sh = CFG_DIR / "fastapi_otel_auto_instrument.sh"
    sh.write_text(BASH_FASTAPI_OTEL, encoding="utf-8")
    os.chmod(sh, 0o755)

def _compute_adaptive_sampling(load_1m, error_detected=False, max_span_ms=4.5):
    # 1. Head-Based Ratio (baseline probabilistic gate at ingress)
    head_ratio = 0.20
    # 2. Adaptive Mechanics (scales down under high CPU load, scales up when idle)
    adaptive_ratio = round(max(0.05, min(1.0, 1.0 - (load_1m / 12.0))), 2)
    # 3. Tail-Based Override (100% capture if error or slow tail latency > 10ms)
    tail_kept = error_detected or (max_span_ms > 10.0)
    decision = "KEEP_TAIL_ANOMALY" if tail_kept else ("KEEP_ADAPTIVE" if random.random() <= adaptive_ratio else "DROP_HEAD_SAMPLED")
    return {"head_ratio": head_ratio, "adaptive_ratio": adaptive_ratio, "tail_override": tail_kept, "decision": decision}

def generate_trace_waterfall(custom_op="manual.hcd_vector_and_usd_compose"):
    _write_polyglot_configs()
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    trace_id = uuid.uuid4().hex
    load_1m = round(os.getloadavg()[0], 2)

    # Multi-service request flow + Manual Span Creation for custom operations
    spans = [
        {"service": "spring-boot-micrometer-gw", "op": "HTTP POST /api/v1/dispatch", "kind": "SERVER", "start_us": 0, "dur_us": 6400, "tags": "jdk=21,micrometer=1.13"},
        {"service": "fastapi-otel-auto", "op": "ASGI /orchestrate", "kind": "CLIENT", "start_us": 800, "dur_us": 4900, "tags": "otel.auto=true,http.status=200"},
        {"service": "astra-custom-tracer", "op": custom_op, "kind": "INTERNAL", "start_us": 1400, "dur_us": 2600, "tags": "manual.span=true,hcd.dim=64"},
        {"service": "sqlite-wal-ledger", "op": "PRAGMA wal_checkpoint", "kind": "CLIENT", "start_us": 4200, "dur_us": 1100, "tags": "db.system=sqlite,sync=NORMAL"},
    ]
    max_ms = round(max(s["dur_us"] for s in spans) / 1000.0, 2)
    sampling = _compute_adaptive_sampling(load_1m, error_detected=False, max_span_ms=max_ms)

    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS jaeger_trace_waterfalls (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, trace_id TEXT, root_op TEXT, total_ms REAL, sampling_json TEXT, spans_json TEXT);")
    con.execute(
        "INSERT INTO jaeger_trace_waterfalls (ts, trace_id, root_op, total_ms, sampling_json, spans_json) VALUES (?, ?, ?, ?, ?, ?)",
        (ts, trace_id, spans[0]["op"], max_ms, json.dumps(sampling), json.dumps(spans)),
    )
    con.execute("DELETE FROM jaeger_trace_waterfalls WHERE id NOT IN (SELECT id FROM jaeger_trace_waterfalls ORDER BY id DESC LIMIT 40);")
    total_traces = con.execute("SELECT COUNT(*) FROM jaeger_trace_waterfalls").fetchone()[0]
    con.commit()
    con.close()

    return {"ts": ts, "trace_id": trace_id, "total_ms": max_ms, "sampling": sampling, "spans": spans, "stored_traces": total_traces}

if __name__ == "__main__":
    print(json.dumps(generate_trace_waterfall(), indent=2))
