import json, os, socket, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from telemetry_spine import BASE, STATE, ROOTS, build_manifest, sync_email
from orbit_persist import load_orbit, save_orbit
from context_ledger import record_ledger
from ed25519_signer import ensure_keys, verify_payload
from ground_station_pass import compute_greensboro_los
from mcp_manifest_gen import generate_client_config
from llm_router import run_tri_model_council
from alstra_webhook import handle_alstra_webhook
from mavlink_sim_pulse import emit_mavlink_v2_heartbeat_and_pos
from mesh_quorum import compute_byzantine_quorum
from acoustic_modem import encode_proof_to_fsk_wav, WAV_OUT
from acoustic_demod import demodulate_fsk_wav
from acoustic_mic_rx import listen_and_demodulate
from satellite_flock_cam import compute_flock_state, OUTBOX as ALSTRA_OUTBOX
from nasa_gibs_earth import fetch_nasa_gibs_earth, TEX_PATH as EARTH_TEX
from stack_doctor import run_full_doctor
from morning_report import generate_morning_report
from omni_artifact_forge import forge_omni_artifact
from drone_flock_swarm import step_ai_drone_swarm
from rf_proximity_radar import scan_rf_proximity
from rf_anomaly_guard import evaluate_rf_anomalies, reset_rf_baseline
from gh_workflow_dispatch import dispatch_github_workflow
from alstra_astra_roc import run_defensive_hardening_audit
from oscal_exporter import generate_oscal_package
from oscal_vault_mailer import archive_and_email_oscal
from kev_inspector import query_cisa_kev
from kev_daily_diff import run_kev_daily_diff
from sbom_generator import generate_cyclonedx_sbom, SBOM_OUT
from incident_playbook import execute_containment_playbook
from node_health_matrix import build_health_matrix
from timeline_and_healer import get_timeline_frames, heal_standby_nodes
from code_transfer_mesh import run_self_correcting_breakdown
from gh_actions_status import fetch_gh_actions_runs

SNAP = BASE / "mesh_snapshot.json"
SAT_FILE = BASE / "sat_proof_pulse.json"
PORT = int(os.getenv("MESH_HUD_PORT", "8320"))
MIRROR_PORT = int(os.getenv("MESH_MIRROR_PORT", "8321"))
LOCKED = {
    STATE.resolve(), SNAP.resolve(),
    (BASE / "manifest_telemetry.json").resolve(),
    (BASE / "orbit_camera_state.json").resolve(),
    (BASE / "mcp_client_config.json").resolve(),
    (BASE / "flock_camera_sync.json").resolve(),
}

def safe(p: Path) -> bool:
    try:
        r = p.resolve()
        return any(r == x or x in r.parents for x in ROOTS)
    except Exception:
        return False

def scan():
    out = {}
    for r in ROOTS:
        if not r.exists(): continue
        for p in r.rglob("*.json"):
            if "node_modules" in p.parts or ".git" in p.parts or ".json_vault" in p.parts or ".ledger_archive" in p.parts: continue
            try: out[p.stem] = {"path": str(p.resolve()), "data": json.loads(p.read_text(errors="ignore"))}
            except Exception: out[p.stem] = {"path": str(p.resolve()), "data": {}}
    return out

def ping(h: str, p: int):
    t = time.perf_counter()
    try:
        with socket.create_connection((h, p), timeout=0.35):
            return True, round((time.perf_counter() - t) * 1000, 1)
    except Exception: return False, 0.0

def snap():
    raw = json.loads(STATE.read_text()) if STATE.exists() else {}
    nodes, on = [], 0
    for k, v in raw.items():
        ok, ms = ping(v["host"], int(v["port"]))
        on += int(ok)
        nodes.append({"id": k, "host": v["host"], "port": v["port"], "online": ok, "ms": ms})
    jsons = scan()
    manifest = build_manifest(nodes, jsons)
    sat = json.loads(SAT_FILE.read_text()) if SAT_FILE.exists() else {}
    res = {
        "online": on, "total": len(nodes), "nodes": nodes, "jsons": jsons,
        "manifest": manifest, "sat": sat, "ground_los": compute_greensboro_los(),
        "drone_swarm": step_ai_drone_swarm(),
        "quorum": compute_byzantine_quorum(),
        "rf_radar": scan_rf_proximity(),
        "rf_guard": evaluate_rf_anomalies(False),
        "roc_posture": run_defensive_hardening_audit(),
        "gh_ci": fetch_gh_actions_runs(),
        "health_matrix": build_health_matrix(),
        "code_mesh": run_self_correcting_breakdown(),
        "sbom_summary": json.loads(SBOM_OUT.read_text(errors="ignore")).get("summary", {}) if SBOM_OUT.exists() else {},
        "orbit": load_orbit(),
        "flock_cam": compute_flock_state(),
        "alstra_outbox": json.loads(ALSTRA_OUTBOX.read_text(errors="ignore")) if ALSTRA_OUTBOX.exists() else {},
    }
    res["ledger"] = record_ledger(res)
    SNAP.write_text(json.dumps(res, indent=2))
    return res

class H(BaseHTTPRequestHandler):
    read_only = False
    def log_message(self, *a): return
    def send_raw(self, data: bytes, ct: str, code: int = 200):
        self.send_response(code)
        self.send_header("Content-Type", ct)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.path == "/api/omni_artifact":
            return self.send_raw(json.dumps(forge_omni_artifact()).encode(), "application/json")
        if self.path == "/api/rf_guard": return self.send_raw(json.dumps(evaluate_rf_anomalies(False)).encode(), "application/json")
        if self.path == "/api/rf_scan": return self.send_raw(json.dumps(scan_rf_proximity()).encode(), "application/json")
        if self.path == "/api/quorum": return self.send_raw(json.dumps(compute_byzantine_quorum()).encode(), "application/json")
        if self.path == "/api/fsk_demod": return self.send_raw(json.dumps(demodulate_fsk_wav()).encode(), "application/json")
        if self.path == "/api/fsk_beacon.wav":
            if not WAV_OUT.exists(): encode_proof_to_fsk_wav(False)
            return self.send_raw(WAV_OUT.read_bytes(), "audio/wav")
        if self.path == "/api/morning_report": return self.send_raw(json.dumps(generate_morning_report(False)).encode(), "application/json")
        if self.path == "/api/export_oscal": return self.send_raw(json.dumps(generate_oscal_package()).encode(), "application/json")
        if self.path == "/api/code_mesh": return self.send_raw(json.dumps(run_self_correcting_breakdown()).encode(), "application/json")
        if self.path == "/api/timeline": return self.send_raw(json.dumps(get_timeline_frames(30)).encode(), "application/json")
        if self.path == "/api/matrix": return self.send_raw(json.dumps(build_health_matrix()).encode(), "application/json")
        if self.path == "/api/sbom": return self.send_raw(json.dumps(generate_cyclonedx_sbom()).encode(), "application/json")
        if self.path == "/api/kev_diff": return self.send_raw(json.dumps(run_kev_daily_diff(False)).encode(), "application/json")
        if self.path == "/api/roc": return self.send_raw(json.dumps(run_defensive_hardening_audit()).encode(), "application/json")
        if self.path == "/api/gh_runs": return self.send_raw(json.dumps(fetch_gh_actions_runs()).encode(), "application/json")
        if self.path == "/api/doctor":
            return self.send_raw(json.dumps(run_full_doctor()).encode(), "application/json")
        if self.path == "/api/public_key":
            _, pub_pem = ensure_keys()
            return self.send_raw(json.dumps({"algorithm": "Ed25519", "public_key_pem": pub_pem}).encode(), "application/json")
        if self.path == "/api/verify_proof":
            sat = json.loads(SAT_FILE.read_text()) if SAT_FILE.exists() else {}
            return self.send_raw(json.dumps(verify_payload(sat)).encode(), "application/json")
        if self.path == "/api/stream":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            try:
                while True:
                    self.wfile.write(f"data: {json.dumps(snap())}\n\n".encode("utf-8"))
                    self.wfile.flush()
                    time.sleep(2.5)
            except Exception: return
        if self.path == "/api/flock_cam": return self.send_raw(json.dumps(compute_flock_state()).encode(), "application/json")
        if self.path == "/api/mesh3d": return self.send_raw(json.dumps(snap()).encode(), "application/json")
        if self.path == "/hud.css": return self.send_raw((BASE / "hud.css").read_bytes(), "text/css; charset=utf-8")
        if self.path == "/hud.js": return self.send_raw((BASE / "hud.js").read_bytes(), "application/javascript; charset=utf-8")
        if self.path == "/earth.jpg":
            if not EARTH_TEX.exists(): fetch_nasa_gibs_earth()
            return self.send_raw(EARTH_TEX.read_bytes(), "image/jpeg") if EARTH_TEX.exists() else self.send_raw(b"", "image/jpeg", 404)
        self.send_raw((BASE / "hud_3d.html").read_bytes(), "text/html; charset=utf-8")
    def do_POST(self):
        try:
            self._safe_post()
        except Exception as exc:
            self.send_raw(json.dumps({"ok": False, "err": str(exc)}).encode(), "application/json", 500)
    def _safe_post(self):
        if self.read_only:
            return self.send_raw(b'{"ok":false,"err":"READ_ONLY_MIRROR"}', "application/json", 403)
        req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        if self.path == "/api/verify_proof": return self.send_raw(json.dumps(verify_payload(req)).encode(), "application/json")
        if self.path == "/api/fsk_mic_listen": return self.send_raw(json.dumps(listen_and_demodulate(int(req.get("seconds", 4)))).encode(), "application/json")
        if self.path == "/api/kev_search": return self.send_raw(json.dumps(query_cisa_kev(req.get("query", ""), bool(req.get("ransomware_only", False)), int(req.get("limit", 10)))).encode(), "application/json")
        if self.path == "/api/oscal_vault_mail": return self.send_raw(json.dumps(archive_and_email_oscal(req.get("to", "Salathaniebrown@gmail.com"))).encode(), "application/json")
        if self.path == "/api/gh_dispatch": return self.send_raw(json.dumps(dispatch_github_workflow(req.get("target", "ci"))).encode(), "application/json")
        if self.path == "/api/node_heal": return self.send_raw(json.dumps(heal_standby_nodes(req.get("node", "ALL"))).encode(), "application/json")
        if self.path == "/api/contain": return self.send_raw(json.dumps(execute_containment_playbook(bool(req.get("email", False)))).encode(), "application/json")
        if self.path == "/api/rf_lock": return self.send_raw(json.dumps(reset_rf_baseline()).encode(), "application/json")
        if self.path == "/api/fsk_modem": return self.send_raw(json.dumps(encode_proof_to_fsk_wav(bool(req.get("play", False)))).encode(), "application/json")
        if self.path == "/api/mav_pulse": return self.send_raw(json.dumps(emit_mavlink_v2_heartbeat_and_pos()).encode(), "application/json")
        if self.path == "/api/drone_cmd": return self.send_raw(json.dumps(step_ai_drone_swarm(req.get("mode", "ORBIT_PATROL"))).encode(), "application/json")
        if self.path == "/api/flock_cam": return self.send_raw(json.dumps(compute_flock_state(req)).encode(), "application/json")
        if self.path == "/api/orbit": return self.send_raw(json.dumps(save_orbit(req)).encode(), "application/json")
        if self.path == "/api/alstra_webhook":
            return self.send_raw(json.dumps(handle_alstra_webhook(req)).encode(), "application/json")
        if self.path == "/api/alstra_council":
            return self.send_raw(json.dumps(run_tri_model_council(req.get("prompt", "Audit Alstra mesh"), bool(req.get("email", False)))).encode(), "application/json")
        if self.path == "/api/email_sync": return self.send_raw(json.dumps(sync_email(snap()["manifest"], req.get("to", "").strip())).encode(), "application/json")
        if self.path == "/api/create":
            fn = os.path.basename(req.get("name", "")).strip()
            if not fn.endswith(".json"): fn += ".json"
            t = (BASE / fn).resolve()
            if not safe(t) or t.exists(): return self.send_raw(b'{"ok":false,"err":"EXISTS_OR_BAD"}', "application/json")
            t.write_text(json.dumps(req.get("data", {}), indent=2) + "\n")
            return self.send_raw(json.dumps({"ok": True, "path": str(t)}).encode(), "application/json")
        t = Path(req.get("path", "")).resolve()
        if not safe(t) or t.suffix != ".json": return self.send_raw(b'{"ok":false,"err":"DENIED"}', "application/json")
        if self.path == "/api/save":
            t.write_text(json.dumps(req.get("data", {}), indent=2) + "\n")
            return self.send_raw(b'{"ok":true}', "application/json")
        if self.path == "/api/delete":
            if t in LOCKED or not t.exists(): return self.send_raw(b'{"ok":false,"err":"LOCKED"}', "application/json")
            t.unlink()
            return self.send_raw(b'{"ok":true}', "application/json")

class ReadOnlyHandler(H):
    read_only = True

class FastHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True

class FastHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    ensure_keys()
    generate_client_config()
    threading.Thread(target=snap, daemon=True).start()
    threading.Thread(target=lambda: FastHTTPServer(("0.0.0.0", MIRROR_PORT), ReadOnlyHandler).serve_forever(), daemon=True).start()
    FastHTTPServer(("127.0.0.1", PORT), H).serve_forever()
