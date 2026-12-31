(() => {
  if (window.__astraDecisionV109) return;
  window.__astraDecisionV109 = true;

  let autoDecide = true;
  const traces = Array.of();

  // 1. Mount KNOWLEDGE TRACES + DECISION ENGINE Panel (docked cleanly below REAL-DATA HYPER-MESH)
  const panel = document.createElement("div");
  panel.id = "astra-decision-v109";
  panel.style.cssText = "position:fixed;top:618px;left:12px;width:236px;z-index:40;background:rgba(4,10,20,0.95);border:1px solid #00e676;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#e0f7fa;box-shadow:0 0 16px rgba(0,230,118,0.2);";
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;color:#00e676;font-weight:bold;border-bottom:1px solid rgba(0,230,118,0.3);padding-bottom:3px;margin-bottom:4px;">
      <span>KNOWLEDGE TRACES + DECISION</span>
      <span style="color:#ff5252;cursor:pointer;" onclick="this.closest('#astra-decision-v109').remove()">[X]</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
      <span>ACTIVE TRACES</span><span id="kd-count" style="color:#84ffff;">0 PATHS</span>
      <span>CONFIDENCE</span><span id="kd-conf" style="color:#ffd740;">96.8%</span>
      <span>POLICY STATE</span><span id="kd-state" style="color:#69f0ae;">NOMINAL_GUARD</span>
    </div>
    <div id="kd-rationale" style="margin-top:4px;padding:3px 5px;background:rgba(0,230,118,0.08);border-left:2px solid #00e676;color:#b2ebf2;font-size:8.5px;line-height:1.35;">
      TRACE: Monitoring 5D core + OS telemetry...
    </div>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <button id="btn-auto-109" style="flex:1;padding:2px 4px;background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">AUTO: ON</button>
      <button id="btn-step-109" style="flex:1;padding:2px 4px;background:rgba(0,229,255,0.2);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">EVALUATE NOW</button>
    </div>
  `;
  document.body.appendChild(panel);

  // 2. Spatial Knowledge Trace Canvas (draws persistent glowing decision pathways)
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:12;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  function addTrace(label, targetXRatio, targetYRatio, color) {
    traces.push({
      label,
      x1: w * 0.5,
      y1: h * 0.25,
      x2: w * targetXRatio,
      y2: h * targetYRatio,
      color: color || "#00e676",
      life: 1.0
    });
    if (traces.length > 10) traces.shift();
    const cEl = document.getElementById("kd-count");
    if (cEl) cEl.textContent = `${traces.length} PATHS`;
  }

  // Record traces whenever user interacts with key HUD controls
  setTimeout(() => {
    const hooks = Array.of(
      Array.of("btn-shed-ram", "RAM_SHED_TRACE", 0.22, 0.52, "#00e676"),
      Array.of("btn-verify-coin", "CRYPTO_SEAL_TRACE", 0.78, 0.45, "#84ffff"),
      Array.of("btn-vision-json", "MANIFEST_BUILD_TRACE", 0.82, 0.22, "#ffd740"),
      Array.of("btn-fix-mesh-107", "TOPOLOGY_HEAL_TRACE", 0.22, 0.18, "#b388ff")
    );
    hooks.forEach(([id, lbl, rx, ry, col]) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => addTrace(lbl, rx, ry, col));
    });
  }, 1500);

  // 3. Autonomous Decision Evaluation Loop
  function evaluateDecision(manual) {
    const txt = document.body.innerText;
    const mLd = txt.match(/LD\s+([\d.]+)/);
    const ld = mLd ? parseFloat(mLd.at(1)) : 2.0;
    const breach = txt.includes("BREACH");

    const stEl = document.getElementById("kd-state");
    const ratEl = document.getElementById("kd-rationale");
    const confEl = document.getElementById("kd-conf");
    if (!stEl || !ratEl) return;

    if (breach) {
      stEl.textContent = "MITIGATE_BREACH";
      stEl.style.color = "#ff5252";
      confEl.textContent = "99.1%";
      ratEl.textContent = "DECISION: Breach vector isolated -> tracing causal root & dispatching heal.";
      addTrace("BREACH_INTERCEPT", 0.34, 0.48, "#ff5252");
      if (autoDecide) {
        const healBtn = Array.from(document.querySelectorAll("button")).find(b => /HEAL/i.test(b.textContent));
        if (healBtn) healBtn.click();
      }
    } else if (ld > 11.5) {
      stEl.textContent = "LOAD_SHED_POLICY";
      stEl.style.color = "#ffab40";
      confEl.textContent = "94.5%";
      ratEl.textContent = `DECISION: OS Load ${ld.toFixed(2)} elevated -> compacting buffers & holding HLOD proxy.`;
      addTrace("LOAD_BALANCER", 0.24, 0.54, "#ffab40");
      if (autoDecide && !manual) {
        const shed = document.getElementById("btn-shed-ram");
        if (shed) shed.click();
      }
    } else {
      stEl.textContent = "NOMINAL_GUARD";
      stEl.style.color = "#69f0ae";
      confEl.textContent = "98.2%";
      ratEl.textContent = `DECISION: All 5 nodes synced (LD ${ld.toFixed(2)}) -> maintaining 5D vault coherence.`;
      addTrace("COHERENCE_PULSE", 0.68, 0.56, "#00e5ff");
    }
  }

  document.getElementById("btn-auto-109").onclick = (e) => {
    autoDecide = !autoDecide;
    e.target.textContent = autoDecide ? "AUTO: ON" : "AUTO: OFF";
    e.target.style.color = autoDecide ? "#69f0ae" : "#ffab40";
  };

  document.getElementById("btn-step-109").onclick = () => evaluateDecision(true);

  setTimeout(() => evaluateDecision(false), 1800);
  setInterval(() => evaluateDecision(false), 8000);

  function drawTraces() {
    requestAnimationFrame(drawTraces);
    ctx.clearRect(0, 0, w, h);
    for (let i = traces.length - 1; i >= 0; i--) {
      const tr = traces.at(i);
      tr.life -= 0.0025;
      ctx.globalAlpha = Math.max(0, tr.life * 0.78);
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 1.3;
      ctx.setLineDash(Array.of(4, 4));
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.quadraticCurveTo((tr.x1 + tr.x2) * 0.5, tr.y1 - 30, tr.x2, tr.y2);
      ctx.stroke();
      ctx.setLineDash(Array.of());

      ctx.fillStyle = tr.color;
      ctx.beginPath();
      ctx.arc(tr.x2, tr.y2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 8.5px monospace";
      ctx.fillText(tr.label, tr.x2 + 6, tr.y2 - 4);
      ctx.globalAlpha = 1;
      if (tr.life <= 0) traces.splice(i, 1);
    }
  }
  drawTraces();
})();
