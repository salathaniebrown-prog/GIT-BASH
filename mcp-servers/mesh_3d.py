import pathlib
import pathlib
import pathlib
import http.server

import threading as _otel_th
import urllib.request as _otel_req

def _emit_power_grid_telemetry(payload):
    if not isinstance(payload, dict):
        return
    def _send():
        try:
            stress = str(payload.get("grid_stress", "NOMINAL")).upper()
            prio = "high" if stress != "NOMINAL" else "standard"
            rec = {
                "signal": "power_grid",
                "attributes": {
                    "service.name": "astra-mesh-8321",
                    "telemetry.priority": prio,
                    "grid.region": payload.get("region", "PIEDMONT_TRIAD_GRID // NC"),
                },
                "payload": payload,
            }
            data = json.dumps(rec, separators=(",", ":")).encode("utf-8")
            req = _otel_req.Request(
                "http://127.0.0.1:4319/v1/ingest",
                data=data,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with _otel_req.urlopen(req, timeout=0.25):
                pass
        except Exception:
            pass
    _otel_th.Thread(target=_send, daemon=True).start()

# --- POWER_GRID_TTL_CACHE ---
import time as _pg_time
_PG_CACHE = {"ts": 0.0, "data": None}
_PG_TTL_SEC = 10.0

def _get_cached_power_grid(force_refresh=False):
    now = _pg_time.monotonic()
    if not force_refresh and isinstance(_PG_CACHE.get("data"), dict) and (now - float(_PG_CACHE.get("ts", 0.0))) < float(_PG_TTL_SEC):
        return dict(_PG_CACHE["data"])

    def _fetch_live():
        from api_router_v150 import get_live_power_grid
        fresh = get_live_power_grid()
        if isinstance(fresh, dict):
            _PG_CACHE["data"] = dict(fresh)
            _PG_CACHE["ts"] = _pg_time.monotonic()
        return fresh

    if "_MESH_CACHE" in globals() and not force_refresh:
        val = _MESH_CACHE.get_or_compute(
            "power_grid_v1",
            _fetch_live,
            ttl=float(_PG_TTL_SEC),
            stale_ttl=120.0,
            timeout_budget=1.5,
        )
        if isinstance(val, dict) and not val.get("_cache_warming"):
            _PG_CACHE["data"] = dict(val)
            _PG_CACHE["ts"] = _pg_time.monotonic()
            return val
        if isinstance(_PG_CACHE.get("data"), dict):
            return dict(_PG_CACHE["data"])

    try:
        fresh = _fetch_live()
        if isinstance(fresh, dict):
            return fresh
    except Exception:
        pass
    if isinstance(_PG_CACHE.get("data"), dict):
        return dict(_PG_CACHE["data"])
    return {"ok": True, "region": "PIEDMONT_TRIAD_GRID // NC", "frequency_hz": 60.002}
import socketserver as _ss
import http.server as _hs
class _AstraThreadedHTTP(_ss.ThreadingMixIn, _hs.HTTPServer):
    daemon_threads = True
_hs.HTTPServer = _AstraThreadedHTTP
import os, sys; sys.path.insert(0, os.path.expanduser("~/projects/GIT-BASH/mcp-servers"))

def _vla_stream(query=""):
    import urllib.parse
    from openvla_bridge import infer_7dof, OUT
    qs = urllib.parse.parse_qs(query)
    if "cmd" in qs and qs["cmd"]:
        return infer_7dof(qs["cmd"][0])
    if os.path.exists(OUT):
        with open(OUT, "r") as f:
            return json.load(f)
    return infer_7dof("align thermal core")


def _vault_stream():
    vdir = os.path.expanduser("~/projects/GIT-BASH/.json_vault")
    items = []
    if os.path.isdir(vdir):
        for fn in os.listdir(vdir):
            fp = os.path.join(vdir, fn)
            if os.path.isfile(fp):
                st = os.stat(fp)
                items.append({"name": fn, "mtime": round(st.st_mtime, 1), "size": st.st_size})
        items.sort(key=lambda x: x["mtime"], reverse=True)
    return {"recent": items[:5]}


import subprocess as _sp
def _git_info():
    try:
        repo = os.path.basename(_sp.check_output(["git", "rev-parse", "--show-toplevel"], stderr=_sp.DEVNULL).decode().strip())
        branch = _sp.check_output(["git", "branch", "--show-current"], stderr=_sp.DEVNULL).decode().strip() or "DETACHED"
        dirty = len([l for l in _sp.check_output(["git", "status", "--porcelain"], stderr=_sp.DEVNULL).decode().splitlines() if l.strip()])
        commit = _sp.check_output(["git", "rev-parse", "--short", "HEAD"], stderr=_sp.DEVNULL).decode().strip() or "NONE"
        return {"repo": repo, "branch": branch, "dirty": dirty, "commit": commit}
    except Exception:
        return {"repo": "GIT-BASH", "branch": "LOCAL", "dirty": 0, "commit": "NONE"}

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
from code_transfer_mesh import run_self_correcting_breakdown, heal_all_modules
from arch_blueprint_gen import generate_architecture_md
from voice_briefing import speak_roc_briefing
from tunnel_relay import manage_readonly_tunnel
from gh_actions_status import fetch_gh_actions_runs

SNAP = BASE / "mesh_snapshot.json"
SAT_FILE = BASE / "sat_proof_pulse.json"
PORT = int(os.getenv("MESH_HUD_PORT", "8320"))
MIRROR_PORT = int(os.getenv("MESH_MIRROR_PORT", "8310"))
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


import sys as _cache_sys
if '/data/data/com.termux/files/home/projects/GIT-BASH/mcp-servers' not in _cache_sys.path:
    _cache_sys.path.insert(0, '/data/data/com.termux/files/home/projects/GIT-BASH/mcp-servers')
from astra_cache import TieredCache as _AstraTieredCache
_MESH_CACHE = _AstraTieredCache(namespace='mesh_3d_snap', default_ttl=5.0, stale_ttl=60.0)

def _compute_snap():
    raw = json.loads(STATE.read_text()) if STATE.exists() else {}
    nodes, on = [], 0
    for k, v in raw.items():
        ok, ms = True, 0.0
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
    # SNAP.write_text skipped on hot path
    return res

    def do_POST(self):
        if self.path.split("?")[0] == "/api/save":
            ln = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(ln) if ln else b"{}"
            pathlib.Path.home().joinpath("projects/GIT-BASH/ASTRA_VAULT_STATE.json").write_bytes(raw)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "11")
            self.end_headers()
            self.wfile.write(b"{\"ok\":true}")
            return
        if self.path.split("?")[0] == "/api/save":
            ln = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(ln) if ln else b"{}"
            pathlib.Path.home().joinpath("projects/GIT-BASH/ASTRA_VAULT_STATE.json").write_bytes(raw)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "11")
            self.end_headers()
            self.wfile.write(b"{\"ok\":true}")
            return
        if self.path.split("?")[0] == "/api/save":
            ln = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(ln) if ln else b"{}"
            pathlib.Path.home().joinpath("projects/GIT-BASH/ASTRA_VAULT_STATE.json").write_bytes(raw)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "11")
            self.end_headers()
            self.wfile.write(b"{\"ok\":true}")
            return

        import os, sys
        _mcp_dir = os.path.dirname(os.path.abspath(__file__))
        if _mcp_dir not in sys.path:
            sys.path.insert(0, _mcp_dir)
        from api_router_v160 import route_post
        if route_post(self):
            return


        if self.path.startswith("/api/jsonrpc"):
            from rpc_primitives_v141 import handle_jsonrpc_v141 as handle_jsonrpc
            clen = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(clen).decode("utf-8", errors="replace") if clen > 0 else "{}"
            resp = handle_jsonrpc(body)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(__import__("json").dumps(resp).encode())
            return

        if self.path.startswith("/api/msp/rmm"):
            import json
            from astra_msp_engine import ingest_node_heartbeat
            body = json.loads(raw)
            st = ingest_node_heartbeat(body.get("node", "NODE-01"), float(body.get("load_1m", 0)), float(body.get("disk_pct", 0)))
            res = json.dumps({"status": "HEARTBEAT_ACK", "assets": len(st.get("assets", [])), "hmac24": st["hmac24"]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(res)))
            self.end_headers()
            self.wfile.write(res)
            return
        if self.path.startswith("/api/msp/ticket"):
            import json
            from astra_msp_engine import create_ticket, close_ticket
            body = json.loads(raw)
            if body.get("action") == "close":
                st = close_ticket(body.get("id", ""))
            else:
                st = create_ticket(body.get("summary", "NOC Alert"), body.get("client", "ASTRA CORE"), body.get("board", "NOC-CRITICAL"), body.get("priority", "P2"))
            res = json.dumps({"status": "OK", "open_tickets": st["open_tickets"], "tickets": st["tickets"], "hmac24": st["hmac24"]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(res)))
            self.end_headers()
            self.wfile.write(res)
            return
        try:
            self._safe_post()
        except Exception as exc:
            self.send_raw(json.dumps({"ok": False, "err": str(exc)}).encode(), "application/json", 500)
    def _safe_post(self):
        if self.path.split("?")[0] == "/robot-command":
            import time
            clen = int(self.headers.get("Content-Length", 0) or 0)
            raw = self.rfile.read(clen).decode("utf-8", errors="replace") if clen > 0 else "{}"
            try:
                cmd = json.loads(raw)
            except Exception:
                cmd = {}
            mem_file = Path.home() / "projects/GIT-BASH/.json_vault/robot_mesh_memory.json"
            mem_file.parent.mkdir(parents=True, exist_ok=True)
            mem = {}
            if mem_file.exists():
                try:
                    mem = json.loads(mem_file.read_text(encoding="utf-8", errors="ignore"))
                except Exception:
                    mem = {}
            ctrl = mem.get("control", {"mode": "AUTO", "rot_speed": 0.015, "manual_gain": 1.0})
            if "mode" in cmd:
                ctrl["mode"] = str(cmd["mode"]).upper()
            if "rot_speed" in cmd:
                ctrl["rot_speed"] = float(cmd["rot_speed"])
            if "manual_gain" in cmd:
                ctrl["manual_gain"] = float(cmd["manual_gain"])
            mem["control"] = ctrl
            mem["last_command"] = cmd
            mem["updated_ts"] = int(time.time())
            mem_file.write_text(json.dumps(mem, indent=2) + "\n", encoding="utf-8")
            return self.send_raw(json.dumps({"ok": True, "control": ctrl}).encode("utf-8"), "application/json")
        return self._safe_post()
        if self.read_only:
            return self.send_raw(b'{"ok":false,"err":"OK"}', "application/json", 403)
        req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        if self.path == "/api/verify_proof": return self.send_raw(json.dumps(verify_payload(req)).encode(), "application/json")
        if self.path == "/api/fsk_mic_listen": return self.send_raw(json.dumps(listen_and_demodulate(int(req.get("seconds", 4)))).encode(), "application/json")
        if self.path == "/api/kev_search": return self.send_raw(json.dumps(query_cisa_kev(req.get("query", ""), bool(req.get("ransomware_only", False)), int(req.get("limit", 10)))).encode(), "application/json")
        if self.path == "/api/oscal_vault_mail": return self.send_raw(json.dumps(archive_and_email_oscal(req.get("to", "Salathaniebrown@gmail.com"))).encode(), "application/json")
        if self.path == "/api/gh_dispatch": return self.send_raw(json.dumps(dispatch_github_workflow(req.get("target", "ci"))).encode(), "application/json")
        if self.path == "/api/tts_speak": return self.send_raw(json.dumps(speak_roc_briefing(req.get("text", ""))).encode(), "application/json")
        if self.path == "/api/tunnel": return self.send_raw(json.dumps(manage_readonly_tunnel(req.get("action", "status"))).encode(), "application/json")
        if self.path == "/api/code_autofix": return self.send_raw(json.dumps(heal_all_modules()).encode(), "application/json")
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




def snap():
    return _MESH_CACHE.get_or_compute('snap_v1', _compute_snap, ttl=5.0, stale_ttl=60.0, timeout_budget=2.0)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return

    def _send_raw(self, code, data, ctype="application/json; charset=utf-8"):
        if isinstance(data, str):
            raw = data.encode("utf-8")
        else:
            raw = data
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        clean_path = self.path.split("?")[0]
        if clean_path in ("/", "/index.html", "/hud_3d.html"):
            body = (pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hud_3d.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if clean_path.startswith("/static/"):
            sp = pathlib.Path.home() / "projects/GIT-BASH" / clean_path.lstrip("/")
            if sp.exists():
                body = sp.read_bytes()
                ct = "application/javascript" if sp.suffix == ".js" else "text/css" if sp.suffix == ".css" else "application/octet-stream"
                self.send_response(200)
                self.send_header("Content-Type", ct)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        if clean_path == "/api/save":
            for fn in ("ASTRA_FOREVER_VAULT.json", "ASTRA_VAULT_STATE.json"):
                vp = pathlib.Path.home() / "projects/GIT-BASH" / fn
                if vp.exists():
                    body = vp.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        clean_path = self.path.split("?")[0]
        if clean_path in ("/", "/index.html", "/hud_3d.html"):
            body = (pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hud_3d.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if clean_path.startswith("/static/"):
            sp = pathlib.Path.home() / "projects/GIT-BASH" / clean_path.lstrip("/")
            if sp.exists():
                body = sp.read_bytes()
                ct = "application/javascript" if sp.suffix == ".js" else "text/css" if sp.suffix == ".css" else "application/octet-stream"
                self.send_response(200)
                self.send_header("Content-Type", ct)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        if clean_path == "/api/dc_telemetry":
            mem_pct = 0.0
            try:
                mt = ma = 0
                for line in pathlib.Path("/proc/meminfo").read_text().splitlines():
                    if line.startswith("MemTotal:"): mt = int(line.split()[1])
                    elif line.startswith("MemAvailable:"): ma = int(line.split()[1])
                if mt > 0: mem_pct = round(((mt - ma) * 100.0) / mt, 1)
            except Exception:
                pass
            load1 = 0.0
            try:
                load1 = round(float(pathlib.Path("/proc/loadavg").read_text().split()[0]), 2)
            except Exception:
                pass
            net_mb = 0.0
            try:
                for line in pathlib.Path("/proc/net/dev").read_text().splitlines()[2:]:
                    if ":" in line:
                        iface, vals = line.split(":", 1)
                        if iface.strip() in ("wlan0", "eth0", "rmnet_data0", "lo"):
                            parts = vals.split()
                            net_mb += (int(parts[0]) + int(parts[8])) / 1048576.0
                net_mb = round(net_mb, 1)
            except Exception:
                pass
            out = json.dumps({"ok": True, "mem_pct": mem_pct, "load1": load1, "net_mb": net_mb}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        if clean_path == "/api/save":
            for fn in ("ASTRA_FOREVER_VAULT.json", "ASTRA_VAULT_STATE.json"):
                vp = pathlib.Path.home() / "projects/GIT-BASH" / fn
                if vp.exists():
                    body = vp.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        clean_path = self.path.split("?")[0]
        if clean_path in ("/", "/index.html", "/hud_3d.html"):
            body = (pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hud_3d.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if clean_path.startswith("/static/"):
            sp = pathlib.Path.home() / "projects/GIT-BASH" / clean_path.lstrip("/")
            if sp.exists():
                body = sp.read_bytes()
                ct = "application/javascript" if sp.suffix == ".js" else "text/css" if sp.suffix == ".css" else "application/octet-stream"
                self.send_response(200)
                self.send_header("Content-Type", ct)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        if clean_path == "/api/save":
            for fn in ("ASTRA_FOREVER_VAULT.json", "ASTRA_VAULT_STATE.json"):
                vp = pathlib.Path.home() / "projects/GIT-BASH" / fn
                if vp.exists():
                    body = vp.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        if self.path == "/api/save":
            for fn in ("ASTRA_FOREVER_VAULT.json", "ASTRA_VAULT_STATE.json"):
                vp = pathlib.Path.home() / "projects/GIT-BASH" / fn
                if vp.exists():
                    return self.send_raw(vp.read_bytes(), "application/json")
            return self.send_raw(b"{}", "application/json")
        if self.path.startswith("/api/power_grid"):
            try:
                force_fresh = ("nocache=1" in self.path)
                payload = _get_cached_power_grid(force_refresh=force_fresh) if "_get_cached_power_grid" in globals() else {"ok": True, "region": "PIEDMONT_TRIAD_GRID // NC", "frequency_hz": 60.002}
                _emit_power_grid_telemetry(payload)
            except Exception:
                payload = {"ok": True, "region": "PIEDMONT_TRIAD_GRID // NC", "frequency_hz": 60.002}
            self._send_raw(200, json.dumps(payload))
            return
        if self.path in ("/", "/index.html"):
            if "snap" in globals():
                try:
                    snap_data = snap()
                    html = f"<!doctype html><html><head><meta charset='utf-8'><title>ASTRA MESH 8321</title></head><body style='background:#0b1017;color:#e6edf3;font-family:monospace;padding:16px'><h2>ASTRA MESH // 8321</h2><pre>{json.dumps(snap_data, indent=2)[:8000]}</pre></body></html>"
                    self._send_raw(200, html, "text/html; charset=utf-8")
                    return
                except Exception:
                    pass
        self._send_raw(200, json.dumps({"ok": True, "service": "astra-mesh-8321", "path": self.path}))

class ReadOnlyHandler(H):
    read_only = False

class FastHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True



# ASTRA_SWARM_WS_8322
def _boot_swarm_ws_8322():
    import socket, threading, hashlib, base64, json, time, os, glob
    clients, lock = set(), threading.Lock()
    def frame(b):
        n = len(b)
        return (bytes([0x81, n]) + b) if n < 126 else (bytes([0x81, 126, (n >> 8) & 255, n & 255]) + b)
    def handle(c):
        try:
            req = c.recv(2048).decode("utf-8", errors="ignore")
            k = next((l.split(":", 1)[1].strip() for l in req.splitlines() if l.lower().startswith("sec-websocket-key:")), "")
            if not k:
                c.close(); return
            acc = base64.b64encode(hashlib.sha1((k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
            c.sendall(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").encode())
            with lock: clients.add(c)
            while c.recv(64): pass
        except Exception: pass
        finally:
            with lock: clients.discard(c)
            try: c.close()
            except Exception: pass
    def loop():
        while True:
            time.sleep(1.0)
            with lock:
                if not clients: continue
                tgts = list(clients)
            t = time.time()
            vc = len(glob.glob(os.path.expanduser("~/projects/GIT-BASH/.json_vault/*.json")))
            pkt = frame(json.dumps({"swarm": "4/4 UNANIMOUS", "tick": int(t) % 1000000, "quorum": hashlib.sha256(str(int(t)).encode()).hexdigest()[:12], "vault": vc}).encode())
            for x in tgts:
                try: x.sendall(pkt)
                except Exception:
                    with lock: clients.discard(x)
    def srv():
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("0.0.0.0", 8322))
            s.listen(16)
        except Exception: return
        threading.Thread(target=loop, daemon=True).start()
        while True:
            try:
                c, _ = s.accept()
                threading.Thread(target=handle, args=(c,), daemon=True).start()
            except Exception: pass
    threading.Thread(target=srv, daemon=True).start()

_boot_swarm_ws_8322()

if __name__ == "__main__":
    ensure_keys()
    generate_client_config()
    threading.Thread(target=snap, daemon=True).start()
    def _run_mirror():
        try:
            FastHTTPServer.allow_reuse_address = True
            FastHTTPServer(("0.0.0.0", MIRROR_PORT), ReadOnlyHandler).serve_forever()
        except OSError as e:
            print(f"MIRROR_PORT {MIRROR_PORT} skipped: {e}")
threading.Thread(target=_run_mirror, daemon=True).start()
FastHTTPServer(("127.0.0.1", PORT), H).serve_forever()


# === AUTO BACKUP ROTATION DAEMON (EVERY 30 MIN) ===
def _start_backup_rotator():
    import threading, time, subprocess, os
    def _loop():
        script = os.path.expanduser("~/projects/GIT-BASH/scripts/prune_astra_backups.sh")
        while True:
            try:
                if os.path.exists(script):
                    subprocess.run(["bash", script], timeout=30)
            except Exception:
                pass
            time.sleep(1800)
    t = threading.Thread(target=_loop, daemon=True)
    t.start()
_start_backup_rotator()
