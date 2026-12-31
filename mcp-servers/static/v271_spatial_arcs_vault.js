(function () {
  const prev = document.getElementById("astra-orbital-radar-wrap");
  if (prev) prev.remove();

  const wrap = document.createElement("div");
  wrap.id = "astra-orbital-radar-wrap";
  wrap.style.cssText = Array.of(
    "position:fixed", "bottom:142px", "left:12px", "width:310px",
    "z-index:9997", "background:rgba(2,7,14,0.88)",
    "border:1px solid #00f0ff", "border-radius:4px",
    "font-family:monospace", "font-size:10px", "color:#d8f8ff",
    "box-shadow:0 0 12px rgba(0,240,255,0.22)"
  ).join(";");

  const hdr = document.createElement("div");
  hdr.style.cssText = Array.of(
    "display:flex", "justify-content:space-between", "align-items:center",
    "padding:4px 8px", "background:rgba(0,240,255,0.12)",
    "border-bottom:1px solid rgba(0,240,255,0.3)", "cursor:pointer"
  ).join(";");
  hdr.innerHTML = "<b style='color:#00f0ff'>ORBITAL LEO &amp; X-BAND RADAR</b><span id='astra-arc-toggle' style='color:#00ff9d'>[LOCKED]</span>";
  wrap.appendChild(hdr);

  const svgNS = "http://w3.org";
  const svg = document.createElementNS(svgNS, "svg");
  svg.id = "astra-spatial-radar-svg";
  svg.setAttribute("viewBox", "0 0 400 200");
  svg.style.cssText = "width:100%;height:145px;display:block;";

  svg.innerHTML = Array.of(
    "<ellipse cx='200' cy='100' rx='180' ry='52' fill='none' stroke='rgba(0,240,255,0.4)' stroke-dasharray='4 3'/>",
    "<ellipse cx='200' cy='100' rx='135' ry='82' fill='none' stroke='rgba(0,255,157,0.35)' stroke-dasharray='2 4'/>",
    "<circle cx='200' cy='100' r='52' fill='none' stroke='rgba(0,216,255,0.45)'/>",
    "<circle cx='200' cy='100' r='26' fill='none' stroke='rgba(0,216,255,0.25)'/>",
    "<line x1='148' y1='100' x2='252' y2='100' stroke='rgba(0,216,255,0.2)'/>",
    "<line x1='200' y1='48' x2='200' y2='152' stroke='rgba(0,216,255,0.2)'/>",
    "<polygon id='astra-radar-wedge' points='200,100 252,100 245,122' fill='rgba(0,255,157,0.22)'/>",
    "<line id='astra-radar-beam' x1='200' y1='100' x2='252' y2='100' stroke='#00ff9d' stroke-width='2'/>",
    "<circle id='astra-sat-node1' cx='20' cy='100' r='4.5' fill='#00f0ff'/>",
    "<circle id='astra-sat-node2' cx='200' cy='18' r='4' fill='#ffbe0b'/>",
    "<circle id='astra-sub-ping' cx='178' cy='118' r='3.5' fill='#3a86ff'/>",
    "<circle cx='226' cy='82' r='3' fill='#ff006e'/>",
    "<text x='8' y='14' fill='#7fd8ff' font-family='monospace' font-size='9'>LEO: 7.61 km/s | KA: 19.7GHz</text>",
    "<text id='astra-arc-sweep-txt' x='8' y='192' fill='#00ff9d' font-family='monospace' font-size='9'>SPY-6 SWEEP: 000.0 deg | TRK: 14</text>",
    "<text id='astra-arc-grid-txt' x='245' y='192' fill='#ffbe0b' font-family='monospace' font-size='9'>UA-IPS: 50.000Hz</text>"
  ).join("");
  wrap.appendChild(svg);
  document.body.appendChild(wrap);

  let collapsed = false;
  hdr.addEventListener("click", function () {
    collapsed = !collapsed;
    svg.style.display = collapsed ? "none" : "block";
    const tgl = document.getElementById("astra-arc-toggle");
    if (tgl) tgl.textContent = collapsed ? "[MIN]" : "[LOCKED]";
  });

  let ang = 0;
  let liveSweepDeg = null;

  async function syncArcTelemetry() {
    try {
      const r = await fetch("http://localhost:8321/api/multi_domain_telemetry", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (d.naval_radar) {
        liveSweepDeg = d.naval_radar.sweep_deg;
        const st = document.getElementById("astra-arc-sweep-txt");
        if (st) st.textContent = "SPY-6 SWEEP: " + liveSweepDeg + " deg | TRK: " + d.naval_radar.track_lock;
      }
      if (d.ukraine_grid) {
        const gt = document.getElementById("astra-arc-grid-txt");
        if (gt) gt.textContent = "UA-IPS: " + d.ukraine_grid.freq_hz + "Hz";
      }
    } catch (e) {}
  }

  setInterval(function () {
    if (collapsed) return;
    ang = (ang + 0.09) % (Math.PI * 2);
    const beam = document.getElementById("astra-radar-beam");
    const wedge = document.getElementById("astra-radar-wedge");
    const s1 = document.getElementById("astra-sat-node1");
    const s2 = document.getElementById("astra-sat-node2");
    const sub = document.getElementById("astra-sub-ping");

    const rAng = liveSweepDeg !== null ? (liveSweepDeg * Math.PI / 180) : (ang * 2);
    const bx = 200 + Math.cos(rAng) * 52;
    const by = 100 + Math.sin(rAng) * 52;
    const wx = 200 + Math.cos(rAng - 0.35) * 52;
    const wy = 100 + Math.sin(rAng - 0.35) * 52;

    if (beam) {
      beam.setAttribute("x2", bx.toFixed(1));
      beam.setAttribute("y2", by.toFixed(1));
    }
    if (wedge) {
      wedge.setAttribute("points", "200,100 " + bx.toFixed(1) + "," + by.toFixed(1) + " " + wx.toFixed(1) + "," + wy.toFixed(1));
    }
    if (s1) {
      s1.setAttribute("cx", (200 + Math.cos(ang) * 180).toFixed(1));
      s1.setAttribute("cy", (100 + Math.sin(ang) * 52).toFixed(1));
    }
    if (s2) {
      s2.setAttribute("cx", (200 + Math.cos(-ang * 0.75) * 135).toFixed(1));
      s2.setAttribute("cy", (100 + Math.sin(-ang * 0.75) * 82).toFixed(1));
    }
    if (sub) {
      sub.setAttribute("r", (3 + Math.sin(ang * 3) * 1.2).toFixed(1));
    }
  }, 90);

  syncArcTelemetry();
  setInterval(syncArcTelemetry, 4000);
})();
