(() => {
  if (window.__astraThermalV83) return;
  window.__astraThermalV83 = true;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:8;opacity:0.88;transition:opacity 0.25s;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, thermalActive = true, gitDirty = 0;
  let liveLoad = 1.0, liveMem = 75.0, hoveredNode = null, projCache = [];

  const svcs = [
    ["8310 // CISA-KEV MCP", "SHIELDED"],
    ["8321 // SPATIAL-CORE", "ONLINE"],
    ["8322 // SWARM-WS-BUS", "UNANIMOUS"],
    ["8080 // STUDIO-LLM", "ACTIVE"],
    ["8113 // EDGE-VISION", "TRACKING"],
    ["GREENSBORO // LOC", "LOCKED"]
  ];

  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const nodes = Array.from({ length: 18 }, (_, i) => {
    const phi = Math.acos(-1 + (2 * i) / 18);
    const theta = Math.sqrt(18 * Math.PI) * phi;
    const [label, state] = svcs[i % svcs.length];
    return { x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi), label, state };
  });

  const hud = document.createElement("div");
  hud.style.cssText = "position:fixed;top:382px;left:12px;z-index:36;background:rgba(4,10,20,0.88);border:1px solid rgba(0,240,255,0.42);border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10px;color:#00f0ff;line-height:1.45;";
  hud.innerHTML = `
    <div style="font-weight:bold;color:#ff8c00;">SALATHOCTO-PRIME // V83</div>
    <div>THERMAL: <span id="th-flux" style="color:#00e676;">NOMINAL</span></div>
    <div>GAIN: <span id="th-gain" style="color:#ffd740;">1.00x // 75%</span></div>
    <div>GIT: <span id="th-git" style="color:#69f0ae;">CLEAN</span></div>
    <div id="th-node" style="color:#84ffff;">NODE: TAP GOLDEN CORE</div>
  `;
  document.body.appendChild(hud);

  window.addEventListener("pointermove", (e) => {
    if (!thermalActive) return;
    hoveredNode = projCache.find(p => Math.hypot(e.clientX - p.x, e.clientY - p.y) < 22) || null;
    const el = document.getElementById("th-node");
    if (el) el.textContent = hoveredNode ? `NODE: ${hoveredNode.label} [${hoveredNode.state}]` : "NODE: TAP GOLDEN CORE";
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
      canvas.style.opacity = thermalActive ? "0.88" : "0";
      tBtn.style.opacity = thermalActive ? "1" : "0.45";
    };
    coreBtn.parentElement.appendChild(tBtn);
  }

  async function sync() {
    try {
      const r = await fetch("/api/real");
      if (r.ok) {
        const d = await r.json();
        const ld = parseFloat(d.load_1m || d.load || 1.5);
        const mem = parseFloat(d.mem_pct || d.memory_percent || 76);
        if (!isNaN(ld)) liveLoad = Math.max(0.6, Math.min(2.4, 0.7 + ld * 0.14));
        if (!isNaN(mem)) liveMem = mem;
        document.getElementById("th-gain").textContent = `${liveLoad.toFixed(2)}x // ${liveMem.toFixed(0)}%`;
      }
    } catch (_) {}
    try {
      const r = await fetch("/api/git-status");
      if (r.ok) {
        const g = await r.json();
        gitDirty = Number(g.dirty || 0);
        const gEl = document.getElementById("th-git");
        const fEl = document.getElementById("th-flux");
        gEl.textContent = gitDirty > 0 ? `${gitDirty} MODIFIED` : `CLEAN // ${g.commit || "HEAD"}`;
        gEl.style.color = gitDirty > 0 ? "#ff5252" : "#69f0ae";
        fEl.textContent = gitDirty > 0 ? "ELEVATED" : "NOMINAL";
        fEl.style.color = gitDirty > 0 ? "#ff6a00" : "#00e676";
      }
    } catch (_) {}
  }
  sync();
  setInterval(sync, 5000);

  function draw(t) {
    requestAnimationFrame(draw);
    if (!thermalActive) return;
    const time = t * 0.0018;
    ctx.clearRect(0, 0, w, h);

    const cols = 42, rows = 30, cx = w * 0.5, cy = h * 0.62;
    const hueShift = gitDirty > 0 ? -35 : 0;

    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const nx = (c / (cols - 1)) * 2 - 1, nz = (r / (rows - 1)) * 2 - 1;
        const peak = Math.max(0, 1 - Math.hypot(nx, nz) * 1.12);
        const wave = (Math.sin(nx * 6.5 + time) * Math.cos(nz * 6.5 - time) + 1.15) * peak * liveLoad;
        const scale = 1 / (1.85 - nz * 0.68);
        const sx = cx + nx * w * 0.40 * scale;
        const sy = cy + nz * h * 0.21 * scale - wave * 125 * scale;
        c === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
      }
      const heat = Math.max(0, 1 - Math.abs(r - rows / 2) / (rows / 2));
      ctx.strokeStyle = `hsla(${Math.max(0, 205 - heat * 185 + hueShift)}, 100%, ${42 + heat * 24}%, 0.42)`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    const coreY = h * 0.27, radius = Math.min(w, h) * 0.115;
    projCache = nodes.map(n => {
      const rx = n.x * Math.cos(time * 0.55) - n.z * Math.sin(time * 0.55);
      const rz = n.x * Math.sin(time * 0.55) + n.z * Math.cos(time * 0.55);
      const ry = n.y * Math.cos(time * 0.3) - rz * Math.sin(time * 0.3);
      return { x: cx + rx * radius, y: coreY + ry * radius, label: n.label, state: n.state };
    });

    ctx.strokeStyle = "rgba(255, 170, 50, 0.36)";
    for (let i = 0; i < projCache.length; i++) {
      for (let j = i + 1; j < projCache.length; j++) {
        if (Math.hypot(projCache[i].x - projCache[j].x, projCache[i].y - projCache[j].y) < radius * 1.18) {
          ctx.beginPath(); ctx.moveTo(projCache[i].x, projCache[i].y); ctx.lineTo(projCache[j].x, projCache[j].y); ctx.stroke();
        }
      }
    }

    projCache.forEach(p => {
      const hov = hoveredNode === p;
      const rad = hov ? 13 : 9;
      const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, rad);
      g.addColorStop(0, hov ? "#ffffff" : "#fff3e0");
      g.addColorStop(0.4, hov ? "#00e5ff" : "#ff8f00");
      g.addColorStop(1, "rgba(255, 111, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      if (hov) {
        ctx.font = "bold 10px monospace"; ctx.fillStyle = "#84ffff";
        ctx.fillText(`${p.label} [${p.state}]`, p.x + 12, p.y + 3);
      }
    });
  }
  draw(0);
})();
