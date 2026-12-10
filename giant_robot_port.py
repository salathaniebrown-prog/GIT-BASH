import json, os, socket, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STATE = {
    "link": "OFFLINE", "rssi_dbm": -90, "stability_pct": 0.0,
    "horizon_60s": "SCANNING", "rx_mb": 0.0,
    "port_8080_up": False, "active_nodes": 0,
    "cpu_pct": 0.0, "ram_pct": 0.0, "fusion_score": 0.0,
    "core_energy": 0.0, "servo_torque": 0.0, "rot_speed": 0.015,
    "stance": "GUARD", "manual_gain": 1.0
}


NEURO_STATE = {
    "hub_8088_up": False,
    "udp_8155_up": False,
    "surgical_phase": "LOCALIZATION",
    "who_checklist_ok": True,
    "joint_angles_deg": [0.0, 14.5, -22.0, 8.4, 0.0, 31.2],
    "ext_force_mn": 0.0,
    "source_bridge": "SYNTHETIC_FALLBACK"
}

def poll_surgical_bridges():
    udp_sock = None
    try:
        udp_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        udp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        udp_sock.bind(("127.0.0.1", 8155))
        udp_sock.settimeout(0.4)
    except Exception:
        if udp_sock:
            try: udp_sock.close()
            except Exception: pass
        udp_sock = None

    while True:
        hub_up = False
        for path in ("/api/telemetry", "/telemetry", "/status", ""):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:8088{path}", timeout=0.8) as r:
                    raw = r.read().decode(errors="ignore")
                    hub_up = True
                    d = json.loads(raw)
                    if isinstance(d, dict):
                        NEURO_STATE["surgical_phase"] = d.get("phase", d.get("surgical_phase", NEURO_STATE["surgical_phase"]))
                        if "checklist_ok" in d or "who_checklist_ok" in d:
                            NEURO_STATE["who_checklist_ok"] = bool(d.get("checklist_ok", d.get("who_checklist_ok")))
                        if "joints" in d or "joint_angles_deg" in d:
                            NEURO_STATE["joint_angles_deg"] = d.get("joints", d.get("joint_angles_deg"))
                        if "force_mn" in d or "tip_force_mn" in d:
                            NEURO_STATE["ext_force_mn"] = float(d.get("force_mn", d.get("tip_force_mn", 0.0)))
                        NEURO_STATE["source_bridge"] = "PORT_8088_HUB"
                    break
            except Exception:
                continue
        NEURO_STATE["hub_8088_up"] = hub_up

        udp_up = False
        if udp_sock:
            try:
                data, _ = udp_sock.recvfrom(4096)
                pkt = json.loads(data.decode(errors="ignore"))
                udp_up = True
                if isinstance(pkt, dict):
                    if "joints" in pkt or "joint_angles_deg" in pkt:
                        NEURO_STATE["joint_angles_deg"] = pkt.get("joints", pkt.get("joint_angles_deg"))
                    if "force_mn" in pkt or "tip_force_mn" in pkt:
                        NEURO_STATE["ext_force_mn"] = float(pkt.get("force_mn", pkt.get("tip_force_mn", 0.0)))
                    NEURO_STATE["source_bridge"] = "UDP_8155_ROS2"
            except Exception:
                pass
        else:
            try:
                with socket.create_connection(("127.0.0.1", 8155), timeout=0.4):
                    udp_up = True
            except Exception:
                pass
        NEURO_STATE["udp_8155_up"] = udp_up
        if not hub_up and not udp_up:
            NEURO_STATE["source_bridge"] = "8323_8080_FUSION"
        time.sleep(1.5)

def read_sys_load():
    cpu, ram = 15.0, 40.0
    try:
        with open("/proc/loadavg") as f:
            load1 = float(f.read().split()[0])
            cpu = min(100.0, round((load1 / max(1, os.cpu_count() or 4)) * 100.0, 1))
    except Exception:
        pass
    try:
        mem = {}
        with open("/proc/meminfo") as f:
            for line in f:
                p = line.split()
                if len(p) >= 2: mem[p[0].rstrip(":")] = float(p[1])
        if mem.get("MemTotal", 0) > 0:
            avail = mem.get("MemAvailable", mem.get("MemFree", 0))
            ram = round(((mem["MemTotal"] - avail) / mem["MemTotal"]) * 100.0, 1)
    except Exception:
        pass
    return cpu, ram

def check_port_8080():
    up, nodes = False, 0
    try:
        with socket.create_connection(("127.0.0.1", 8080), timeout=0.6):
            up = True
        with urllib.request.urlopen("http://127.0.0", timeout=1.0) as r:
            data = json.loads(r.read().decode())
            if isinstance(data, dict): nodes = len(data.get("ports", data))
            elif isinstance(data, list): nodes = len(data)
    except Exception:
        if up: nodes = 1
    return up, nodes

def poll_fusion():
    while True:
        stab, rssi, link, hor, rx = 0.0, -90.0, "8323_WAIT", "HOLD", 0.0
        try:
            with urllib.request.urlopen("http://localhost:8323/cellular-ai", timeout=1.5) as r:
                d = json.loads(r.read().decode())
                stab = float(d.get("stability_pct", 0.0))
                rssi = float(d.get("rssi_dbm", -90))
                link = d.get("link", "UNKNOWN")
                hor = d.get("horizon_60s", "HOLD")
                rx = d.get("rx_mb", 0.0)
        except Exception:
            pass

        p8080_up, nodes = check_port_8080()
        cpu, ram = read_sys_load()
        gain = STATE["manual_gain"]

        # Weighted fusion: 50% 8323 stability, 25% 8080 mesh availability, 25% compute headroom
        p8080_score = min(100.0, (60.0 + nodes * 5.0) if p8080_up else 0.0)
        headroom = max(0.0, 100.0 - (cpu * 0.5 + ram * 0.5))
        fusion = round((stab * 0.50) + (p8080_score * 0.25) + (headroom * 0.25), 1)
        energy = round(min(100.0, fusion * gain), 1)

        STATE.update({
            "link": link, "rssi_dbm": rssi, "stability_pct": stab,
            "horizon_60s": hor, "rx_mb": rx,
            "port_8080_up": p8080_up, "active_nodes": nodes,
            "cpu_pct": cpu, "ram_pct": ram, "fusion_score": fusion,
            "core_energy": energy,
            "servo_torque": round(max(12.0, ((120 + rssi) * 1.1 + fusion * 0.6) * gain), 1),
            "rot_speed": round(0.008 + (energy / 100.0) * 0.036, 4),
            "stance": "OVERDRIVE" if energy >= 80 else ("LOCK" if energy >= 55 else "STABILIZE")
        })
        time.sleep(2)

HTML = """<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GIANT ROBOT FUSION // 8324</title>
<style>
body{margin:0;background:#03070d;color:#6ef7ff;font-family:monospace;overflow:hidden}
#hud{position:fixed;top:12px;left:12px;background:rgba(0,12,24,0.9);border:1px solid #00f0ff;padding:12px;border-radius:8px;width:285px;z-index:10;box-shadow:0 0 18px rgba(0,240,255,0.25)}
.row{margin:4px 0;font-size:12px} b{color:#fff} .ok{color:#00ffaa} .warn{color:#ffbb44}
input{background:#07192b;color:#6ef7ff;border:1px solid #00f0ff;margin-top:4px;width:140px}
canvas{display:block;width:100vw;height:100vh}
</style></head><body>
<div id="hud">
  <div style="font-size:14px;color:#00ffaa"><b>GIANT ROBOT FUSION // 8324</b></div>
  <div class="row">8323 CELL: <b id="link">--</b> (<span id="rssi">--</span> dBm | <b id="stab">--</b>%)</div>
  <div class="row">8080 HUB: <b id="p80">--</b> (NODES: <b id="nod">0</b>)</div>
  <div class="row">SYS LOAD: CPU <b id="cpu">--</b>% | RAM <b id="ram">--</b>%</div>
  <hr style="border-color:#0a2a42">
  <div class="row">FUSION INDEX: <b id="fus" class="ok">--</b>%</div>
  <div class="row">CORE ENERGY: <b id="eng" class="ok">--</b>% | <b id="stn">--</b></div>
  <div class="row">SERVO TORQUE: <b id="trq">--</b> Nm</div>
  <div class="row">GAIN: <input id="gain" type="range" min="0.5" max="2.0" step="0.1" value="1.0" oninput="fetch('/robot-cmd?gain='+this.value)"></div>
</div>
<canvas id="c"></canvas>
<script>
const c=document.getElementById("c"),ctx=c.getContext("2d");
let w,h,ang=0,spd=0.015,eng=50;
function resize(){w=c.width=innerWidth;h=c.height=innerHeight} window.onresize=resize; resize();
async function sync(){
  try{
    const d=await (await fetch("/robot-telemetry")).json();
    link.textContent=d.link; rssi.textContent=d.rssi_dbm; stab.textContent=d.stability_pct;
    p80.textContent=d.port_8080_up?"ONLINE":"OFFLINE"; p80.className=d.port_8080_up?"ok":"warn";
    nod.textContent=d.active_nodes; cpu.textContent=d.cpu_pct; ram.textContent=d.ram_pct;
    fus.textContent=d.fusion_score; eng.textContent=d.core_energy; trq.textContent=d.servo_torque;
    stn.textContent=d.stance; spd=d.rot_speed;
  }catch(e){}
}
setInterval(sync,1500); sync();
function draw(){
  ctx.fillStyle="rgba(3,7,13,0.25)"; ctx.fillRect(0,0,w,h);
  ang+=spd; const cx=w/2, cy=h*0.54, sc=Math.min(w,h)*0.0024;
  ctx.strokeStyle="#00f0ff"; ctx.lineWidth=2;
  const pts=[[0,-150,0],[-55,-95,25],[55,-95,25],[55,-95,-25],[-55,-95,-25],[-40,10,20],[40,10,20],[40,10,-20],[-40,10,-20],[-95,-30,15],[95,-30,15],[-50,145,15],[50,145,15]];
  const edges=[[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1],[1,5],[2,6],[3,7],[4,8],[5,6],[6,7],[7,8],[8,5],[1,9],[2,10],[5,11],[6,12]];
  const proj=pts.map(([x,y,z])=>{
    const rx=x*Math.cos(ang)-z*Math.sin(ang), rz=x*Math.sin(ang)+z*Math.cos(ang);
    const p=400/(400+rz); return [cx+rx*p*sc*1.5, cy+y*p*sc*1.5];
  });
  edges.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(...proj[a]);ctx.lineTo(...proj[b]);ctx.stroke();});
  ctx.beginPath(); ctx.arc(cx,cy-45*sc*1.5,14+Math.sin(ang*4)*3,0,Math.PI*2); ctx.strokeStyle="#00ffaa"; ctx.stroke();
  requestAnimationFrame(draw);
}
draw();
</script></body></html>"""

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith("/robot-telemetry"):
            body = json.dumps(STATE).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)
        elif self.path.startswith("/robot-cmd"):
            if "gain=" in self.path:
                try: STATE["manual_gain"] = float(self.path.split("gain=")[1].split("&")[0])
                except Exception: pass
            self.send_response(200); self.end_headers(); self.wfile.write(b"OK")
        else:
            body = HTML.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(body)

threading.Thread(target=poll_fusion, daemon=True).start()
threading.Thread(target=poll_surgical_bridges, daemon=True).start()
print("Giant Virtual Robot Fusion live on port 8324")
ThreadingHTTPServer(("0.0.0.0", 8324), Handler).serve_forever()
