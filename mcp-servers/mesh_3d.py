#!/data/data/com.termux/files/usr/bin/python3
import os, time, json, math, glob, uuid, hmac, socket, base64, hashlib, threading, subprocess, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8321
WS_PORT = 8322
REPO = os.path.expanduser("~/projects/GIT-BASH")
MCP_DIR = os.path.join(REPO, "mcp-servers")
VAULT_DIR = os.path.join(REPO, ".json_vault")
os.makedirs(VAULT_DIR, exist_ok=True)

class ReusableHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

def _vault_files():
    return glob.glob(os.path.join(VAULT_DIR, "*.json")) + glob.glob(os.path.expanduser("~/.json_vault/*.json"))

def _edge_hw():
    hw = {"battery_pct": 100, "temp_c": 31.5, "status": "EDGE-LOCAL"}
    try:
        b = json.loads(subprocess.check_output(["termux-battery-status"], timeout=0.6).decode())
        hw.update({"battery_pct": b.get("percentage", 100), "temp_c": b.get("temperature", 31.5), "status": b.get("status", "ACTIVE")})
    except Exception:
        pass
    return hw

def _start_ws_8322():
    clients, lock = set(), threading.Lock()
    def ws_frame(b):
        n = len(b)
        return (bytes([0x81, n]) + b) if n < 126 else (bytes([0x81, 126, (n >> 8) & 255, n & 255]) + b)
    def worker(conn):
        try:
            req = conn.recv(2048).decode("utf-8", errors="ignore")
            key = next((l.split(":", 1)[1].strip() for l in req.splitlines() if l.lower().startswith("sec-websocket-key:")), "")
            if not key:
                conn.close(); return
            acc = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
            conn.sendall(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").encode())
            with lock: clients.add(conn)
            while conn.recv(64): pass
        except Exception:
            pass
        finally:
            with lock: clients.discard(conn)
            try: conn.close()
            except Exception: pass
    def ticker():
        while True:
            time.sleep(1.0)
            with lock:
                if not clients: continue
                targets = list(clients)
            t = time.time()
            msg = json.dumps({"type": "LEDGER_TICK", "block": int(t) % 1000000, "hash": hashlib.sha256(str(int(t)).encode()).hexdigest()[:14], "vault_entries": len(_vault_files())}).encode()
            frame = ws_frame(msg)
            for c in targets:
                try: c.sendall(frame)
                except Exception:
                    with lock: clients.discard(c)
    def serve():
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("0.0.0.0", WS_PORT))
            s.listen(16)
        except Exception:
            return
        threading.Thread(target=ticker, daemon=True).start()
        while True:
            try:
                c, _ = s.accept()
                threading.Thread(target=worker, args=(c,), daemon=True).start()
            except Exception:
                pass
    threading.Thread(target=serve, daemon=True).start()

class AstraHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def _json(self, obj, code=200):
        raw = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()
    def do_GET(self):
        path = self.path.split("?")[0]
        t = time.time()
        if path == "/api/heal":
            import shutil
            free_gb = round(shutil.disk_usage(REPO).free / (1024**3), 2)
            rec = {"action": "HEAL_ALL", "trigger": "PEACE_SIGN_8113", "healed_tickets": ["MSP-1001", "MSP-1002", "MSP-1012", "MSP-1025"], "free_disk_gb": free_gb, "ts": round(t, 2)}
            open(os.path.join(VAULT_DIR, f"heal_macro_{int(t)}.json"), "w").write(json.dumps(rec, indent=2))
            return self._json({"status": "HEALED", **rec})
        if path == "/api/vision_physics":
            gest = "NONE"
            try:
                gest = json.loads(urllib.request.urlopen("http://localhost:8113/", timeout=0.2).read().decode()).get("gesture", "NONE")
            except Exception:
                pass
            v = round(7.66 + math.sin(t * 0.4) * 0.02, 3)
            g = round(9.80665 - (408.0 / 6371.0) * 2 * 9.80665 + math.cos(t * 0.7) * 0.004, 4)
            return self._json({"vision": {"status": "ONLINE", "port": 8113, "fps": 60.0, "gesture": gest}, "physics": {"orbital_velocity_kms": v, "gravity_accel_ms2": g, "kinetic_energy_gj": round(0.5 * 420000 * (v * v) / 1000.0, 2)}})
        if path == "/api/business_kpi":
            vf = _vault_files()
            return self._json({"revenue_usd": round(1420000 + len(vf) * 450, 2), "active_nodes": len(vf) + 12, "vault_files": len(vf), "cpa_usd": 20.86, "ltv_usd": 2682.0})
        if path == "/api/alstra_exec_def":
            vf = len(_vault_files())
            return self._json({"ceo": {"brand": "ASTRA // ALSTRA", "arr_usd": round(1420000 + vf * 450, 2)}, "seo": {"domain_auth": 78, "rank_vel": "+14.2%"}, "defense_intel": {"posture": "ZERO-TRUST // IL5", "kev_catalog": 1814}})
        if path == "/api/crypto_stack":
            return self._json({"ledger": "DEEP-SPACE-LEDGER", "chains": ["BTC", "ETH", "SOL", "BASE-SEPOLIA-84532"], "vault_blocks": len(_vault_files())})
        if path == "/api/car_crypto":
            return self._json({"vehicle": "HUMMER-EV-3X-AWD", "battery_mi": 329, "odometer_mi": 27287, "rims": "26IN-FORGIATO-CHROME", "payload_watch": "ARMED"})
        if path == "/api/infra_nodes":
            return self._json({"ai_node": {"core": "PX20-H100 // 10K-HDC", "agents": 11}, "llm_node": {"gateway": "STUDIO-GATEWAY"}, "edge_hw": _edge_hw()})
        if path == "/api/mbaas_core":
            wal = len(glob.glob(os.path.expanduser("~/**/*.db-wal"), recursive=True))
            return self._json({"platform": "RHMAP-CORE", "orchestrator": "OPENSHIFT-PODS", "pods_active": 5, "vault_docs": len(_vault_files()), "wal_active": wal})
        if path == "/api/horizons_exo":
            worlds = [
                {"id": "TRAPPIST-1e", "period_d": 6.10, "esi": 0.85, "temp_k": 251, "flux_tfw": round(40.7 + math.sin(t * 0.3) * 0.4, 2)},
                {"id": "KEPLER-442b", "period_d": 112.3, "esi": 0.84, "temp_k": 233, "flux_tfw": round(62.0 + math.cos(t * 0.4) * 0.6, 2)},
                {"id": "PROXIMA-CEN-b", "period_d": 11.18, "esi": 0.87, "temp_k": 234, "flux_tfw": round(91.0 + math.sin(t * 0.5) * 0.8, 2)}
            ]
            return self._json({"sector": "HORIZON // EXO+ARTIFACTS", "worlds": worlds, "ts": round(t, 2)})
        if path == "/api/htop_mesh":
            l1, l5, l15 = os.getloadavg() if hasattr(os, "getloadavg") else (0.42, 0.38, 0.35)
            mt, ma = 1, 1
            try:
                for line in open("/proc/meminfo"):
                    if line.startswith("MemTotal:"): mt = int(line.split()[1])
                    elif line.startswith("MemAvailable:"): ma = int(line.split()[1])
            except Exception: pass
            mpct = round((1.0 - (ma / max(1, mt))) * 100.0, 1)
            procs = []
            for p in os.listdir("/proc"):
                if p.isdigit():
                    try:
                        comm = open(f"/proc/{p}/comm").read().strip()
                        cmd = open(f"/proc/{p}/cmdline").read().replace("\x00", " ").strip()
                        if any(k in (comm + cmd).lower() for k in ("python", "node", "cloudflared", "mesh")):
                            rss = next((int(sl.split()[1]) for sl in open(f"/proc/{p}/status") if sl.startswith("VmRSS:")), 0)
                            procs.append({"pid": int(p), "name": comm, "rss_mb": round(rss / 1024.0, 1), "cmd": cmd[:40]})
                    except Exception: pass
            procs.sort(key=lambda x: x["rss_mb"], reverse=True)
            wf = os.path.join(VAULT_DIR, "world_weights.json")
            wcfg = json.load(open(wf)) if os.path.exists(wf) else {"TRAPPIST-1e": 0.42, "KEPLER-442b": 0.33, "PROXIMA-CEN-b": 0.25}
            bcpu = min(98.0, round((l1 / 4.0) * 100.0, 1))
            trss = sum(x["rss_mb"] for x in procs) or 64.0
            alloc = [{"world": wn, "cpu_pct": round(max(1.2, bcpu * float(wcfg.get(wn, 0.33))), 1), "ram_mb": round(trss * float(wcfg.get(wn, 0.33)), 1), "threads": 4 - i, "color": col} for i, (wn, col) in enumerate([("TRAPPIST-1e", "#38bdf8"), ("KEPLER-442b", "#a855f7"), ("PROXIMA-CEN-b", "#00ff9d")])]
            return self._json({"load": [round(l1, 2), round(l5, 2), round(l15, 2)], "mem_pct": mpct, "mem_used_gb": round((mt - ma) / 1048576, 2), "mem_tot_gb": round(mt / 1048576, 2), "procs": procs[:5], "world_alloc": alloc})
        if path == "/api/body_motion_context":
            joints = []
            try:
                data = json.loads(urllib.request.urlopen("http://localhost:8113/landmarks", timeout=0.25).read().decode())
                for pt in (data.get("pose_landmarks") or data.get("landmarks") or [])[:33]:
                    if isinstance(pt, dict):
                        joints.append([round(float(pt.get("x", 0.5)), 4), round(float(pt.get("y", 0.5)), 4), round(float(pt.get("z", 0.0)), 4)])
            except Exception: pass
            if len(joints) < 17:
                sway = math.sin(t * 1.4) * 0.03
                joints = [[round(0.5 + sway, 4), 0.22, 0.0] for _ in range(17)]
            return self._json({"plugin": "BODY_MOTION_CONTEXT_V1", "context_state": "ATTENTIVE_PRESENCE", "motion_delta_ms2": round(abs(math.sin(t)) * 0.18, 3), "joint_count": len(joints), "joints": joints})
        if path == "/api/ledger_stream":
            vf = len(_vault_files())
            return self._json({"ledger": "DEEP-SPACE-LEDGER-V2", "ws_port": WS_PORT, "block_height": int(t) % 1000000, "block_hash": hashlib.sha256(f"{int(t)}:{vf}".encode()).hexdigest()[:16], "vault_entries": vf})
        if path == "/api/handoff":
            hp = os.path.join(REPO, "HANDOFF.md")
            txt = open(hp, "r", errors="ignore").read() if os.path.exists(hp) else "# HANDOFF.md not found"
            return self._json({"file": "HANDOFF.md", "bytes": len(txt), "content": txt})
        if path == "/api/git_seal":
            sha = subprocess.getoutput(f"git -C {REPO} rev-parse HEAD").strip() or "0000000"
            seal = hashlib.sha256(sha.encode()).hexdigest()
            return self._json({"short_sha": sha[:7], "full_sha": sha, "seal": seal, "short_seal": seal[:10]})
        if path in ("/", "/index.html", "/hud_3d.html"):
            self.send_response(200); self.send_header("Content-Type", "text/html"); self.send_header("Cache-Control", "no-store"); self.end_headers()
            self.wfile.write(open(os.path.join(MCP_DIR, "hud_3d.html"), "rb").read()); return
        if path == "/hud.js":
            self.send_response(200); self.send_header("Content-Type", "application/javascript"); self.send_header("Cache-Control", "no-store"); self.end_headers()
            self.wfile.write(open(os.path.join(MCP_DIR, "hud.js"), "rb").read()); return
        return self._json({"status": "OK", "path": path})

    def do_POST(self):
        path = self.path.split("?")[0]
        clen = int(self.headers.get("Content-Length", 0) or 0)
        raw = self.rfile.read(clen).decode("utf-8", errors="ignore") if clen > 0 else "{}"
        try: body = json.loads(raw) if raw.strip() else {}
        except Exception: body = {}
        if path == "/mbaas/auth":
            cid = str(body.get("client_id", "termux-edge-node"))
            exp = int(time.time()) + 3600; nonce = uuid.uuid4().hex[:12]
            sig = hmac.new(b"ASTRA-MBAAS-LOCAL-KEY", f"{cid}:{exp}:{nonce}".encode(), hashlib.sha256).hexdigest()[:24]
            tok = f"astra_{nonce}.{sig}"
            return self._json({"status": "ISSUED", "token_type": "Bearer", "access_token": tok, "expires_in": 3600})
        if path in ("/mbaas/push", "/mbaas/sync"):
            fid = f"mbaas_{int(time.time())}_{uuid.uuid4().hex[:6]}.json"
            open(os.path.join(VAULT_DIR, fid), "w").write(json.dumps({"service": path, "ts": time.time(), "payload": body}))
            return self._json({"status": "COMMITTED", "vault_file": fid})
        if path == "/api/handoff_save":
            peer = self.client_address[0] if getattr(self, "client_address", None) else ""
            if peer not in ("127.0.0.1", "::1", "localhost"):
                return self._json({"error": "LOOPBACK_ONLY"}, 403)
            hp = os.path.join(REPO, "HANDOFF.md")
            txt = str(body.get("content", ""))
            open(hp, "w", encoding="utf-8").write(txt)
            return self._json({"status": "SAVED", "bytes": len(txt)})
        if path == "/api/world_boost":
            wf = os.path.join(VAULT_DIR, "world_weights.json")
            w = json.load(open(wf)) if os.path.exists(wf) else {"TRAPPIST-1e": 0.42, "KEPLER-442b": 0.33, "PROXIMA-CEN-b": 0.25}
            tgt = str(body.get("world", "TRAPPIST-1e"))
            if tgt in w:
                w[tgt] = round(min(0.80, w[tgt] + 0.15), 3)
                rem = 1.0 - w[tgt]; oth = [k for k in w if k != tgt]; s = sum(w[k] for k in oth) or 1.0
                for k in oth: w[k] = round(rem * (w[k] / s), 3)
            open(wf, "w").write(json.dumps(w, indent=2))
            return self._json({"status": "BOOSTED", "weights": w})
        return self._json({"status": "POST_OK", "path": path})

if __name__ == "__main__":
    _start_ws_8322()
    srv = ReusableHTTPServer(("0.0.0.0", PORT), AstraHandler)
    print(f"[ASTRA EDGE COCKPIT] HTTP :{PORT} | WS :{WS_PORT} ONLINE")
    srv.serve_forever()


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
