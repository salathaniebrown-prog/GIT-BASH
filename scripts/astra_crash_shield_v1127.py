#!/usr/bin/env python3
import gc, importlib.util, os, signal, sqlite3, subprocess, sys, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
MCP = BASE / "mcp-servers"
DB = BASE / "astra_datalab.db"
LOG = BASE / "telemetry/crash_shield.log"
LOG.parent.mkdir(parents=True, exist_ok=True)

RUNNING = True

def _handle_sig(signum, _frame):
    global RUNNING
    if signum == getattr(signal, "SIGHUP", 1):
        return  # Ignore terminal hangup so session detachment never kills worker
    RUNNING = False

signal.signal(signal.SIGINT, _handle_sig)
signal.signal(signal.SIGTERM, _handle_sig)
if hasattr(signal, "SIGHUP"):
    signal.signal(signal.SIGHUP, _handle_sig)

def log_msg(msg: str):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] PID={os.getpid()} {msg}\n"
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line)

def acquire_wakelock():
    try:
        subprocess.run(["termux-wake-lock"], timeout=3, check=False)
        log_msg("termux-wake-lock acquired")
    except Exception:
        pass

def run_module_in_process(mod_name: str, func_name: str):
    path = MCP / f"{mod_name}.py"
    if not path.exists():
        return {"skip": mod_name}
    spec = importlib.util.spec_from_file_location(mod_name, str(path))
    mod = importlib.util.module_from_spec(spec)
    sys.path.insert(0, str(MCP))
    spec.loader.exec_module(mod)
    fn = getattr(mod, func_name)
    return fn()

def safe_maintenance():
    if DB.exists():
        with sqlite3.connect(DB) as conn:
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
    gc.collect()

if __name__ == "__main__":
    acquire_wakelock()
    log_msg("Crash-Shield v1127 single-PID supervisor started")
    tasks = [
        ("vm_mesh_evpn_v1121", "sync_mesh_state"),
        ("fabric_tor_eor_v1123", "sync_fabric_edge"),
        ("storage_lvm_prism_v1124", "evaluate_storage_and_trigger"),
        ("event_sdwan_orch_v1125", "sync_orchestration_fabric"),
    ]
    for m, f in tasks:
        try:
            res = run_module_in_process(m, f)
            log_msg(f"OK {m}.{f} -> {res}")
        except Exception as exc:
            log_msg(f"RECOVERED {m}.{f} -> {exc}")
    safe_maintenance()
    print(f"CRASH_SHIELD_OK | SINGLE_PID={os.getpid()} | LOG={LOG}")
