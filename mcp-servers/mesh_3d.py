import json, os, socket, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from telemetry_spine import BASE, STATE, ROOTS, build_manifest, sync_email
from orbit_persist import load_orbit, save_orbit
from context_ledger import record_ledger
from ed25519_signer import ensure_keys, verify_payload

SNAP = BASE / "mesh_snapshot.json"
SAT_FILE = BASE / "sat_proof_pulse.json"
PORT = int(os.getenv("MESH_HUD_PORT", "8320"))
LOCKED = {
    STATE.resolve(), SNAP.resolve(),
    (BASE / "manifest_telemetry.json").resolve(),
    (BASE / "orbit_camera_state.json").resolve(),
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
            if "node_modules" in p.parts or ".git" in p.parts or ".json_vault" in p.parts: continue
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
    res = {"online": on, "total": len(nodes), "nodes": nodes, "jsons": jsons, "manifest": manifest, "sat": sat, "orbit": load_orbit()}
    res["ledger"] = record_ledger(res)
    SNAP.write_text(json.dumps(res, indent=2))
    return res

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def send_raw(self, data: bytes, ct: str):
        self.send_response(200)
        self.send_header("Content-Type", ct)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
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
        if self.path == "/api/mesh3d": return self.send_raw(json.dumps(snap()).encode(), "application/json")
        if self.path == "/hud.css": return self.send_raw((BASE / "hud.css").read_bytes(), "text/css; charset=utf-8")
        if self.path == "/hud.js": return self.send_raw((BASE / "hud.js").read_bytes(), "application/javascript; charset=utf-8")
        self.send_raw((BASE / "hud_3d.html").read_bytes(), "text/html; charset=utf-8")
    def do_POST(self):
        req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        if self.path == "/api/verify_proof": return self.send_raw(json.dumps(verify_payload(req)).encode(), "application/json")
        if self.path == "/api/orbit": return self.send_raw(json.dumps(save_orbit(req)).encode(), "application/json")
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

if __name__ == "__main__":
    ensure_keys()
    snap()
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
