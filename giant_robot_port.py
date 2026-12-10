import pathlib
import json, os, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORTS = {
    "cellular": "http://localhost:8323/cellular-ai",
    "spine": "http://localhost:8080/telemetry",
    "cluster": "http://localhost:8110/status"
}

STATE = {"mode": "AUTO", "manual_gain": 1.0, "rot_speed": 0.015, "pose": "READY"}

def fetch_json(url, timeout=0.6):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception:
        return None

def get_sys_metrics():
    try:
        load1 = round(os.getloadavg()[0], 2)
    except Exception:
        load1 = 0.5
    mem_pct = 50.0
    try:
        with open("/proc/meminfo") as f:
            info = {l.split(":")[0]: int(l.split()[1]) for l in f if ":" in l}
        mem_pct = round((1 - info["MemAvailable"] / info["MemTotal"]) * 100, 1)
    except Exception:
        pass
    return {"cpu_load": load1, "ram_pct": mem_pct}

def build_telemetry():
    cell = fetch_json(PORTS["cellular"]) or {"link": "OFFLINE", "rssi_dbm": -120, "stability_pct": 0, "horizon_60s": "FAULT", "rx_mb": 0}
    spine = fetch_json(PORTS["spine"]) or {"mflops": 0, "status": "STANDBY"}
    cluster = fetch_json(PORTS["cluster"]) or {"velocity": 0, "nodes": 30}
    sysm = get_sys_metrics()

    stab = cell.get("stability_pct", 0)
    base_gain = round(stab / 50.0, 2)
    eff_gain = round(base_gain * STATE["manual_gain"] * (1.5 if STATE["mode"] == "OVERDRIVE" else 1.0), 2)

    return {
        "source_port": 8323,
        "robot_port": 8324,
        "cellular": cell,
        "spine_8080": spine,
        "cluster_8110": cluster,
        "system": sysm,
        "control": STATE,
        "actuator_gain": eff_gain,
        "limbs": {
            "core_reactor": stab,
            "left_arm_drive": min(100, round(eff_gain * 45, 1)),
            "right_arm_drive": min(100, round(sysm["ram_pct"], 1)),
            "legs_stabilizer": 100 if STATE["mode"] == "LOCK" else stab
        }
    }

HTML_UI = """<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D GIANT VIRTUAL ROBOT // 8324</title>
<script src="/static/three.min.js"></script>
<style>
  body { margin:0; background:#030710; color:#00f0ff; font-family:monospace; overflow-x:hidden; }
  header { padding:8px; background:#081224; border-bottom:1px solid #00f0ff; text-align:center; font-weight:bold; font-size:13px; }
  #viewport { width:100vw; height:52vh; display:block; }
  .panel { max-width:460px; margin:8px auto; padding:10px; background:rgba(0,240,255,0.06); border:1px solid #00f0ff; border-radius:6px; font-size:11px; }
  .row { display:flex; justify-content:space-between; align-items:center; margin-top:6px; gap:6px; }
  button { background:#091d36; color:#00f0ff; border:1px solid #00f0ff; padding:5px 10px; font-family:monospace; cursor:pointer; border-radius:4px; }
  button.active { background:#00f0ff; color:#030710; font-weight:bold; }
  input[type=range] { width:55%; accent-color:#00f0ff; }
</style>
</head>
<body>
<header>3D GIANT VIRTUAL ROBOT // MULTI-PORT FUSION (8323 &rarr; 8324)</header>
<div id="viewport"></div>

<div class="panel" id="hud">FUSING TELEMETRY STREAMS...</div>

<div class="panel">
  <div><b>INTERACTIVE ROBOT OVERRIDE</b></div>
  <div class="row">
    <span>GAIN MULTIPLIER: <b id="gval">1.0x</b></span>
    <input type="range" id="gain" min="0.2" max="3.0" step="0.1" value="1.0" oninput="pushCmd()">
  </div>
  <div class="row">
    <span>SPIN SPEED: <b id="sval">0.015</b></span>
    <input type="range" id="spin" min="0" max="0.08" step="0.005" value="0.015" oninput="pushCmd()">
  </div>
  <div class="row">
    <button id="m-AUTO" class="active" onclick="setMode('AUTO')">AUTO</button>
    <button id="m-OVERDRIVE" onclick="setMode('OVERDRIVE')">OVERDRIVE</button>
    <button id="m-LOCK" onclick="setMode('LOCK')">LOCK</button>
  </div>
</div>

<script>
let tel = { actuator_gain:1, control:{rot_speed:0.015, mode:'AUTO'}, limbs:{core_reactor:80} };
const box = document.getElementById('viewport');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, box.clientWidth / box.clientHeight, 0.1, 100);
camera.position.set(0, 1.2, 6.2);
const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
renderer.setSize(box.clientWidth, box.clientHeight);
box.appendChild(renderer.domElement);

const wireMat = new THREE.MeshBasicMaterial({ color:0x00f0ff, wireframe:true });
const coreMat = new THREE.MeshBasicMaterial({ color:0x00ff88 });
const robot = new THREE.Group();

const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.7), wireMat); head.position.y = 2.05;
const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.74), coreMat); visor.position.y = 2.08;
const torso = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.7, 1.0), wireMat); torso.position.y = 0.8;
const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), coreMat); core.position.set(0, 0.85, 0.45);
const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.5), wireMat); lArm.position.set(-1.15, 0.8, 0);
const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.5), wireMat); rArm.position.set(1.15, 0.8, 0);
const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.6, 0.6), wireMat); lLeg.position.set(-0.45, -0.95, 0);
const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.6, 0.6), wireMat); rLeg.position.set(0.45, -0.95, 0);

robot.add(head, visor, torso, core, lArm, rArm, lLeg, rLeg);
scene.add(robot);

let t = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.05;
  const g = tel.actuator_gain || 1;
  robot.rotation.y += (tel.control?.rot_speed ?? 0.015);
  core.rotation.y -= 0.04 * g;
  const s = 1 + Math.sin(t * g) * 0.12;
  core.scale.set(s, s, s);
  if (tel.control?.mode !== 'LOCK') {
    lArm.rotation.x = Math.sin(t) * 0.25 * g;
    rArm.rotation.x = -Math.sin(t) * 0.25 * g;
  } else {
    lArm.rotation.x = 0; rArm.rotation.x = 0;
  }
  renderer.render(scene, camera);
}
animate();

function setMode(m) {
  ['AUTO','OVERDRIVE','LOCK'].forEach(x => document.getElementById('m-'+x).classList.toggle('active', x===m));
  pushCmd(m);
}

async function pushCmd(forcedMode) {
  const manual_gain = parseFloat(document.getElementById('gain').value);
  const rot_speed = parseFloat(document.getElementById('spin').value);
  document.getElementById('gval').textContent = manual_gain.toFixed(1) + 'x';
  document.getElementById('sval').textContent = rot_speed.toFixed(3);
  const body = { manual_gain, rot_speed };
  if (forcedMode) body.mode = forcedMode;
  await fetch('/robot-command', { method:'POST', body: JSON.stringify(body) });
}

const es = new EventSource('/robot-stream');
es.onmessage = (ev) => {
  tel = JSON.parse(ev.data);
  const stab = tel.limbs.core_reactor;
  coreMat.color.setHex(stab >= 78 ? 0x00ff88 : (stab >= 55 ? 0xffdd66 : 0xff4466));
  document.getElementById('hud').innerHTML =
    `<b>8323 CELL:</b> ${tel.cellular.link} (${tel.cellular.rssi_dbm} dBm) | <b>STAB:</b> ${stab}% (${tel.cellular.horizon_60s})<br>` +
    `<b>SYS FUSION:</b> CPU ${tel.system.cpu_load} | RAM ${tel.system.ram_pct}% | <b>NODES:</b> ${tel.cluster_8110.nodes}<br>` +
    `<b>ACTUATOR GAIN:</b> ${tel.actuator_gain}x | <b>MODE:</b> ${tel.control.mode} | <b>RX:</b> ${tel.cellular.rx_mb} MB`;
};
</script>
</body>
</html>"""

class RobotHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/static/three.min.js":
            js = (pathlib.Path(__file__).resolve().parent / "static/three.min.js").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.end_headers()
            self.wfile.write(js)
            return
        if self.path == "/robot-telemetry":
            payload = json.dumps(build_telemetry()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
        elif self.path == "/robot-stream":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            try:
                while True:
                    msg = f"data: {json.dumps(build_telemetry())}\n\n".encode("utf-8")
                    self.wfile.write(msg)
                    self.wfile.flush()
                    time.sleep(1.5)
            except Exception:
                pass
        else:
            body = HTML_UI.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path == "/robot-command":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length).decode("utf-8") if length else "{}"
            try:
                cmd = json.loads(raw)
                for k in ("mode", "manual_gain", "rot_speed", "pose"):
                    if k in cmd:
                        STATE[k] = cmd[k]
            except Exception:
                pass
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"ok": True, "control": STATE}).encode("utf-8"))

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    print("3D Giant Virtual Robot active on http://localhost:8324 (bridging 8323 + system/cluster)")
    ThreadingHTTPServer(("0.0.0.0", 8324), RobotHandler).serve_forever()
