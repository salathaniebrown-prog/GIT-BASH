from crypto_chronicles_claim import handle_chronicles_rpc
from crypto_lab_workflows import handle_cryptolab_rpc
from export_sovereign_snapshot import handle_snapshot_rpc
from crypto_gitbash_platform import handle_crypto_rpc
from proxmox_ve_fabric import handle_pve_rpc
from opennebula_orchestrator import handle_one_rpc
from spine_leaf_vxc import handle_fabric_rpc
import base64, threading
VR_LATEST_FRAME = b""
VR_FRAME_COND = threading.Condition()
from vm_vsan_truenas import handle_vsan_rpc
from vm_rtx_sim2real import RtxStudioSim2RealEngine
studio_engine = RtxStudioSim2RealEngine()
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
from vm_guard import lock_main_baseline, restore_sealed_main, run_host_guard, verify_main_baseline
from vm_governance import generate_nocode_widget, get_governance_status, simulate_ai_threat_mitigation
from vm_finops_energy import get_finops_status, shed_noncritical_batch
from vm_soc import export_unified_executive_audit, get_soc_status, simulate_brute_force_defense
from vm_gis_media import export_site_geojson, get_gis_media_status, run_footage_workflow, toggle_gis_layer
from vm_render_uv import get_render_uv_status, set_screening_camera, trigger_ai_data_workflow, verify_uv_udims
from vm_hyperscale_bio import dispatch_agv_rfid_scan, get_hyperscale_bio_status, toggle_hud_mode
from vm_ecc import get_ecc_status, run_ecc_scrub
from vm_iot_wsn import get_iot_wsn_status, set_wsn_topology, sync_cellular_backhaul

UI_FILE = Path(__file__).parent / "vm_ui.html"
READ_ONLY_METHODS = {"vm.inspect", "frontier.capsules", "frontier.diff", "frontier.receipt", "frontier.csv", "dcim.status", "substation.status", "substation.export", "dcim.export_usda", "bim.status", "bim.export_usda", "bim.master_export", "twin.status", "twin.cx_export", "twin.peering_status", "tandem.status", "infinite.scale", "guard.status", "guard.verify", "iot.status"}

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
            sync_cellular_backhaul(simulate_drop=False)
            run_ecc_scrub(inject_bits=0)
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
    if m == "guard.restore": return restore_sealed_main()
    if m == "iot.status": return get_iot_wsn_status()
    if m == "iot.wsn_topo": return set_wsn_topology(params.get("topo", "SELF_HEALING_MESH"))
    if m == "iot.cell_sync": return sync_cellular_backhaul(bool(params.get("drop", False)))
    if m == "ecc.status": return get_ecc_status()
    if m == "ras.status": return ras_cxl.get_state()
    if m == "ras.mirror": return ras_cxl.toggle_mirroring(params.get("enable", True))
    if m == "ras.adddc": return ras_cxl.trigger_adddc_spare(params.get("slot", "CPU0_MC1_CH0_DIMM0"))
    if m == "ras.inject": return ras_cxl.inject_hardware_event(params.get("mode", "BUS_CE"), params.get("slot", "CPU0_MC1_CH0_DIMM0"))
    if m == "cxl.resize": return ras_cxl.cxl_resize_pool(params.get("delta_gb", 128))
    if m == "ecc.scrub": return run_ecc_scrub(int(params.get("bits", 0)))
    if m == "hyper.status": return get_hyperscale_bio_status()
    if m == "hyper.hud": return toggle_hud_mode(params.get("res", "4K_UHD_3840x2160_ISOMETRIC"))
    if m == "hyper.agv_scan": return dispatch_agv_rfid_scan()
    if m == "render.status": return get_render_uv_status()
    if m == "render.uv_verify": return verify_uv_udims()
    if m == "render.camera": return set_screening_camera(params.get("cam", "AERIAL_DRONE_120M"))
    if m == "render.workflow": return trigger_ai_data_workflow(params.get("wf", "WF-AI-177B-CLUSTER"))
    if m == "gis.status": return get_gis_media_status()
    if m == "gis.layer": return toggle_gis_layer(params.get("layer", "ALL_GIS_LAYERS"))
    if m == "gis.footage": return run_footage_workflow(params.get("wf", "WF-4K-DRONE-ORTHO"))
    if m == "gis.geojson": return export_site_geojson()
    if m == "soc.status": return get_soc_status()
    if m == "soc.sim_attack": return simulate_brute_force_defense()
    if m == "audit.executive": return export_unified_executive_audit()
    if m == "gov.status": return get_governance_status()
    if m == "gov.sim_threat": return simulate_ai_threat_mitigation()
    if m == "gov.gen_widget": return generate_nocode_widget(params.get("preset", "HALLUCINATION_SHIELD"))
    if m.startswith("chronicles.") or m.startswith("pilot."):
        _chres = handle_chronicles_rpc(m, params)
        if _chres is not None:
            return _chres
    if m.startswith("cryptolab."):
        _clres = handle_cryptolab_rpc(m, params)
        if _clres is not None:
            return _clres
    if m.startswith("snapshot."):
        _sres = handle_snapshot_rpc(m, params)
        if _sres is not None:
            return _sres
    if m.startswith("crypto."):
        _cres = handle_crypto_rpc(m, params)
        if _cres is not None:
            return _cres
    if m.startswith("pve."):
        _pres = handle_pve_rpc(m, params)
        if _pres is not None:
            return _pres
    if m.startswith("one."):
        _ores = handle_one_rpc(m, params)
        if _ores is not None:
            return _ores
    if m.startswith("fabric."):
        _fres = handle_fabric_rpc(m, params)
        if _fres is not None:
            return _fres
    if m.startswith("vsan."):
        res = handle_vsan_rpc(m, params)
        if res is not None:
            return res
    if m == "finops.status": return get_finops_status()
    if m == "finops.shed_noncritical": return shed_noncritical_batch()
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
    if m == "studio.status": return studio_engine.get_state()
    if m == "studio.phase4d": return studio_engine.set_4d_phase(params.get("phase", 6))
    if m == "studio.mep": return studio_engine.calc_mep_schedule(params.get("racks", 256), params.get("kw_per_rack", 90.0))
    if m == "studio.leak": return studio_engine.toggle_leak_test(bool(params.get("active", False)), params.get("zone", "AISLE_B_CDU_03"))
    if m == "studio.teleop": return studio_engine.step_teleop(params.get("demos", 250))
    return {"ok": True, "mounted": params.get("target", "")}

class VMHandler(BaseHTTPRequestHandler):
    def _json(self, code, data):
        b = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith("/api/vr_stream"):
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            try:
                while True:
                    with VR_FRAME_COND:
                        VR_FRAME_COND.wait(timeout=0.5)
                        frame = VR_LATEST_FRAME
                    if frame:
                        self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(frame)).encode() + b"\r\n\r\n" + frame + b"\r\n")
                        self.wfile.flush()
            except Exception:
                pass
            return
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
        if self.path == "/api/vr_push":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length)
            global VR_LATEST_FRAME
            if raw.startswith(b"data:image"):
                raw = base64.b64decode(raw.split(b",", 1)[1])
            with VR_FRAME_COND:
                VR_LATEST_FRAME = raw
                VR_FRAME_COND.notify_all()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true}')
            return
        p = self.server.server_address[1]
        n = int(self.headers.get("Content-Length", 0))
        req = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        m = req.get("method", "unknown")
        res = dispatch_rpc(m, req.get("params", {}))
        res.update({"method": m, "port": p, "pid": os.getpid()})
        if m not in READ_ONLY_METHODS:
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
    threading.Thread(target=auto_maintenance_loop, daemon=True).start()
    ports = [int(x) for x in args.ports.split(",") if x.strip()]
    for pt in ports[1:]:
        threading.Thread(target=lambda port=pt: ThreadingHTTPServer((args.host, port), VMHandler).serve_forever(), daemon=True).start()
    ThreadingHTTPServer((args.host, ports[0]), VMHandler).serve_forever()

if __name__ == "__main__":
    main()
