#!/usr/bin/env python3
import gc, importlib.util, os, signal, sqlite3, sys, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
MCP = BASE / "mcp-servers"
SCRIPTS = BASE / "scripts"
DB = BASE / "astra_datalab.db"
LOG = BASE / "telemetry/crash_shield.log"
LOG.parent.mkdir(parents=True, exist_ok=True)

def _ignore_hup(_signum, _frame):
    pass

if hasattr(signal, "SIGHUP"):
    signal.signal(signal.SIGHUP, _ignore_hup)

def log_msg(msg: str):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] PID={os.getpid()} {msg}\n"
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line)

def run_module_in_process(mod_name: str, func_name: str):
    path = MCP / f"{mod_name}.py"
    if not path.exists():
        return {"skip": mod_name}
    spec = importlib.util.spec_from_file_location(mod_name, str(path))
    mod = importlib.util.module_from_spec(spec)
    if str(MCP) not in sys.path:
        sys.path.insert(0, str(MCP))
    spec.loader.exec_module(mod)
    return getattr(mod, func_name)()

def from backup_retention_guard_v1129 import enforce_retention
    print('[OK] retention ->', enforce_retention(3), flush=True)
    safe_maintenance():
    if DB.exists():
        try:
            with sqlite3.connect(str(DB), timeout=2.0) as conn:
                conn.execute("PRAGMA busy_timeout=2000;")
                conn.execute("PRAGMA wal_checkpoint(PASSIVE);")
        except Exception as exc:
            log_msg(f"WAL_SKIP: {exc}")
    gc.collect()

if __name__ == "__main__":
    log_msg("Crash-Shield v1128 non-blocking supervisor started")
    tasks = [
        ("vm_mesh_evpn_v1121", "sync_mesh_state"),
        ("fabric_tor_eor_v1123", "sync_fabric_edge"),
        ("storage_lvm_prism_v1124", "evaluate_storage_and_trigger"),
        ("event_sdwan_orch_v1125", "sync_orchestration_fabric"),
        ("auto_cache_engine_v1130", "run_cache_cycle"),
    ]
    for m, f in tasks:
        try:
            res = run_module_in_process(m, f)
            print(f"[OK] {m}.{f} -> {res}", flush=True)
            log_msg(f"OK {m}.{f} -> {res}")
        except Exception as exc:
            print(f"[RECOVERED] {m}.{f} -> {exc}", flush=True)
            log_msg(f"RECOVERED {m}.{f} -> {exc}")
    from backup_retention_guard_v1129 import enforce_retention
    print('[OK] retention ->', enforce_retention(3), flush=True)
    safe_maintenance()
    print(f"CRASH_SHIELD_OK | SINGLE_PID={os.getpid()} | LOG={LOG}", flush=True)
