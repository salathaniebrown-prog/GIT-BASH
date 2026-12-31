(() => {
  if (window.__astraSim2RealV115) return;
  window.__astraSim2RealV115 = true;

  let domainRand = false;
  let rolloutCount = 1;

  // 1. Clean opaque fix for left & right cards so nothing bleeds through
  setInterval(() => {
    Array.of("astra-ue6-v106", "astra-sat-spine-v104", "astra-spine-v95").forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.background = "rgba(4, 10, 20, 0.97)";
    });
  }, 1500);

  // 2. Embodied AI Sim-to-Real Control Card (replaces NEURAL CORE SPINE cleanly)
  const mountSim2Real = () => {
    const oldSpine = document.getElementById("astra-spine-v95");
    if (oldSpine) oldSpine.style.display = "none";
    if (document.getElementById("astra-sim2real-v115")) return;

    const card = document.createElement("div");
    card.id = "astra-sim2real-v115";
    card.style.cssText = "position:fixed;top:418px;right:12px;width:202px;z-index:42;background:rgba(4,10,20,0.97);border:1px solid #00e676;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#e0f7fa;box-shadow:0 0 16px rgba(0,230,118,0.22);";
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;color:#00e676;font-weight:bold;border-bottom:1px solid rgba(0,230,118,0.35);padding-bottom:3px;margin-bottom:4px;">
        <span>EMBODIED SIM-TO-REAL</span>
        <span style="color:#ff5252;cursor:pointer;" onclick="this.closest('#astra-sim2real-v115').remove()">[X]</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
        <span>SIM ENGINE</span><span style="color:#84ffff;">UE6 + ISAAC-GYM</span>
        <span>REAL ANCHOR</span><span style="color:#ffd740;">GSO_EDGE // 8321</span>
        <span>POLICY FIDELITY</span><span id="s2r-fid" style="color:#00e676;">99.2% (0-GAP)</span>
        <span>SENSOR FUSION</span><span style="color:#b388ff;">RGB-D + IMU + LIDAR</span>
        <span>IK LOOP LATENCY</span><span id="s2r-lat" style="color:#ffab40;">4.1ms (240Hz)</span>
        <span>DOMAIN RAND</span><span id="s2r-dr" style="color:#84ffff;">NOMINAL</span>
      </div>
      <div style="display:flex;gap:4px;margin-top:5px;">
        <button id="btn-s2r-deploy" style="flex:1;padding:3px;background:rgba(0,230,118,0.22);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">SIM-&gt;REAL</button>
        <button id="btn-s2r-dr" style="flex:1;padding:3px;background:rgba(255,171,0,0.22);border:1px solid #ffab00;color:#ffd740;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">RAND: OFF</button>
      </div>
      <div id="s2r-log" style="font-size:8px;color:#69f0ae;margin-top:3px;">ROLLOUT #1 // REALITY GAP: 0.008</div>
    `;
    document.body.appendChild(card);

    document.getElementById("btn-s2r-deploy").onclick = () => {
      rolloutCount++;
      const fid = (98.8 + Math.random() * 1.1).toFixed(1);
      const lat = (3.4 + Math.random() * 1.6).toFixed(1);
      document.getElementById("s2r-fid").textContent = `${fid}% (SYNC)`;
      document.getElementById("s2r-lat").textContent = `${lat}ms (240Hz)`;
      document.getElementById("s2r-log").textContent = `ROLLOUT #${rolloutCount} // WEIGHTS DEPLOYED`;
      simPulse = 1.0;
    };

    document.getElementById("btn-s2r-dr").onclick = (e) => {
      domainRand = !domainRand;
      e.target.textContent = domainRand ? "RAND: ON" : "RAND: OFF";
      document.getElementById("s2r-dr").textContent = domainRand ? "ACTIVE (16X)" : "NOMINAL";
      document.getElementById("s2r-dr").style.color = domainRand ? "#ffab40" : "#84ffff";
    };
  };
  setTimeout(mountSim2Real, 700);
  setInterval(mountSim2Real, 2500);

  // 3. Spatial Sim-to-Real Trajectory Bridge & Kinematic Sensor Field Canvas
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:11;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, simPulse = 0.4;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  // 6 Embodied AI Inverse-Kinematics (IK) trajectory arcs bridging Sim Core -> Real Terrain
  const arcs = Array.from({ length: 6 }, (_, i) => ({
    phase: i / 6,
    spread: (i - 2.5) * 0.24
  }));

  function renderSim2Real(now) {
    requestAnimationFrame(renderSim2Real);
    const t = now * 0.001;
    ctx.clearRect(0, 0, w, h);

    const simX = w * 0.50, simY = h * 0.26;
    const realY = h * 0.54;
    if (simPulse > 0.25) simPulse *= 0.992;

    // A. Sim-to-Real Dual Trajectory Conduits (Cyan = Sim Policy, Emerald = Real Feedback)
    arcs.forEach((a, idx) => {
      a.phase = (a.phase + (domainRand ? 0.009 : 0.0045)) % 1;
      const rx = simX + a.spread * Math.min(w * 0.42, 180) + (domainRand ? Math.sin(t * 5 + idx) * 8 : 0);
      const ctrlX = (simX + rx) * 0.5 + a.spread * 45;
      const ctrlY = (simY + realY) * 0.5 - 18;

      ctx.strokeStyle = idx % 2 === 0 ? "rgba(0, 229, 255, 0.34)" : "rgba(0, 230, 118, 0.34)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(simX, simY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, rx, realY);
      ctx.stroke();

      // Forward Sim->Real Policy Token + Reverse Real->Sim Sensor Token
      const u = a.phase;
      const px = (1 - u) * (1 - u) * simX + 2 * (1 - u) * u * ctrlX + u * u * rx;
      const py = (1 - u) * (1 - u) * simY + 2 * (1 - u) * u * ctrlY + u * u * realY;

      ctx.fillStyle = idx % 2 === 0 ? "#00f0ff" : "#00e676";
      ctx.beginPath();
      ctx.arc(px, py, 2.5 + simPulse * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Ground contact sensor ring on the real-world thermal terrain
      ctx.strokeStyle = "rgba(0, 230, 118, 0.48)";
      ctx.beginPath();
      ctx.ellipse(rx, realY, 8 + simPulse * 5, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  requestAnimationFrame(renderSim2Real);
})();
