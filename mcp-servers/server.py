import json
from termux_no_crash_guard import apply_termux_stability
apply_termux_stability()
from vm_fedramp_il5_hybrid import handle_fedramp_rpc, build_oscal_package
from vm_hyperscale_co_design import HyperscaleCoDesignEngine
hyper_engine = HyperscaleCoDesignEngine()
from vm_cfd_neural import CfdNeuralSurrogateEngine
cfd_engine = CfdNeuralSurrogateEngine()
from vm_cooling_tiers import CoolingTiersController
cooling_ctrl = CoolingTiersController()
import subprocess, os
def get_four_repo_commits():
    repos = [
        ("GIT-BASH", os.path.expanduser("~/projects/GIT-BASH")),
        ("ASTRA-CORE", os.path.expanduser("~/astra-enterprise-core")),
        ("ALSTRA-CC", os.path.expanduser("~/alstra-workspace/live-command-center")),
        ("MESH3D-LIVE", os.path.expanduser("~/mesh3d_live/live-command-center"))
    ]
    out = []
    for label, path in repos:
        try:
            res = subprocess.check_output(["git", "-C", path, "log", "-n", "4", "--oneline"], stderr=subprocess.DEVNULL).decode("utf-8").strip().splitlines()
        except Exception:
            res = ["unavailable"]
        out.append({"repo": label, "commits": res})
    return {"ok": True, "repos": out}
from vm_ras_cxl import RasCxlController
from vm_phys_twin import PhysicsOpenUsdTwin
ras_cxl = RasCxlController()
phys_twin = PhysicsOpenUsdTwin()
from vm_ras_cxl import RasCxlController
#!/usr/bin/env python3
import argparse, gc, json, os, signal, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from vm_index import DB_PATH, WRITE_Q, db_worker, index_all
from vm_exec import run_module
from vm_telemetry import get_live_snapshot
from vm_frontier import archive_wal_logs, build_forensic_csv, build_forensic_receipt, diff_capsule, frontier_sync_and_audit, inspect_project, list_capsules, rollback_capsule
from vm_dcim import bmc_power_action, generate_ue5_usda, get_dcim_state, simulate_optical_ae
from vm_substation import adjust_transformer_tap, control_generator, export_compliance, get_substation_status, run_load_shed_cascade, simulate_power_event
from vm_bim import export_bim_20mw_usda, export_master_package, get_bim_status, run_bim_clash_audit, set_construction_phase
from vm_twin_cx import export_cx_certificate, get_twin_cx_status, optimize_ai_cooling, run_cx_level
from vm_peering_mep import get_peering_and_mep, toggle_auto_mep, toggle_peering_mode
from vm_tandem import apply_tandem_filter, get_tandem_status, import_tandem_cad
from vm_infinite import deep_compact_memory_and_disk, get_infinite_scale
from vm_guard import lock_main_baseline, run_host_guard, verify_main_baseline

UI_FILE = Path(__file__).parent / "vm_ui.html"
READ_ONLY_METHODS = {"vm.inspect", "frontier.capsules", "frontier.diff", "frontier.receipt", "frontier.csv", "dcim.status", "substation.status", "substation.export", "dcim.export_usda", "bim.status", "bim.export_usda", "bim.master_export", "twin.status", "twin.cx_export", "twin.peering_status", "tandem.status", "infinite.scale", "guard.status", "guard.verify"}

def auto_maintenance_loop():
    while True:
        time.sleep(300)
        try:
            frontier_sync_and_audit(mode="auto_5m")
            run_load_shed_cascade(force_surge=False)
            get_peering_and_mep()
            archive_wal_logs()
            deep_compact_memory_and_disk()
            run_host_guard(auto_heal=True)
            verify_main_baseline()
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

def dispatch_rpc(m, params):
    if m == "vm.exec": return run_module(params.get("target", ""))
    if m == "vm.inspect": return inspect_project(params.get("target", ""))
    if m == "vm.reclaim": return reclaim_memory()
    if m == "frontier.sync": return frontier_sync_and_audit(mode="manual")
    if m == "frontier.capsules": return list_capsules()
    if m == "frontier.diff": return diff_capsule(params.get("target", ""))
    if m == "frontier.receipt": return build_forensic_receipt(params.get("target", ""))
    if m == "frontier.csv": return build_forensic_csv(params.get("target", ""))
    if m == "frontier.rollback": return rollback_capsule(params.get("target", ""))
    if m == "wal.prune": return archive_wal_logs()
    if m == "dcim.status": return get_dcim_state()
    if m == "redfish.power": return bmc_power_action(params.get("node", ""), params.get("action", "PowerCycle"))
    if m == "dcim.opt_ae": return simulate_optical_ae(params.get("loss_delta", 0.0), params.get("ratio"))
    if m == "dcim.export_usda": return generate_ue5_usda()
    if m == "substation.status": return get_substation_status()
    if m == "substation.sim": return simulate_power_event(params.get("mode", "GRID_LOSS"))
    if m == "substation.tap": return adjust_transformer_tap(params.get("xfmr", ""), params.get("delta", 0.01))
    if m == "substation.gen": return control_generator(params.get("gen", ""), params.get("action", "START"))
    if m == "substation.export": return export_compliance(params.get("fmt", "json"))
    if m == "substation.cascade": return run_load_shed_cascade(bool(params.get("surge", False)))
    if m == "bim.status": return get_bim_status()
    if m == "bim.phase": return set_construction_phase(params.get("phase", 6))
    if m == "bim.clash_audit": return run_bim_clash_audit()
    if m == "bim.export_usda": return export_bim_20mw_usda()
    if m == "bim.master_export": return export_master_package(params.get("fmt", "json"))
    if m == "twin.status": return get_twin_cx_status()
    if m == "twin.ai_cooling": return optimize_ai_cooling(bool(params.get("spike", False)))
    if m == "twin.cx_test": return run_cx_level(params.get("lvl", "L5"))
    if m == "twin.cx_export": return export_cx_certificate(params.get("fmt", "json"))
    if m == "dcim.peering": return toggle_peering_mode(params.get("mode", "ACTIVE_ACTIVE_SYNC"))
    if m == "twin.auto_mep": return toggle_auto_mep(params.get("enabled", True))
    if m == "twin.peering_status": return get_peering_and_mep()
    if m == "tandem.status": return get_tandem_status()
    if m == "tandem.filter": return apply_tandem_filter(params.get("level"), params.get("category"), params.get("section_box"))
    if m == "tandem.import": return import_tandem_cad(params.get("file", "POD_B.rvt"), params.get("fmt", "REVIT_2026"))
    if m == "infinite.scale": return get_infinite_scale(params.get("campus", 1), params.get("hall", 1))
    if m == "infinite.compact": return deep_compact_memory_and_disk()
    if m == "guard.status": return run_host_guard(auto_heal=False)
    if m == "guard.heal": return run_host_guard(auto_heal=True)
    if m == "guard.lock": return lock_main_baseline()
    if m == "guard.verify": return verify_main_baseline()
    if m == "git.commits": return get_four_repo_commits()
    if m == "ras.status": return ras_cxl.get_state()
    if m == "ras.mirror": return ras_cxl.toggle_mirroring(params.get("enable", True))
    if m == "ras.adddc": return ras_cxl.trigger_adddc_spare(params.get("slot", "CPU0_MC1_CH0_DIMM0"))
    if m == "ras.inject": return ras_cxl.inject_hardware_event(params.get("mode", "BUS_CE"), params.get("slot", "CPU0_MC1_CH0_DIMM0"))
    if m == "cxl.resize": return ras_cxl.cxl_resize_pool(params.get("delta_gb", 128))
    if m == "phys_twin.status": return phys_twin.get_state()
    if m == "phys_twin.solve": return phys_twin.run_ai_design_solver(params.get("racks", 240), params.get("kw_per_rack", 45.0), params.get("ambient_c", 26.0), params.get("airflow_cfm", 185000))
    if m == "cooling.status": return cooling_ctrl.get_state()
    if m == "cooling.set": return cooling_ctrl.set_tier(params.get("tier", "TIER3_DIRECT_TO_CHIP"), params.get("racks"), params.get("kw_per_rack"), params.get("ambient_c"))
    if m == "cooling.auto": return cooling_ctrl.auto_stage(params.get("kw_per_rack", 90.0), params.get("racks", 240), params.get("ambient_c", 25.0))
    if m == "cfd.status": return cfd_engine.get_state()
    if m == "cfd.run": return cfd_engine.run_pipeline(params.get("mesh", "FINE"), params.get("kw_per_rack", 85.0), params.get("inlet_ms", 3.6), params.get("supply_c", 20.5), bool(params.get("neural", True)))
    if m == "hyper.status": return hyper_engine.get_state()
    if m == "hyper.coldplate": return hyper_engine.optimize_cold_plate(params.get("tdp_watts", 1200), params.get("flow_lpm", 5.2), params.get("fin_pitch_um", 150))
    if m == "hyper.scale": return hyper_engine.scale_cluster(params.get("gpus", 200000), params.get("kw_per_rack", 132.0))
    return {"ok": True, "mounted": params.get("target", "")}
