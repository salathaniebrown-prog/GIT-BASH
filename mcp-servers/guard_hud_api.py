import json, sqlite3, subprocess, pathlib, time, socket
from urllib.parse import urlparse, parse_qs
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DIR = pathlib.Path.home() / "projects/GIT-BASH"
DB_PATH = DIR / "json_vault/forever_memory.db"
VAULT_PY = DIR / "mcp-servers/forever_vault.py"
LAST_PRE_SEAL = 0
PORTS = Array = (8310, 8321, 8323, 8088, 8501)

def port_open(p):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.25)
        return s.connect_ex(("127.0.0.1", p)) == 0

def get_status():
    temp_c = 32.0
    try:
        temp_c = float(json.loads(subprocess.check_output(["termux-battery-status"], timeout=1.5)).get("temperature", 32.0))
    except Exception: pass
    free_mb = 0
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    free_mb = int(line.split()[1]) // 1024
                    break
    except Exception:
        pass

    vault_count, last_hash, hist = 0, "NONE", list()
    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=2)
            row = conn.execute("SELECT sha256 FROM memory_chain ORDER BY seq DESC LIMIT 1").fetchone()
            total = conn.execute("SELECT COUNT(*) FROM memory_chain").fetchone()[0]
            hist = conn.execute("SELECT seq, tag, payload, sha256 FROM memory_chain ORDER BY seq DESC LIMIT 5").fetchall()
            vault_count = total or 0
            last_hash = (row[0] if row and row[0] else "NONE")[:10]
            conn.close()
        except Exception:
            pass

    def alive(pat):
        return subprocess.run(["pgrep", "-f", pat], stdout=subprocess.DEVNULL).returncode == 0

    active_cnt = sum(1 for port in PORTS if port_open(port))
    cone_data = {
        "apex_z": round(1.2 + (active_cnt * 0.45), 2),
        "base_r": round(max(0.4, (free_mb / 512.0)), 2),
        "flux_hz": round(60.0 + (active_cnt * 12.5) - max(0, temp_c - 32.0) * 1.5, 1),
        "phase_deg": int((time.time() * 45) % 360),
        "lock": active_cnt >= 3
    }
    return {
        "conical": cone_data,
        "ram_mb": free_mb, "temp_c": temp_c,
        "ports": {str(p): port_open(p) for p in PORTS},
        "vault_count": vault_count,
        "vault_hash": last_hash,
        "history": [{"seq": r[0], "tag": r[1], "msg": r[2][:40], "hash": r[3][:8]} for r in hist],
        "master": alive("[a]stra_lean_master.py"),
        "forever": alive("[a]stra_forever.sh"),
        "guard": alive("[e]lite_guard_tonight.sh"),
        "crond": alive("^crond$")
    }

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/cellular-ai":
            net_type, rssi, rx_bytes = "CELL/LAN", -65, 0
            try:
                wi = json.loads(subprocess.check_output(["termux-wifi-connectioninfo"], timeout=1.2))
                if wi.get("rssi"):
                    rssi = int(wi.get("rssi", -65))
                    net_type = "HOTSPOT/WIFI"
            except Exception:
                pass
            try:
                ti = json.loads(subprocess.check_output(["termux-telephony-deviceinfo"], timeout=1.2))
                if ti.get("network_type"):
                    net_type = f"CELL-{ti.get('network_type')} ({ti.get('data_state','ON')})"
            except Exception:
                pass
            try:
                for ln in open("/proc/net/dev"):
                    if ":" in ln and not ln.strip().startswith("lo:"):
                        rx_bytes += int(ln.split(":")[1].split()[0])
            except Exception:
                pass
            st = get_status()
            ram_ok = st["ram_mb"] > 450
            temp_ok = st.get("temp_c", 32.0) < 38.5
            sig_score = max(0, min(100, int((rssi + 110) * 1.6)))
            stability = round(min(99.8, (sig_score * 0.55) + (30.0 if ram_ok else 12.0) + (15.0 if temp_ok else 5.0)), 1)
            pred_state = "OPTIMAL_LOCK" if stability >= 78 else ("PRE_BUFFER_SHIELD" if stability >= 55 else "HANDOVER_GUARD")
            global LAST_PRE_SEAL
            pre_sealed = False
            if pred_state != "OPTIMAL_LOCK" and (time.time() - LAST_PRE_SEAL) > 180 and VAULT_PY.exists():
                LAST_PRE_SEAL = time.time()
                pre_sealed = True
                subprocess.run(["python3", str(VAULT_PY), "save", "CELL_PRE_SEAL", f"{pred_state} ({stability}% | {rssi}dBm)"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            out = json.dumps({
                "pre_sealed": pre_sealed,
                "cooldown_s": max(0, int(180 - (time.time() - LAST_PRE_SEAL))) if LAST_PRE_SEAL else 0,
                "link": net_type,
                "rssi_dbm": rssi,
                "stability_pct": stability,
                "horizon_60s": pred_state,
                "rx_mb": round(rx_bytes / 1048576, 1)
            }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
            return
        if parsed.path == "/peer-script":
            pf = DIR / "mcp-servers/astra_peer_join.py"
            data = pf.read_bytes() if pf.exists() else b""
            self.send_response(200)
            self.send_header("Content-Type", "text/x-python")
            self.send_header("Content-Disposition", "attachment; filename=astra_peer_join.py")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(data)
            return
        if parsed.path == "/hotspot":
            pf = DIR / "json_vault/hotspot_peers.json"
            peers = json.loads(pf.read_text()) if pf.exists() else {}
            out = json.dumps({"hotspot_peers": peers, "udp_port": 8329}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
            return
        if parsed.path == "/forge":
            qs = parse_qs(parsed.query)
            spec = qs.get("spec", ["Self-Emissive Telemetry Node"])[0].strip()
            sdir = next(DIR.rglob("static"), DIR / "static")
            existing = sorted(sdir.glob("v26*_forge_*.js"))
            ver = 262 + len(existing)
            fname = f"v{ver}_forge_emissive.js"
            safe_title = spec.replace("\"", "").replace("'", "")[:32].upper()
            top_px = 198 + (len(existing) * 46)
            code = (
                "(function(){"
                f"const d=document.createElement(\"div\");d.id=\"forge-node-{ver}\";"
                f"d.style.cssText=\"position:fixed;top:{top_px}px;left:10px;z-index:99997;background:rgba(0,0,0,0.92);border:1px solid #ffdd66;border-radius:5px;padding:5px 8px;font-family:monospace;font-size:9.5px;color:#e6ffff;background-image:linear-gradient(90deg,rgba(255,0,60,0.04) 1px,transparent 1px);background-size:3px 100%;box-shadow:0 0 16px rgba(255,221,102,0.42),inset 0 0 10px rgba(0,240,255,0.28);width:235px;\";"
                f"d.innerHTML=\"<b>[FORGE v{ver} // OLED+LCD CELESTIAL]</b><br>{safe_title} // ACTIVE\";"
                "document.body.appendChild(d);"
                "})();"
            )
            (sdir / fname).write_text(code)
            for html in DIR.rglob("*.html"):
                ht = html.read_text(errors="ignore")
                if "v260_cluster_sync_panel.js" in ht and fname not in ht:
                    ht = ht.replace("</body>", f"<script src=\"/static/{fname}\"></script>\n</body>")
                    html.write_text(ht)
            if VAULT_PY.exists():
                subprocess.run(["python3", str(VAULT_PY), "save", "SELF_FORGE", f"Synthesized {fname}: {safe_title}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            out = json.dumps({"forged": fname, "version": ver, "spec": safe_title}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
            return
        if parsed.path == "/cluster":
            mesh_log = DIR / "json_vault/ssh_mesh.log"
            mesh_txt = mesh_log.read_text(errors="ignore").strip()[-240:] if mesh_log.exists() else "LOCAL_MASTER_NODE: ONLINE"
            st = get_status()
            payload = {
                "master_node": "ASTRA-LOCAL-01",
                "total_nodes": 30,
                "active_ports": sum(1 for v in st["ports"].values() if v),
                "ram_mb": st["ram_mb"],
                "temp_c": st.get("temp_c", 32.0),
                "mesh_tail": mesh_txt
            }
            out = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
            return
        if parsed.path == "/export-vault":
            jsonl = DIR / "json_vault/forever_chain.jsonl"
            data = jsonl.read_bytes() if jsonl.exists() else b"[]"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Disposition", "attachment; filename=forever_vault_export.jsonl")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(data)
            return
        if parsed.path == "/moe":
            qs = parse_qs(parsed.query)
            q = qs.get("q", [""])[0].strip()
            expert = "SPATIAL_3D" if any(w in q.lower() for w in ("3d","cone","mesh","render")) else ("VAULT_OPS" if any(w in q.lower() for w in ("vault","git","save","seal")) else "MOE_CORE_8310")
            ans = f"[{expert}] Routed: {q} | 8310={port_open(8310)} | RAM={get_status().get('ram_mb')}MB"
            if VAULT_PY.exists() and q:
                subprocess.run(["python3", str(VAULT_PY), "save", "MOE_ROUTE", ans], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            out = json.dumps({"expert": expert, "reply": ans}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
            return
        if parsed.path == "/git-snap":
            subprocess.run(["git", "-C", str(DIR), "add", "-A"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            subprocess.run(["git", "-C", str(DIR), "commit", "-m", f"HUD Git Snap {time.strftime('%Y-%m-%d %H:%M:%S')}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif parsed.path == "/seal" and VAULT_PY.exists():
            qs = parse_qs(parsed.query)
            note = qs.get("note", [""])[0].strip()
            ts = time.strftime("%Y-%m-%d %H:%M:%S")
            msg = f"{note} ({ts})" if note else f"Manual HUD seal at {ts}"
            tag = "HUD_NOTE" if note else "HUD_MANUAL"
            subprocess.run(["python3", str(VAULT_PY), "save", tag, msg], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        body = json.dumps(get_status()).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    ThreadingHTTPServer.allow_reuse_address = True
    ThreadingHTTPServer(("0.0.0.0", 8323), Handler).serve_forever()
