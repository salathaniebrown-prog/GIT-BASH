import time, json, sqlite3, hashlib
from pathlib import Path
from epistemic_governor import evaluate_wisdom
from v589_daytime_scheduler import run_daytime_tick, load_batch_state, save_batch_state

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_kernel_wal.db"

def execute_wisdom_gated_batch(force_window=True):
    gov = evaluate_wisdom("DAYTIME_BATCH_PREFLIGHT", record=True)
    st = load_batch_state()
    verdict = gov.get("verdict", "HOLD_PRESERVE_CORE")
    conf = gov.get("conf_bound", 0.0)

    if verdict != "PROCEED_VERIFIED":
        st["last_job"] = f"WISDOM_DEFERRED [{verdict} | CONF:{conf}]"
        st["wisdom_verdict"] = verdict
        save_batch_state(st)
        decision = "DEFERRED_BY_WISDOM_GOVERNOR"
    else:
        st = run_daytime_tick(gov["ram_mb"], gov["temp_c"], force=force_window)
        st["wisdom_verdict"] = verdict
        save_batch_state(st)
        decision = "EXECUTED_VERIFIED"

    sha = hashlib.sha256(f"{time.time()}:{decision}:{conf}".encode()).hexdigest()[:14]
    conn = sqlite3.connect(str(DB_PATH))
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("CREATE TABLE IF NOT EXISTS gated_batch_audit (id INTEGER PRIMARY KEY, ts INTEGER, decision TEXT, verdict TEXT, conf REAL, batches_done INTEGER, sha TEXT);")
    conn.execute(
        "INSERT INTO gated_batch_audit (ts, decision, verdict, conf, batches_done, sha) VALUES (?, ?, ?, ?, ?, ?);",
        (int(time.time()), decision, verdict, conf, int(st.get("batches_done", 0)), sha)
    )
    conn.commit()
    conn.close()

    return {
        "ok": True,
        "decision": decision,
        "governor": gov,
        "batch_state": st,
        "sha": sha
    }

def get_state():
    st = load_batch_state()
    return {
        "wisdom_gated_batch": {
            "batches_done": st.get("batches_done", 0),
            "bytes_trained": st.get("bytes_trained", 0),
            "last_job": st.get("last_job", "READY"),
            "last_run": st.get("last_run", "PENDING"),
            "wisdom_verdict": st.get("wisdom_verdict", "PROCEED_VERIFIED")
        }
    }

def handle_post(path, raw):
    if path != "/api/v625/gated_batch":
        return None
    return execute_wisdom_gated_batch(force_window=True)
