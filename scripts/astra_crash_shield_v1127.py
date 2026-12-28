#!/usr/bin/env python3
import gc, importlib.util, os, signal, sqlite3, sys, threading, time
from http.server import HTTPServer
HTTPServer.allow_reuse_address = True
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
MCP, SCRIPTS = BASE / "mcp-servers", BASE / "scripts"
DB, LOG = BASE / "astra_datalab.db", BASE / "telemetry/crash_shield.log"
LOG.parent.mkdir(parents=True, exist_ok=True)
RUNNING = True

def _handle_sig(signum, _frame):
    global RUNNING
    if signum != getattr(signal, "SIGHUP", 1):
        RUNNING = False

for s in (signal.SIGINT, signal.SIGTERM, getattr(signal, "SIGHUP", 1)):
    signal.signal(s, _handle_sig)

def load_mod(folder: Path, name: str):
    if str(folder) not in sys.path:
        sys.path.insert(0, str(folder))
    spec = importlib.util.spec_from_file_location(name, str(folder / f"{name}.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def run_cycle():
    tasks = (
        (MCP, "vm_mesh_evpn_v1121", "sync_mesh_state"),
        (MCP, "fabric_tor_eor_v1123", "sync_fabric_edge"),
        (MCP, "storage_lvm_prism_v1124", "evaluate_storage_and_trigger"),
        (MCP, "event_sdwan_orch_v1125", "sync_orchestration_fabric"),
        (MCP, "auto_cache_engine_v1130", "run_cache_cycle"),
        (MCP, "entra_cloud_sync_v1131", "sync_hybrid_identity_fabric"),
        (MCP, "ansible_roles_cicd_v1132", "audit_ansible_fabric"),
        (MCP, "aap_dispatch_v1138", "run_aap_simulation"),
        (MCP, "sat_earth_twin_v1158", "execute_satellite_phases"),
        (MCP, "dc_global_mesh_v1161", "upgrade_global_datacenters"),
        (SCRIPTS, "backup_retention_guard_v1129", "enforce_retention"),
    )
    for folder, m, f in tasks:
        try:
            res = getattr(load_mod(folder, m), f)()
            print(f"[OK] {m}.{f} -> {res}", flush=True)
        except Exception as exc:
            print(f"[RECOVERED] {m}.{f} -> {exc}", flush=True)
    if DB.exists():
        with sqlite3.connect(str(DB), timeout=15.0) as conn:
            conn.execute("PRAGMA busy_timeout=15000;")
            conn.execute("PRAGMA wal_checkpoint(PASSIVE);")
    gc.collect()

if __name__ == "__main__":
    probe = load_mod(MCP, "rpc_http_probe_v1144")
    for p in (8311, 8355, 8088, 8501):
        if not probe.port_open(p):
            s = HTTPServer(("127.0.0.1", p), probe.RpcHandler)
            threading.Thread(target=s.serve_forever, daemon=True).start()
            print(f"SIDECAR_{p}_READY | SINGLE_PID={os.getpid()}", flush=True)
    if False:
        srv = HTTPServer(("127.0.0.1", 8311), probe.RpcHandler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        print(f"SIDECAR_8311_READY | SINGLE_PID={os.getpid()}", flush=True)
    run_cycle()
    if "--serve" in sys.argv:
        while RUNNING:
            time.sleep(60)
            run_cycle()
    print(f"CRASH_SHIELD_OK | SINGLE_PID={os.getpid()}", flush=True)
