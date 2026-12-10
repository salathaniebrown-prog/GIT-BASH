import json, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAIN_PORT_URL = "http://localhost:8323/cellular-ai"

HTML_UI = """<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GIANT VIRTUAL ROBOT // PORT 8324</title>
<style>
  body { margin:0; background:#04080f; color:#00f0ff; font-family:monospace; display:flex; flex-direction:column; align-items:center; }
  header { width:100%; padding:10px; background:#091322; border-bottom:1px solid #00f0ff; text-align:center; font-weight:bold; }
  canvas { border:1px solid #12324a; margin-top:12px; background:radial-gradient(circle, #0a192f 0%, #03060c 100%); }
  #hud { width:92%; max-width:420px; margin-top:10px; padding:10px; background:rgba(0,240,255,0.06); border:1px solid #00f0ff; border-radius:6px; font-size:12px; line-height:1.5; }
</style>
</head>
<body>
<header>GIANT VIRTUAL ROBOT // 8323 &rarr; 8324 FEED</header>
<canvas id="bot" width="340" height="320"></canvas>
<div id="hud">SYNCING MAIN PORT 8323...</div>
<script>
const c = document.getElementById('bot'), ctx = c.getContext('2d');
let phase = 0, tel = { link:'INIT', rssi_dbm:-70, stability_pct:50, horizon_60s:'SYNC', rx_mb:0, power_output:50 };

function drawRobot() {
  ctx.clearRect(0, 0, c.width, c.height);
  const pulse = Math.sin(phase) * (tel.stability_pct / 25);
  const coreCol = tel.stability_pct >= 78 ? '#00ff88' : (tel.stability_pct >= 55 ? '#ffdd66' : '#ff4466');
  ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;

  // Head & Visor
  ctx.strokeRect(140, 25 + pulse*0.5, 60, 42);
  ctx.fillStyle = coreCol;
  ctx.fillRect(150, 40 + pulse*0.5, 40, 10);

  // Torso & Reactor Core
  ctx.strokeRect(110, 75, 120, 110);
  ctx.beginPath(); ctx.arc(170, 125, 22 + pulse, 0, Math.PI*2);
  ctx.strokeStyle = coreCol; ctx.stroke();
  ctx.fillStyle = coreCol + '44'; ctx.fill();

  // Arms (Drive Actuators)
  ctx.strokeStyle = '#00f0ff';
  ctx.strokeRect(65, 80 - pulse, 35, 95);
  ctx.strokeRect(240, 80 + pulse, 35, 95);

  // Legs (Stabilizer Struts)
  ctx.strokeRect(120, 195, 38, 100);
  ctx.strokeRect(182, 195, 38, 100);

  phase += 0.08;
  requestAnimationFrame(drawRobot);
}

async function syncTelemetry() {
  try {
    const r = await fetch('/robot-telemetry');
    tel = await r.json();
    document.getElementById('hud').innerHTML =
      `<b>MAIN LINK (8323):</b> ${tel.link} (${tel.rssi_dbm} dBm)<br>` +
      `<b>CORE STABILITY:</b> ${tel.stability_pct}% | <b>HORIZON:</b> ${tel.horizon_60s}<br>` +
      `<b>ACTUATOR GAIN:</b> ${tel.actuator_gain}x | <b>RX STREAM:</b> ${tel.rx_mb} MB`;
  } catch (e) {}
}
drawRobot();
setInterval(syncTelemetry, 2000);
syncTelemetry();
</script>
</body>
</html>"""

class RobotHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/robot-telemetry":
            try:
                with urllib.request.urlopen(MAIN_PORT_URL, timeout=1.5) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
            except Exception as e:
                data = {"link": "OFFLINE", "rssi_dbm": -120, "stability_pct": 0, "horizon_60s": "FAULT", "rx_mb": 0, "error": str(e)}
            data["source_port"] = 8323
            data["robot_port"] = 8324
            data["actuator_gain"] = round(data.get("stability_pct", 0) / 50.0, 2)
            payload = json.dumps(data).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
        else:
            body = HTML_UI.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(body)

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    print("Giant Virtual Robot active on http://localhost:8324 (bridging 8323)")
    ThreadingHTTPServer(("0.0.0.0", 8324), RobotHandler).serve_forever()
