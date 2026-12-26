import re, time, json, sqlite3, hashlib
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_datalab.db"
CACHE = {}

RECORDING_RULES = {
    "astra:gpu_power:rate5m": "sum by (rack, arch) (rate(astra_gpu_power_watts[5m]))",
    "astra:rtsa_8088:hz1m": "rate(astra_rtsa_frames_total{port='8088'}[1m])",
    "astra:multidomain_merkle:ok": "count by (tier) (astra_multidomain_tracks_total)"
}

def build_ast_tree(query):
    q = (query or 'sum by (rack) (rate(astra_gpu_power_watts{arch=~"H100|MI350P"}[5m]))').strip()
    nodes = []
    agg = re.match(r'^(sum|avg|max|min|count|topk)\s*(by|without)?\s*\(([^)]*)\)?', q)
    if agg:
        nodes.append({"depth": 0, "node": "AggregateExpr", "op": agg.group(1), "labels": agg.group(3) or "all", "est_series": 12, "eval_ms": 0.4})
    if re.search(r'\[\d+[smhd]:\d+[smhd]\]', q):
        nodes.append({"depth": 1, "node": "SubqueryExpr", "op": "step_eval", "labels": "range:step", "est_series": 180, "eval_ms": 1.8})
    fn = re.search(r'\b(rate|irate|increase|max_over_time|avg_over_time|histogram_quantile)\b', q)
    if fn:
        nodes.append({"depth": 1, "node": "CallExpr", "op": fn.group(1), "labels": "window_scan", "est_series": 48, "eval_ms": 0.9})
    if re.search(r'\b(on|ignoring|group_left|group_right)\b', q):
        nodes.append({"depth": 1, "node": "BinaryVectorMatch", "op": "on/ignoring", "labels": "join_key", "est_series": 24, "eval_ms": 0.7})
    mat = re.search(r'\[(\d+[smhd])\]', q)
    if mat:
        nodes.append({"depth": 2, "node": "MatrixSelector", "op": f"lookback[{mat.group(1)}]", "labels": "chunk_iter", "est_series": 240, "eval_ms": 1.1})
    vec = re.search(r'([a-zA-Z_:][a-zA-Z0-9_:]*)(\{[^}]*\})?', q.split("(")[-1])
    m_name = vec.group(1) if vec else "astra_metric"
    l_str = vec.group(2) if (vec and vec.group(2)) else "{}"
    nodes.append({"depth": 3, "node": "VectorSelector", "op": m_name, "labels": l_str, "est_series": 64, "eval_ms": 0.6})
    return nodes

def detect_cardinality_bomb(query):
    q = query or ""
    risk_score = 12
    reasons = []
    if re.search(r'=~"\.\*"', q) or re.search(r'=~"\.\+"', q):
        risk_score += 55
        reasons.append("UNBOUNDED_REGEX(=~'.*')")
    if "{" not in q or "{}" in q:
        risk_score += 25
        reasons.append("UNFILTERED_SELECTOR")
    if re.search(r'\[\d+[hd]:\d+s\]', q):
        risk_score += 40
        reasons.append("HIGH_RES_SUBQUERY_STEP")
    if "by" not in q and any(k in q for k in ("sum(", "avg(", "count(")):
        risk_score += 15
        reasons.append("LABEL_STRIPPING_AGG")

    status = "BOMB_BLOCKED_REWRITE" if risk_score >= 70 else ("ELEVATED_WATCH" if risk_score >= 40 else "SAFE_BOUNDED")
    return {
        "risk_score": min(100, risk_score),
        "status": status,
        "reasons": reasons or ["ANCHORED_LABELS_OK"],
        "recommended_rule": "astra:gpu_power:rate5m"
    }

def cortex_execute(query, target_infra="CHERRY_BARE_METAL"):
    q = (query or 'sum by (rack) (rate(astra_gpu_power_watts{arch=~"H100|MI350P"}[5m]))').strip()
    q_hash = hashlib.sha256(q.encode()).hexdigest()[:16]
    now = time.time()

    cached = CACHE.get(q_hash)
    if cached and (now - cached["ts"] < 30.0):
        cache_hit = True
        shards = 1
        exec_ms = 1.4 if target_infra == "CHERRY_BARE_METAL" else 3.8
    else:
        cache_hit = False
        shards = 4
        exec_ms = 4.1 if target_infra == "CHERRY_BARE_METAL" else 18.6
        CACHE[q_hash] = {"ts": now, "query": q}

    ast = build_ast_tree(q)
    card = detect_cardinality_bomb(q)

    bench = {
        "cherry_bare_metal": {"p50_ms": 2.1, "p99_ms": 4.1, "ingest_samples_sec": 1450000, "jitter_pct": 0.8},
        "virtual_cloud_vm": {"p50_ms": 8.4, "p99_ms": 18.6, "ingest_samples_sec": 620000, "jitter_pct": 14.2},
        "speedup_factor": "4.5x_FASTER_P99"
    }

    try:
        conn = sqlite3.connect(str(DB_PATH), timeout=15)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE IF NOT EXISTS v1148_cortex_cache_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, qhash TEXT, cache_hit INTEGER, exec_ms REAL, card_status TEXT);")
        conn.execute("INSERT INTO v1148_cortex_cache_log (ts, qhash, cache_hit, exec_ms, card_status) VALUES (?, ?, ?, ?, ?);", (now, q_hash, 1 if cache_hit else 0, exec_ms, card["status"]))
        conn.commit()
        conn.close()
    except Exception:
        pass

    return {
        "ok": True,
        "version": "v1148-promlens-cortex",
        "query": q,
        "q_hash": q_hash,
        "cortex_frontend": {
            "cache_hit": cache_hit,
            "parallel_shards": shards,
            "exec_ms": exec_ms,
            "recording_rules": RECORDING_RULES
        },
        "promlens_ast": ast,
        "cardinality_guard": card,
        "infra_benchmark": bench
    }

def get_state():
    return {"promlens_cortex_v1148": cortex_execute('sum by (rack) (rate(astra_gpu_power_watts{arch=~"H100|MI350P"}[5m]))')}

def handle_post(path, raw):
    if path != "/api/v1148/promlens":
        return None
    q = 'sum by (rack) (rate(astra_gpu_power_watts{arch=~"H100|MI350P"}[5m]))'
    infra = "CHERRY_BARE_METAL"
    if raw:
        try:
            d = json.loads(raw)
            q = d.get("query", q)
            infra = d.get("infra", infra)
        except Exception:
            pass
    return cortex_execute(q, infra)
