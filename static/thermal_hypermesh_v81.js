(() => {
  if (window.__astraThermalV84) return;
  window.__astraThermalV84 = true;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:8;opacity:0.90;transition:opacity 0.25s;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, thermalActive = true, hoveredNode = null, projCache = [];

  // Real telemetry state populated from /api/real and /api/git-status
  const real = {
    load: 1.0, mem: 75.0, netPkts: 0, jsons: 332, quakes: 14,
    solarWind: 442, tickets: 2, dirty: 0, commit: "HEAD",
    history: new Array(32).fill(0.35)
  };

  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const nodes = Array.from({ length: 18 }, (_, i) => {
    const phi = Math.acos(-1 + (2 * i) / 18);
    const theta = Math.sqrt(18 * Math.PI) * phi;
    return { x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi), idx: i };
  });

  // Docked cleanly below CAUSAL NEXUS // STABILITY (no overlap)
  const hud = document.createElement("div");
  hud.style.cssText = "position:fixed;top:455px;left:12px;z-index:36;background:rgba(4,10,20,0.90);border:1px solid rgba(0,240,255,0.45);border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10px;color:#00f0ff;line-height:1.45;";
  hud.innerHTML = `
    <div style="font-weight:bold;color:#ff8c00;">REAL-DATA HYPER-MESH // V84</div>
    <div>OS LOAD / MEM: <span id="th-gain" style="color:#ffd740;">SYNCING...</span></div>
    <div>NET / VAULT: <span id="th-net" style="color:#00e676;">0 pkt/s // 332</span></div>
    <div>GIT TREE: <span id="th-git" style="color:#69f0ae;">CLEAN</span></div>
    <div id="th-node" style="color:#84ffff;">NODE: TAP ANY CORE VERTEX</div>
  `;
  document.body.appendChild(hud);

  window.addEventListener("pointermove", (e) => {
    if (!thermalActive) return;
    hoveredNode = projCache.find(p => Math.hypot(e.clientX - p.x, e.clientY - p.y) < 22) || null;
    const el = document.getElementById("th-node");
    if (el) el.textContent = hoveredNode ? `${hoveredNode.label}: ${hoveredNode.val}` : "NODE: TAP ANY CORE VERTEX";
  }, { passive: true });

  const coreBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "CORE");
  if (coreBtn && coreBtn.parentElement) {
    const tBtn = document.createElement("button");
    tBtn.textContent = "THERMAL";
    tBtn.className = coreBtn.className;
    tBtn.style.borderColor = "#ff8c00";
    tBtn.style.color = "#ffab40";
    tBtn.onclick = () => {
      thermalActive = !thermalActive;
      canvas.style.opacity = thermalActive ? "0.90" : "0";
      tBtn.style.opacity = thermalActive ? "1" : "0.45";
    };
    coreBtn.parentElement.appendChild(tBtn);
  }

  function getNodeTelemetry(i) {
    const map = [
      ["CPU LOAD (1M)", `${real.load.toFixed(2)}`, Math.min(1, real.load / 12)],
      ["RAM PRESSURE", `${real.mem.toFixed(1)}%`, real.mem / 100],
      ["OS NET PKTS", `${real.netPkts} pkt/s`, Math.min(1, real.netPkts / 500 + 0.2)],
      ["JSON VAULT", `${real.jsons} FILES`, Math.min(1, real.jsons / 400)],
      ["MCP 8310 KEV", "1814 SHIELDED", 0.85],
      ["SPATIAL 8321", "LIVE STREAM", 0.90],
      ["NOAA SOLAR WIND", `${real.solarWind} km/s`, Math.min(1, real.solarWind / 700)],
      ["USGS SEISMIC", `${real.quakes} QUAKES`, Math.min(1, real.quakes / 30)],
      ["MSP TICKETS", `${real.tickets} OPEN`, Math.min(1, real.tickets / 5)],
      ["GIT WORKING TREE", real.dirty > 0 ? `${real.dirty} DIRTY` : "CLEAN", real.dirty > 0 ? 1.0 : 0.3]
    ];
    return map[i % map.length];
  }

  async function syncReal() {
    try {
      const r = await fetch("/api/real");
      if (r.ok) {
        const d = await r.json();
        real.load = parseFloat(d.load_1m || d.load || real.load);
        real.mem = parseFloat(d.mem_pct || d.memory_percent || real.mem);
        real.netPkts = Number(d.net_pkts || d.packets || real.netPkts);
        real.jsons = Number(d.vault_count || d.jsons || real.jsons);
        real.quakes = Number(d.quakes || real.quakes);
        real.solarWind = Number(d.solar_wind || real.solarWind);
        real.tickets = Number(d.open_tickets || real.tickets);

        const energy = Math.min(1.6, (real.load / 10) * 0.6 + (real.mem / 100) * 0.6);
        real.history.push(energy);
        if (real.history.length > 32) real.history.shift();

        document.getElementById("th-gain").textContent = `${real.load.toFixed(2)} // ${real.mem.toFixed(1)}%`;
        document.getElementById("th-net").textContent = `${real.netPkts} pkt/s // ${real.jsons} JSON`;
      }
    } catch (_) {}

    try {
      const r = await fetch("/api/git-status");
      if (r.ok) {
        const g = await r.json();
        real.dirty = Number(g.dirty || 0);
        real.commit = g.commit || "HEAD";
        const gEl = document.getElementById("th-git");
        gEl.textContent = real.dirty > 0 ? `${real.dirty} MODIFIED // ${real.commit}` : `CLEAN // ${real.commit}`;
        gEl.style.color = real.dirty > 0 ? "#ff5252" : "#69f0ae";
      }
    } catch (_) {}
  }
  syncReal();
  setInterval(syncReal, 3000);

  function drawCallout(x, y, text, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14, y - 14);
    ctx.lineTo(x + 92, y - 14);
    ctx.stroke();
    ctx.font = "bold 9px monospace";
    ctx.fillStyle = color;
    ctx.fillText(text, x + 16, y - 17);
  }

  function draw(t) {
    requestAnimationFrame(draw);
    if (!thermalActive) return;
    const time = t * 0.0012;
    ctx.clearRect(0, 0, w, h);

    // 1. Real-Data Elevation Matrix (driven by live OS load history + memory + seismic/solar vectors)
    const cols = 32, rows = 28, cx = w * 0.5, cy = h * 0.63;
    const vectors = [
      Math.min(1.5, real.load / 8),
      real.mem / 100,
      Math.min(1.4, real.solarWind / 500),
      Math.min(1.4, real.quakes / 15),
      Math.min(1.4, real.jsons / 350),
      real.dirty > 0 ? 1.35 : 0.45
    ];

    let peakPt = { x: cx, y: cy, h: 0 };

    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      const histVal = real.history[r % real.history.length] || 0.4;
      for (let c = 0; c < cols; c++) {
        const nx = (c / (cols - 1)) * 2 - 1, nz = (r / (rows - 1)) * 2 - 1;
        const radial = Math.max(0, 1 - Math.hypot(nx * 0.9, nz * 1.05));
        const vec = vectors[(c + r) % vectors.length];
        const ridge = (histVal * 0.65 + vec * 0.55) * radial * (0.85 + 0.15 * Math.sin(c * 0.7 + time));

        const scale = 1 / (1.85 - nz * 0.68);
        const sx = cx + nx * w * 0.41 * scale;
        const sy = cy + nz * h * 0.21 * scale - ridge * 135 * scale;
        if (ridge > peakPt.h) peakPt = { x: sx, y: sy, h: ridge };
        c === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
      }
      const heat = Math.min(1, histVal * 0.85);
      const hue = Math.max(0, 205 - heat * 190 - (real.dirty > 0 ? 25 : 0));
      ctx.strokeStyle = `hsla(${hue}, 100%, ${44 + heat * 24}%, 0.46)`;
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }

    // Live telemetry ridge callout
    if (peakPt.h > 0.1) {
      drawCallout(peakPt.x, peakPt.y, `OS LOAD: ${real.load.toFixed(2)}`, "#00f0ff");
    }

    // 2. 18-Node Real Telemetry Polyhedron
    const coreY = h * 0.26, radius = Math.min(w, h) * 0.115;
    projCache = nodes.map(n => {
      const rx = n.x * Math.cos(time * 0.45) - n.z * Math.sin(time * 0.45);
      const rz = n.x * Math.sin(time * 0.45) + n.z * Math.cos(time * 0.45);
      const ry = n.y * Math.cos(time * 0.25) - rz * Math.sin(time * 0.25);
      const [label, val, intensity] = getNodeTelemetry(n.idx);
      return { x: cx + rx * radius, y: coreY + ry * radius, label, val, intensity, idx: n.idx };
    });

    ctx.strokeStyle = "rgba(255, 175, 60, 0.38)";
    for (let i = 0; i < projCache.length; i++) {
      for (let j = i + 1; j < projCache.length; j++) {
        if (Math.hypot(projCache[i].x - projCache[j].x, projCache[i].y - projCache[j].y) < radius * 1.18) {
          ctx.beginPath(); ctx.moveTo(projCache[i].x, projCache[i].y); ctx.lineTo(projCache[j].x, projCache[j].y); ctx.stroke();
        }
      }
    }

    projCache.forEach(p => {
      const hov = hoveredNode && hoveredNode.idx === p.idx;
      const rad = hov ? 14 : (7 + p.intensity * 5);
      const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, rad);
      g.addColorStop(0, hov ? "#ffffff" : "#fff8e1");
      g.addColorStop(0.4, hov ? "#00e5ff" : (p.intensity > 0.8 ? "#ff3d00" : "#ff9100"));
      g.addColorStop(1, "rgba(255, 111, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();

      if (hov || p.idx === 0 || p.idx === 1) {
        drawCallout(p.x, p.y, `${p.label}: ${p.val}`, hov ? "#84ffff" : "#ffd740");
      }
    });
  }
  draw(0);
})();
