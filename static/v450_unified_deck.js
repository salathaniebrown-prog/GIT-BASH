(function() {
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
  let panX = 0, panY = 0, touchZoom = 1.0, dragging = false, lastX = 0, lastY = 0;
  let state = null, rotY = 0, rotX = 0.28;

  cv.addEventListener("pointerdown", function(e) { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  cv.addEventListener("pointermove", function(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    rotY += dx * 0.008; rotX = Math.max(-1.1, Math.min(1.1, rotX + dy * 0.006));
    panX += dx * 0.35; panY += dy * 0.35;
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener("pointerup", function() { dragging = false; });
  cv.addEventListener("dblclick", function() { touchZoom = touchZoom > 1.2 ? 1.0 : 1.45; panX = 0; panY = 0; rotX = 0.28; });

  function fit4K() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const r = cv.getBoundingClientRect();
    const w = Math.floor(r.width * dpr), h = Math.floor(r.height * dpr);
    if (w > 10 && h > 10 && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  }

  function proj3D(x, y, z, cx, cy, fov) {
    const cy1 = Math.cos(rotY), sy1 = Math.sin(rotY);
    const x1 = x * cy1 - z * sy1, z1 = z * cy1 + x * sy1;
    const cx1 = Math.cos(rotX), sx1 = Math.sin(rotX);
    const y2 = y * cx1 - z1 * sx1, z2 = z1 * cx1 + y * sx1 + 5.2;
    const k = fov / Math.max(1.2, z2);
    return { x: cx + x1 * k, y: cy + y2 * k, k: k, z: z2 };
  }

  async function execConsole() {
    const mode = document.getElementById("dk-mode").value;
    const raw = document.getElementById("dk-q").value.trim() || "# 4K 3D Telemetry\n- Night Guard: Locked";
    const q = encodeURIComponent(raw);
    const name = encodeURIComponent(document.getElementById("dk-name").value.trim() || "astra_4k.py");
    const out = document.getElementById("dk-out"), grid = document.getElementById("a2-render");
    out.textContent = "Computing (" + mode.toUpperCase() + ")...";
    try {
      const url = mode === "a2ui" ? ("/api/deck/a2ui?q=" + q) : (mode === "ai" ? ("/api/deck/ai?q=" + q) : ("/api/deck/forge?name=" + name + "&q=" + q));
      const d = await (await fetch(url)).json();
      if (d.widgets) {
        grid.innerHTML = d.widgets.map(w => "<div class='a2-box' style='border-color:" + w.accent + "'><b style='color:" + w.accent + "'>" + (w.title || w.label || w.type) + "</b><br>" + (w.value || w.text || "ACTIVE") + "</div>").join("");
        out.textContent = "A2UI Compiled " + d.widget_count + " spatial widgets.";
      } else if (d.local_synth) { out.textContent = d.local_synth; }
      else if (d.saved) { out.textContent = "FORGED: " + d.saved + "\n" + d.preview; }
    } catch (e) { out.textContent = "Err: " + e.message; }
  }

  document.getElementById("dk-run").onclick = execConsole;
  execConsole();

  async function syncTelemetry() {
    try {
      const b = await (await fetch("/api/deck/all")).json();
      state = b;
      const hf = b.htop || {}, ng = b.night_guard || {}, core = Array.from(b.orbital_core || Array.of());
      const wfs = Array.from(b.workflows || Array.of()), nm = b.neural_mesh || {}, gc = b.grid_crypto || {};
      document.getElementById("st").textContent = "GUARD:" + (ng.verified_ports || 11) + "/11 | RSS:" + (hf.rss_mb || 10) + "MB | 60FPS";
      const mb = b.morning_brief || {};
      const elB = document.getElementById("c-brief");
      const hfFeed = b.handoff_feed || {}; const news = Array.from(hfFeed.headlines || Array.of()).slice(0, 2).join(" · "); if (elB) elB.innerHTML = "<b style='color:#fbbf24'>MORNING HANDOFF (" + (mb.total_patrols || 0) + " PATROLS)</b><br>" + (mb.latest || "GUARD ARMED") + "<br><span style='color:#7ef9ff'>FEED: " + (news || "READY") + "</span>";
      const ot = b.otel_earth || {}; const cl = Array.from(ot.earth_clones || Array.of()); const tr = Array.from(ot.tail_traces || Array.of());
      const elO = document.getElementById("c-otel");
      if (elO) elO.innerHTML = "<b style='color:#38bdf8'>OTEL DAEMONSET + EARTH CLONE (:8415)</b><br>K8S-DS: 4 NODES | TAIL-KEPT: " + tr.filter(x => x.retained).length + "/" + tr.length + "<br>" + (cl[0] ? (cl[0].planet + " ESI:" + cl[0].earth_similarity_idx + " (" + cl[0].clone_sync_pct + "% CLONED)") : "SYNC");
      document.getElementById("c-grid").innerHTML = "<b style='color:#39ff14'>NIGHT GUARD + HTOP FORENSICS</b><br>" +
        (ng.status || "ACTIVE") + " | CYCLES: " + (ng.cycles || 1) + "<br>LOAD: " + (hf.load_1m || 0) + " | FREE: " + (hf.avail_ram_mb || 0) + "MB | PROCS: " + (hf.procs || 0);
      document.getElementById("c-exo").innerHTML = "<b style='color:#00f0ff'>ORBITAL CORE: CARBON · ASTRA · ALSTRA</b><br>" +
        core.map(c => "<span style='color:" + c.color + "'>" + c.node + "[" + c.region + "]</span>:" + c.payload_kbps + "k").join(" ");
      document.getElementById("c-log").innerHTML = "<b style='color:#d49eff'>THINKING-HARD WORKFLOW PAYLOADS</b><br>" +
        wfs.map(w => w.id + " (" + w.state + " @ " + w.tokens_s + " tok/s)").join("<br>");
      document.getElementById("c-splat").innerHTML = "<b style='color:#f472b6'>4K 3DGS + PQC + EXOMINER</b><br>SPLATS: " + (nm.splat_count || 28) + " | " + (gc.grid_hz || 60.0) + "Hz | " + (gc.total_mw || 984.5) + "MW";
      document.getElementById("c-ubo").innerHTML = "<b style='color:#fbbf24'>4K 3D MOTION + MMAP (:8390)</b><br>DRAG TO ROTATE 3D · DBL-TAP ZOOM (" + touchZoom.toFixed(1) + "x)";
    } catch (e) {}
  }

  function renderLoop(now) {
    fit4K();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = cv.width || 800, H = cv.height || 600, t = now * 0.001;
    if (!dragging) rotY += 0.0035;
    const sideW = 340 * dpr;
    const cx = Math.max(180 * dpr, (W - sideW) * 0.5) + panX, cy = H * 0.46 + panY;
    const fov = Math.min(W - sideW, H) * 0.72 * touchZoom;
    const camEl = document.getElementById("dk-cam"), cam = camEl ? camEl.value : "orbit";

    ctx.fillStyle = "rgba(2,4,10,0.34)";
    ctx.fillRect(0, 0, W, H);
    ctx.font = Math.round(10 * dpr) + "px monospace";

    if (!state) { requestAnimationFrame(renderLoop); return; }
    const hf = state.htop || {}, gc = state.grid_crypto || {}, ex = state.exo_suite || {};
    const core = Array.from(state.orbital_core || Array.of());
    const ents = Array.from((state.ubo_engine && state.ubo_engine.entities) || Array.of());
    const splats = Array.from((state.neural_mesh && state.neural_mesh.splats) || Array.of());
    const agvs = Array.from(ex.warehouse_agvs || Array.of());

    if (cam === "agv") {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(251,191,36,0.32)";
      for (let y = 50 * dpr; y < H - 70 * dpr; y += 44 * dpr) { ctx.strokeRect(20 * dpr, y, Math.max(240 * dpr, W - sideW - 35 * dpr), 30 * dpr); }
      agvs.forEach(function(g, idx) {
        const prog = (g.progress + Math.sin(t * 1.4 + idx) * 0.15 + 1) % 1;
        const ly = (58 + idx * 44) * dpr, lx = 28 * dpr + prog * Math.max(140 * dpr, W - sideW - 125 * dpr);
        ctx.fillStyle = "#39ff14"; ctx.fillRect(lx, ly, 36 * dpr, 14 * dpr);
        ctx.fillStyle = "#e0f2fe"; ctx.fillText(g.id + " [" + g.load_kg + "kg]", lx + 42 * dpr, ly + 11 * dpr);
      });
      requestAnimationFrame(renderLoop); return;
    }

    // 1. 3D Perspective Wireframe Floor & 4K Star-Warp Streams
    const zoom = cam === "dive" ? 1.4 : 1.0;
    ctx.strokeStyle = cam === "dive" ? "rgba(244,114,182,0.22)" : "rgba(14,116,144,0.22)";
    for (let g = -4; g <= 4; g++) {
      const p1 = proj3D(g * 0.8, 1.6, -4, cx, cy, fov), p2 = proj3D(g * 0.8, 1.6, 4, cx, cy, fov);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    // 2. Volumetric Core Glow modulated by Live Grid Hz
    const pulse = 1.0 + 0.08 * Math.sin(t * ((gc.grid_hz || 60.0) * 0.1));
    const grad = ctx.createRadialGradient(cx, cy, 4 * dpr, cx, cy, 62 * dpr * zoom * pulse);
    grad.addColorStop(0, "rgba(0,240,255,0.95)"); grad.addColorStop(0.5, "rgba(109,40,217,0.42)"); grad.addColorStop(1, "rgba(2,4,10,0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, 62 * dpr * zoom * pulse, 0, Math.PI * 2); ctx.fill();

    // 3. 3D Gaussian Splat Cloud Rotating in Real Time
    splats.forEach(function(sp, i) {
      const a = i * 0.23 + t * 0.85;
      const p = proj3D(Math.cos(a) * 2.1 * zoom, Math.sin(t * 1.3 + i) * 0.65, Math.sin(a) * 2.1 * zoom, cx, cy, fov);
      ctx.fillStyle = "rgba(57,255,20,0.32)";
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, sp.sigma * p.k * 0.18), 0, Math.PI * 2); ctx.fill();
    });

    // 4. 5 Planetary Orbital Core Nodes + Streaming Telemetry Packets
    core.forEach(function(c, idx) {
      const a = (idx / 5) * Math.PI * 2 + t * 0.65;
      const p = proj3D(Math.cos(a) * 1.85 * zoom, Math.sin(t + idx) * 0.35, Math.sin(a) * 1.85 * zoom, cx, cy, fov);
      ctx.strokeStyle = c.color; ctx.lineWidth = 1.4 * dpr;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
      // Traveling data packet along beam
      const pkt = (t * 0.9 + idx * 0.2) % 1;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + (p.x - cx) * pkt - 2 * dpr, cy + (p.y - cy) * pkt - 2 * dpr, 4 * dpr, 4 * dpr);
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillText(c.node + " [" + c.region + "]", p.x + 9 * dpr, p.y + 4 * dpr);
    });

    // 5. 11 Main Ports Orbiting in 3D Space with Live Forensic Links
    ents.forEach(function(e, i) {
      const a = (i / ents.length) * Math.PI * 2 - t * 0.35;
      const p = proj3D(Math.cos(a) * 3.1 * zoom, Math.cos(t * 0.8 + i) * 0.55, Math.sin(a) * 3.1 * zoom, cx, cy, fov);
      ctx.fillStyle = "#39ff14"; ctx.fillRect(p.x - 3 * dpr, p.y - 3 * dpr, 6 * dpr, 6 * dpr);
      ctx.fillStyle = "#7ef9ff"; ctx.fillText(":" + e.port, p.x + 6 * dpr, p.y + 3 * dpr);
    });

    // 6. Top-Left 4K Telemetry Banner & Bottom AGV Data Stream
    const m90 = state.mmap_vault || {}; const pt = m90.path_tracing || {}; const dl = m90.dlss || {}; const xe = m90.xess || {};
    ctx.strokeStyle = "rgba(125,211,252,0.38)"; ctx.lineWidth = 1.2 * dpr;
    for (let r = 0; r < 6; r++) {
      const ra = t * 1.1 + r * 1.047;
      const bx = cx + Math.cos(ra) * 165 * dpr, by = cy + Math.sin(ra) * 115 * dpr;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.lineTo(cx + Math.cos(ra + 1.8) * 95 * dpr, cy + Math.sin(ra + 1.8) * 70 * dpr); ctx.stroke();
    }
    ctx.fillStyle = "#38bdf8"; ctx.fillText("MODEL-90 SPARSE: " + (m90.disk_used_kb || 4) + "KB DISK | " + (dl.mode || "DLSS_3.5") + " | " + (xe.preset || "XESS_1.3") + " | RT:" + (pt.rt_rays_m || 18.4) + "M RAYS", 14 * dpr, 50 * dpr);
    ctx.fillStyle = "#00f0ff"; ctx.fillText("4K 3D MOTION ENGINE // 60 FPS REAL-TIME TELEMETRY (DRAG TO ORBIT · DBL-TAP ZOOM)", 14 * dpr, 20 * dpr);
    ctx.fillStyle = "#39ff14"; ctx.fillText("RSS: " + (hf.rss_mb || 10) + "MB | GRID: " + (gc.grid_hz || 60.0) + "Hz | LOAD: " + (hf.load_1m || 0), 14 * dpr, 35 * dpr);

    ctx.fillStyle = "rgba(8,18,36,0.88)"; ctx.fillRect(8 * dpr, H - 52 * dpr, W - 16 * dpr, 44 * dpr);
    ctx.fillStyle = "#fbbf24"; ctx.fillText("LIVE 4K TELEMETRY STREAM // CARBON · ASTRA · ALSTRA · HYDROGEN · NEON", 14 * dpr, H - 38 * dpr);
    agvs.forEach(function(g, idx) {
      const p = (g.progress + t * 0.18) % 1;
      ctx.fillStyle = "#39ff14"; ctx.fillRect(14 * dpr + p * (W - 44 * dpr), H - 28 * dpr + (idx % 4) * 6 * dpr, 18 * dpr, 3 * dpr);
    });

    requestAnimationFrame(renderLoop);
  }

  syncTelemetry();
    ctx.strokeStyle = "rgba(14,116,144,0.22)";
    for (let g = -4; g <= 4; g++) { const p1 = proj3D(g * 0.8, 1.6, -4, cx, cy, fov), p2 = proj3D(g * 0.8, 1.6, 4, cx, cy, fov); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
    splats.forEach(function(sp, i) { const a = i * 0.23 + t * 0.85, p = proj3D(Math.cos(a) * 2.1 * zoom, Math.sin(t * 1.3 + i) * 0.65, Math.sin(a) * 2.1 * zoom, cx, cy, fov); ctx.fillStyle = "rgba(57,255,20,0.32)"; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, sp.sigma * p.k * 0.18), 0, Math.PI * 2); ctx.fill(); });
    core.forEach(function(c, idx) { const a = (idx / 5) * Math.PI * 2 + t * 0.65, p = proj3D(Math.cos(a) * 1.85 * zoom, Math.sin(t + idx) * 0.35, Math.sin(a) * 1.85 * zoom, cx, cy, fov); ctx.strokeStyle = c.color; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke(); const pkt = (t * 0.9 + idx * 0.2) % 1; ctx.fillStyle = "#fff"; ctx.fillRect(cx + (p.x - cx) * pkt - 2 * dpr, cy + (p.y - cy) * pkt - 2 * dpr, 4 * dpr, 4 * dpr); ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(c.node + "[" + c.region + "]", p.x + 8 * dpr, p.y + 4 * dpr); });
    ents.forEach(function(e, i) { const a = (i / ents.length) * Math.PI * 2 - t * 0.35, p = proj3D(Math.cos(a) * 3.1 * zoom, Math.cos(t * 0.8 + i) * 0.55, Math.sin(a) * 3.1 * zoom, cx, cy, fov); ctx.fillStyle = "#39ff14"; ctx.fillRect(p.x - 3 * dpr, p.y - 3 * dpr, 6 * dpr, 6 * dpr); ctx.fillStyle = "#7ef9ff"; ctx.fillText(":" + e.port, p.x + 6 * dpr, p.y + 3 * dpr); });
    const m90 = state.mmap_vault || {}; const pt = m90.path_tracing || {}; const dl = m90.dlss || {}; const xe = m90.xess || {};
    ctx.strokeStyle = "rgba(125,211,252,0.38)"; ctx.lineWidth = 1.2 * dpr;
    for (let r = 0; r < 6; r++) {
      const ra = t * 1.1 + r * 1.047;
      const bx = cx + Math.cos(ra) * 165 * dpr, by = cy + Math.sin(ra) * 115 * dpr;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.lineTo(cx + Math.cos(ra + 1.8) * 95 * dpr, cy + Math.sin(ra + 1.8) * 70 * dpr); ctx.stroke();
    }
    ctx.fillStyle = "#38bdf8"; ctx.fillText("MODEL-90 SPARSE: " + (m90.disk_used_kb || 4) + "KB DISK | " + (dl.mode || "DLSS_3.5") + " | " + (xe.preset || "XESS_1.3") + " | RT:" + (pt.rt_rays_m || 18.4) + "M RAYS", 14 * dpr, 50 * dpr);
    ctx.fillStyle = "#00f0ff"; ctx.fillText("4K 3D MOTION // 60FPS TELEMETRY (DRAG ROTATE · DBL-TAP ZOOM)", 14 * dpr, 20 * dpr);
    ctx.fillStyle = "rgba(8,18,36,0.88)"; ctx.fillRect(8 * dpr, H - 52 * dpr, W - 16 * dpr, 44 * dpr);
    agvs.forEach(function(g, idx) { const p = (g.progress + t * 0.18) % 1; ctx.fillStyle = "#39ff14"; ctx.fillRect(14 * dpr + p * (W - 44 * dpr), H - 28 * dpr + (idx % 4) * 6 * dpr, 18 * dpr, 3 * dpr); });
    requestAnimationFrame(renderLoop);
  }
  syncTelemetry(); setInterval(syncTelemetry, 1200); requestAnimationFrame(renderLoop);
})();
