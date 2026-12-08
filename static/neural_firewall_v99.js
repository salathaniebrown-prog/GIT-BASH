(() => {
  if (window.__astraFirewallV99) return;
  window.__astraFirewallV99 = true;

  // 1. Auto-expand FULL MATRIX & LAYER CONTROL drawer if collapsed
  setInterval(() => {
    const mBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "MATRIX");
    const drawer = Array.from(document.querySelectorAll("div")).find(d => d.textContent.includes("FULL MATRIX & LAYER CONTROL"));
    if (drawer && drawer.getBoundingClientRect().height < 40 && mBtn) mBtn.click();
  }, 2000);

  // 2. Direct Browser RTT Latency Probe (fixes E2E API SYNC without needing extra Python routes)
  async function measureE2E() {
    const endpoints = Array.of("/api/real", "/api/git-status");
    let ok = 0, totalMs = 0;
    for (const ep of endpoints) {
      const t0 = performance.now();
      try {
        const r = await fetch(ep + "?t=" + Date.now());
        if (r.ok) { ok++; totalMs += Math.round(performance.now() - t0); }
      } catch (_) {}
    }
    const valEl = document.getElementById("sp-e2e-val");
    if (valEl) {
      const avg = ok > 0 ? Math.round(totalMs / ok) : 0;
      valEl.textContent = `${ok}/${endpoints.length} LIVE (${avg}ms)`;
      valEl.style.color = ok === endpoints.length ? "#00e676" : "#ffab40";
    }
  }
  measureE2E();
  setInterval(measureE2E, 4000);

  // 3. Add THREAT INTERCEPTOR status row to NEURAL CORE SPINE
  setInterval(() => {
    const spine = document.getElementById("astra-spine-v95");
    if (!spine || document.getElementById("sp-fw-row")) return;
    const grid = spine.querySelector("div:nth-child(2)");
    if (!grid) return;
    const l = document.createElement("span");
    l.id = "sp-fw-row";
    l.textContent = "NEURAL FIREWALL";
    const v = document.createElement("span");
    v.id = "sp-fw-val";
    v.style.color = "#00e5ff";
    v.textContent = "ARMED // 1814 KEV";
    grid.appendChild(l);
    grid.appendChild(v);
  }, 1200);

  // 4. Spatial Beam Emitter & Threat Targeting Reticle Canvas
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:11;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, interceptPulse = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  // Traveling telemetry packets between Core (top-center) and Ground/Orbital anchors
  const packets = Array.from({ length: 14 }, (_, i) => ({
    prog: i / 14,
    speed: 0.004 + (i % 4) * 0.0015,
    lane: (i % 5) - 2
  }));

  setInterval(() => {
    const hasBreach = document.body.innerText.includes("BREACH");
    const fwVal = document.getElementById("sp-fw-val");
    if (hasBreach) {
      interceptPulse = 1.0;
      if (fwVal) { fwVal.textContent = "INTERCEPTING BREACH"; fwVal.style.color = "#ff5252"; }
    } else if (fwVal) {
      fwVal.textContent = "ARMED // 1814 KEV";
      fwVal.style.color = "#00e5ff";
    }
  }, 3000);

  function render(t) {
    requestAnimationFrame(render);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5, coreY = h * 0.26, groundY = h * 0.62;

    // A. Orbital Telemetry Beam Emitter (traveling data photons along curved conduits)
    packets.forEach(p => {
      p.prog = (p.prog + p.speed) % 1;
      const spread = p.lane * (w * 0.14);
      const x = cx + spread * Math.sin(p.prog * Math.PI);
      const y = coreY + (groundY - coreY) * p.prog;

      ctx.fillStyle = p.lane === 0 ? "#84ffff" : "#ffd740";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // B. Autonomous Neural Firewall Targeting Reticle & Counter-Measure Beam
    if (interceptPulse > 0.02) {
      interceptPulse *= 0.985;
      const tx = w * 0.34, ty = h * 0.48;
      const rot = t * 0.004;

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(255, 82, 82, ${interceptPulse})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      // Cyan counter-measure beam from Core -> Threat Node
      ctx.beginPath();
      ctx.moveTo(cx, coreY);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = `rgba(0, 229, 255, ${interceptPulse * 0.85})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  render(0);
})();
