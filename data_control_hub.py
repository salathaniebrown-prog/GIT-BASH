import gc, json, math, os, pathlib, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = pathlib.Path.home() / "projects/GIT-BASH"
DB_PATH = BASE / "telemetry_control.db"

STATS = {k: {"n": 0, "mean": 0.0, "m2": 0.0} for k in ("stab", "flux", "force", "ram")}

CTRL = {
    "recording": True, "interval_sec": 5.0, "ports": tuple((8321, 8323, 8501)),
    "samples_saved": 0, "ai_state": "CALIBRATING",
    "predicted_stab_60s": 0.0, "predicted_force_15s": 18.0, "force_slope_mns": 0.0, "force_spike_risk": False, "z_scores": {},
    "bottlenecks": {"fd_count": 0, "swap_used_pct": 0.0, "avail_mb": 0, "status": "CLEAR"},
    "last_snapshot": {}
}

def check_bottlenecks():
    fd_cnt = 0
    try:
        fd_cnt = len(os.listdir("/proc/self/fd"))
    except Exception:
        pass
    avail_mb, swap_pct = 0, 0.0
    try:
        m = {}
        with open("/proc/meminfo") as f:
            for line in f:
                parts = line.split()
                if len(parts) >= 2:
                    m[parts[0].rstrip(":")] = float(parts[1])
        avail_mb = int(m.get("MemAvailable", 0)) // 1024
        st = m.get("SwapTotal", 0.0)
        if st > 0:
            swap_pct = round(((st - m.get("SwapFree", 0.0)) / st) * 100.0, 1)
    except Exception:
        pass
    status = "RAM_CRITICAL" if avail_mb < 250 else ("SWAP_THRASH" if swap_pct > 75.0 else ("FD_HIGH" if fd_cnt > 120 else "CLEAR"))
    CTRL["bottlenecks"] = {"fd_count": fd_cnt, "swap_used_pct": swap_pct, "avail_mb": avail_mb, "status": status}
    return status


def remediate_bottlenecks(manual=False):
    gc.collect()
    try:
        urllib.request.urlopen("http://127.0.0", timeout=0.5).close()
    except Exception:
        pass
    try:
        con = sqlite3.connect(DB_PATH)
        con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 400)")
        con.commit()
        con.close()
    except Exception:
        pass
    if CTRL["interval_sec"] < 15.0:
        CTRL["interval_sec"] = 15.0
    CTRL["heal_count"] = int(CTRL.get("heal_count", 0)) + 1
    CTRL["last_heal_ts"] = round(time.time(), 1)
    if manual:
        check_bottlenecks()


REG = {"sx": 0.0, "sy": 0.0, "sxx": 0.0, "sxy": 0.0, "sw": 0.0, "t0": time.time(), "w1": 0.0, "w0": 18.0}

def update_force_regression(force_val):
    dt = max(0.1, time.time() - REG["t0"])
    g = 0.85
    REG["sw"] = REG["sw"] * g + 1.0
    REG["sx"] = REG["sx"] * g + dt
    REG["sy"] = REG["sy"] * g + force_val
    REG["sxx"] = REG["sxx"] * g + dt * dt
    REG["sxy"] = REG["sxy"] * g + dt * force_val
    denom = REG["sw"] * REG["sxx"] - REG["sx"] * REG["sx"]
    if abs(denom) > 1e-6 and REG["sw"] > 1.8:
        w1 = (REG["sw"] * REG["sxy"] - REG["sx"] * REG["sy"]) / denom
        w0 = (REG["sy"] - w1 * REG["sx"]) / REG["sw"]
    else:
        w1, w0 = 0.0, force_val
    REG["w1"], REG["w0"] = round(w1, 4), round(w0, 2)
    pred_15s = round(max(0.0, min(80.0, w0 + w1 * (dt + 15.0))), 2)
    return pred_15s, round(w1, 4)

def update_welford(key, x):
    s = STATS[key]
    s["n"] += 1
    delta = x - s["mean"]
    s["mean"] += delta / s["n"]
    s["m2"] += delta * (x - s["mean"])
    std = math.sqrt(s["m2"] / s["n"]) if s["n"] > 1 else 1.0
    return round((x - s["mean"]) / max(0.01, std), 2)

def init_db():
    con = sqlite3.connect(DB_PATH)
    con.execute("CREATE TABLE IF NOT EXISTS frames (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, port INTEGER, features TEXT, payload TEXT)")
    con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 1200)")
    con.commit(); con.close()

def fetch_port(port):
    for path in ("/cellular-ai", "/neuro-telemetry", "/api/status", "/"):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=0.6) as r:
                raw = r.read().decode(errors="ignore")
                if raw.strip().startswith("{"):
                    return json.loads(raw)
        except Exception:
            continue
    return None

def ml_workflow_loop():
    init_db()
    tick = 0
    prev_stab = 80.0
    while True:
        b_stat = check_bottlenecks()
        if b_stat != "CLEAR":
            remediate_bottlenecks(manual=False)

        if CTRL["recording"]:
            con = sqlite3.connect(DB_PATH)
            snap = {}
            for p in CTRL["ports"]:
                d = fetch_port(p)
                if d:
                    snap[str(p)] = d
            c83 = snap.get("8323") or {}
            conical = c83.get("conical") if isinstance(c83.get("conical"), dict) else {}
            stab = float(c83.get("stability_pct", prev_stab))
            flux = float(conical.get("flux_hz", 122.5))
            force = float(c83.get("tip_force_mn", 18.0))
            ram = float(c83.get("ram_pct", 65.0))

            zs = {
                "stab": update_welford("stab", stab),
                "flux": update_welford("flux", flux),
                "force": update_welford("force", force),
                "ram": update_welford("ram", ram)
            }
            vel = stab - prev_stab
            prev_stab = stab
            pred_60s = round(max(0.0, min(100.0, stab + vel * 3.0)), 1)
            max_z = max(abs(v) for v in zs.values())
            pred_f15, f_slope = update_force_regression(force)
            spike_risk = pred_f15 >= 24.0
            ai_state = b_stat if b_stat != "CLEAR" else ("FORCE_SPIKE_WARN" if spike_risk else ("ANOMALY_DRIFT" if max_z > 2.5 else "OPTIMAL_FLOW"))

            CTRL.update({
                "ai_state": ai_state, "predicted_stab_60s": pred_60s, "predicted_force_15s": pred_f15, "force_slope_mns": f_slope, "force_spike_risk": spike_risk,
                "z_scores": zs, "last_snapshot": snap
            })

            feat = tuple((stab, flux, force, ram, pred_60s, pred_f15, f_slope, max_z, 1 if ai_state == "OPTIMAL_FLOW" else 0))
            if snap:
                con.execute("INSERT INTO frames (ts, port, features, payload) VALUES (?, ?, ?, ?)", (time.time(), 8323, json.dumps(feat), json.dumps(snap)))
                CTRL["samples_saved"] += 1
            if tick % 20 == 0:
                con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 1200)")
            con.commit(); con.close()
        tick += 1
        if tick % 3 == 0:
            gc.collect()
        time.sleep(max(2.0, float(CTRL["interval_sec"])))

HTML = """<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASTRA ENTERPRISE ML & BOTTLENECKS // 8325</title>
<style>
body{margin:0;background:#02060c;color:#6ef7ff;font-family:monospace;padding:12px}
.box{max-width:460px;margin:auto;background:#04101e;border:1px solid #00f0ff;border-radius:10px;padding:12px}
.row{display:flex;justify-content:space-between;align-items:center;margin:6px 0;font-size:12px}
button,a{background:#07192b;color:#6ef7ff;border:1px solid #00f0ff;border-radius:6px;padding:4px 8px;font-family:monospace;font-size:11px;cursor:pointer;text-decoration:none}
button.on{background:#00ffaa;color:#02060c;font-weight:bold;border-color:#00ffaa}
pre{background:#020812;border:1px solid #0a2a42;padding:8px;border-radius:6px;font-size:10px;max-height:210px;overflow:auto;color:#a8f9ff}
</style></head><body>
<div class="box">
  <div class="row"><b style="color:#00ffaa;font-size:13px">ASTRA ENTERPRISE ML // 8325</b><span id="cnt">0</span></div>
  <div class="row"><span>AI STATE: <b id="ais" style="color:#00ffaa">--</b></span><span>60s STAB: <b id="prd">--</b>% | 15s FRC: <b id="pfr">--</b>mN</span></div>
  <div class="row"><span>BOTTLENECK: <b id="bnk">--</b></span><span>AVAIL: <b id="avl">--</b>MB</span></div>
  <div class="row"><span>Z-DRIFT: <b id="zsc">--</b></span></div>
  <div class="row">
    <button id="recBtn" class="on" onclick="cmd('rec='+(rec?0:1))">REC: ON</button>
    <button onclick="cmd('sec=3')">3s</button>
    <button onclick="cmd('sec=8')">8s</button>
    <button onclick="cmd('sec=15')">15s</button>
    <button style="border-color:#ffbb44;color:#ffbb44" onclick="cmd('heal=1')">HEAL NOW</button>
    <a href="/ml-export">ML JSONL</a>
  </div>
  <pre id="out">Syncing enterprise pipeline...</pre>
</div>
<script>
let rec=true;
function cmd(q){fetch('/ctrl?'+q).then(sync)}
async function sync(){
  const d=await (await fetch('/state')).json();
  rec=d.recording; recBtn.textContent=rec?'REC: ON':'PAUSED'; recBtn.className=rec?'on':'';
  cnt.textContent=d.samples_saved+' vecs ('+d.interval_sec+'s)';
  ais.textContent=d.ai_state; ais.style.color=d.ai_state==='OPTIMAL_FLOW'?'#00ffaa':'#ffbb44';
  prd.textContent=d.predicted_stab_60s; pfr.textContent=d.predicted_force_15s; pfr.style.color=d.force_spike_risk?"#ff4466":"#00ffaa"; zsc.textContent=JSON.stringify(d.z_scores);
  if(d.bottlenecks){
    bnk.textContent=d.bottlenecks.status+' (FD:'+d.bottlenecks.fd_count+' SWP:'+d.bottlenecks.swap_used_pct+'%)';
    bnk.style.color=d.bottlenecks.status==='CLEAR'?'#00ffaa':'#ff4466';
    avl.textContent=d.bottlenecks.avail_mb;
  }
  out.textContent=JSON.stringify(d.last_snapshot,null,2);
}
setInterval(sync,3500); sync();
</script></body></html>"""

class ReusableHTTP(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_data(self, ctype, raw, fname=None):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        if fname:
            self.send_header("Content-Disposition", f'attachment; filename="{fname}"')
        self.end_headers()
        try: self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError): pass

    def do_GET(self):
        if self.path.startswith("/state"):
            self.send_data("application/json", json.dumps(CTRL).encode())
        elif self.path.startswith("/ctrl"):
            if "heal=1" in self.path:
                remediate_bottlenecks(manual=True)
            if "rec=" in self.path:
                CTRL["recording"] = self.path.split("rec=").pop().split("&").pop(0) == "1"
            if "sec=" in self.path:
                try: CTRL["interval_sec"] = max(2.0, min(60.0, float(self.path.split("sec=").pop().split("&").pop(0))))
                except Exception: pass
            self.send_data("text/plain", b"OK")
        elif self.path.startswith("/ml-export"):
            con = sqlite3.connect(DB_PATH)
            rows = con.execute("SELECT ts, port, features FROM frames ORDER BY id DESC LIMIT 500").fetchall()
            con.close()
            lines = "\n".join(json.dumps({"ts": r[0], "features": json.loads(r[2])}) for r in rows)
            self.send_data("application/x-ndjson", lines.encode(), "astra_ml_vectors.jsonl")
        else:
            self.send_data("text/html", HTML.encode())

threading.Thread(target=ml_workflow_loop, daemon=True).start()
ReusableHTTP(("0.0.0.0", 8325), Handler).serve_forever()
