#!/usr/bin/env python3
import argparse, gc, json, os, signal, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from vm_index import DB_PATH, WRITE_Q, db_worker, index_all
from vm_exec import run_module
from vm_telemetry import get_live_snapshot
from vm_infinite import deep_compact_memory_and_disk, get_infinite_scale
from vm_tandem import apply_tandem_filter, get_tandem_status, import_tandem_cad
from vm_peering_mep import get_peering_and_mep, toggle_auto_mep, toggle_peering_mode
from vm_twin_cx import export_cx_certificate, get_twin_cx_status, optimize_ai_cooling, run_cx_level
from vm_bim import export_bim_20mw_usda, export_master_package, get_bim_status, run_bim_clash_audit, set_construction_phase
from vm_dcim import bmc_power_action, generate_ue5_usda, get_dcim_state, simulate_optical_ae
from vm_substation import adjust_transformer_tap, control_generator, export_compliance, get_substation_status, run_load_shed_cascade, simulate_power_event
from vm_frontier import archive_wal_logs, build_forensic_csv, build_forensic_receipt, diff_capsule, frontier_sync_and_audit, inspect_project, list_capsules, rollback_capsule

UI_FILE = Path(__file__).parent / "vm_ui.html"

def auto_frontier_loop():
    while True:
        time.sleep(300)
        try:
            frontier_sync_and_audit(mode="auto_5m")
            run_load_shed_cascade(force_surge=False)
            get_peering_and_mep()
        except Exception:
            pass

def reclaim_memory():
    collected = gc.collect()
    wal_pages = 0
    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=5.0)
            row = conn.execute("PRAGMA wal_checkpoint(TRUNCATE);").fetchone()
            conn.close()
            wal_pages = row[1] if row and len(row) > 1 else 0
        except Exception:
            pass
    return {"ok": True, "gc_collected": collected, "wal_checkpoint_pages": wal_pages}

class VMHandler(BaseHTTPRequestHandler):
    def _json(self, code, data):
        b = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        p = self.server.server_address[1]
        if self.path == "/healthz":
            projs, mods = index_all()
            self._json(200, {"status": "ok", "pid": os.getpid(), "port": p, "projects": len(projs), "modules": len(mods)})
        elif self.path == "/api/inventory":
            projs, mods = index_all()
            self._json(200, {"pid": os.getpid(), "port": p, "projects": projs, "modules": mods})
        elif self.path == "/api/telemetry":
            self._json(200, get_live_snapshot())
        else:
            WRITE_Q.put((time.time(), p, "view", self.path))
            html = UI_FILE.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            self.wfile.write(html)

    def do_POST(self):
        p = self.server.server_address[1]
        n = int(self.headers.get("Content-Length", 0))
        req = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        m = req.get("method", "unknown")
        params = req.get("params", {})
        if m == "vm.exec":
            res = run_module(params.get("target", ""))
        elif m == "vm.inspect":
            res = inspect_project(params.get("target", ""))
        elif m == "vm.reclaim":
            res = reclaim_memory()
        elif m == "frontier.sync":
            res = frontier_sync_and_audit(mode="manual")
        elif m == "frontier.capsules":
            res = list_capsules()
        elif m == "frontier.diff":
            res = diff_capsule(params.get("target", ""))
        elif m == "frontier.receipt":
            res = build_forensic_receipt(params.get("target", ""))
        elif m == "frontier.csv":
            res = build_forensic_csv(params.get("target", ""))
        elif m == "frontier.rollback":
            res = rollback_capsule(params.get("target", ""))
        elif m == "wal.prune":
            res = archive_wal_logs()
        elif m == "dcim.status":
            res = get_dcim_state()
        elif m == "dcim.opt_ae":
            res = simulate_optical_ae(params.get("loss_delta", 0.0), params.get("ratio"))
        elif m == "dcim.export_usda":
            res = generate_ue5_usda()
        elif m == "bim.status":
            res = get_bim_status()
        elif m == "bim.phase":
            res = set_construction_phase(params.get("phase", 6))
        elif m == "bim.clash_audit":
            res = run_bim_clash_audit()
        elif m == "bim.export_usda":
            res = export_bim_20mw_usda()
        elif m == "bim.master_export":
            res = export_master_package(params.get("fmt", "json"))
        elif m == "twin.status":
            res = get_twin_cx_status()
        elif m == "twin.ai_cooling":
            res = optimize_ai_cooling(bool(params.get("spike", False)))
        elif m == "twin.cx_test":
            res = run_cx_level(params.get("lvl", "L5"))
        elif m == "twin.cx_export":
            res = export_cx_certificate(params.get("fmt", "json"))
        elif m == "dcim.peering":
            res = toggle_peering_mode(params.get("mode", "ACTIVE_ACTIVE_SYNC"))
        elif m == "twin.auto_mep":
            res = toggle_auto_mep(params.get("enabled", True))
        elif m == "twin.peering_status":
            res = get_peering_and_mep()
        elif m == "tandem.status":
            res = get_tandem_status()
        elif m == "tandem.filter":
            res = apply_tandem_filter(params.get("level"), params.get("category"), params.get("section_box"))
        elif m == "tandem.import":
            res = import_tandem_cad(params.get("file", "POD_B.rvt"), params.get("fmt", "REVIT_2026"))
        elif m == "infinite.scale":
            res = get_infinite_scale(params.get("campus", 1), params.get("hall", 1))
        elif m == "infinite.compact":
            res = deep_compact_memory_and_disk()
        elif m == "redfish.power":
            res = bmc_power_action(params.get("node", ""), params.get("action", "PowerCycle"))
        elif m == "substation.status":
            res = get_substation_status()
        elif m == "substation.sim":
            res = simulate_power_event(params.get("mode", "GRID_LOSS"))
        elif m == "substation.tap":
            res = adjust_transformer_tap(params.get("xfmr", ""), params.get("delta", 0.01))
        elif m == "substation.gen":
            res = control_generator(params.get("gen", ""), params.get("action", "START"))
        elif m == "substation.export":
            res = export_compliance(params.get("fmt", "json"))
        elif m == "substation.cascade":
            res = run_load_shed_cascade(bool(params.get("surge", False)))
        else:
            res = {"ok": True, "mounted": params.get("target", "")}
        res.update({"method": m, "port": p, "pid": os.getpid()})
        if m not in ("vm.inspect", "frontier.capsules", "frontier.diff", "frontier.receipt", "frontier.csv", "dcim.status", "substation.status", "substation.export", "dcim.export_usda", "bim.status", "bim.export_usda", "bim.master_export", "twin.status", "twin.cx_export", "twin.peering_status", "tandem.status", "infinite.scale"):
            WRITE_Q.put((time.time(), p, m, json.dumps(res)[:256]))
        self._json(200, {"jsonrpc": "2.0", "id": req.get("id", 1), "result": res})

    def log_message(self, *_):
        pass

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="localhost")
    ap.add_argument("--ports", default="8311,8355,8088,8501")
    args = ap.parse_args()
    if hasattr(signal, "SIGHUP"):
        signal.signal(signal.SIGHUP, lambda *_: None)
    threading.Thread(target=db_worker, daemon=True).start()
    threading.Thread(target=auto_frontier_loop, daemon=True).start()
    ports = [int(x) for x in args.ports.split(",") if x.strip()]
    for pt in p