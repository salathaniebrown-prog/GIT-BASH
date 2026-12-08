(() => {
  if (window.__astraVlaV118) return;
  window.__astraVlaV118 = true;

  let vlaState = {
    instruction: "grasp thermal core",
    dx: 0, dy: 0, dz: 0, yaw: 0,
    gripper: "GRASP",
    ts: 0
  };

  // 1. Add OpenVLA-7B Zero-Shot Prompt Input inside EMBODIED SIM-TO-REAL card
  const mountPrompt = () => {
    const s2r = document.getElementById("astra-sim2real-v115");
    if (!s2r || document.getElementById("vla-prompt-box")) return;

    const box = document.createElement("div");
    box.id = "vla-prompt-box";
    box.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.3);";
    box.innerHTML = `
      <div style="color:#00e5ff;font-weight:bold;font-size:8.5px;margin-bottom:3px;">OPENVLA-7B // ZERO-SHOT ACTION:</div>
      <div style="display:flex;gap:3px;">
        <input id="vla-inst-in" type="text" value="grasp thermal core" style="flex:1;min-width:0;background:rgba(0,0,0,0.7);border:1px solid rgba(0,229,255,0.45);color:#e0f7fa;padding:2px 5px;border-radius:3px;font-family:monospace;font-size:8.5px;" />
        <button id="vla-exec-btn" style="padding:2px 6px;background:rgba(0,229,255,0.22);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">ACT</button>
      </div>
      <div id="vla-dof-readout" style="font-size:8px;color:#ffd740;margin-top:3px;">7DOF: [0.00, 0.00, 0.00] // GRASP</div>
    `;
    s2r.appendChild(box);

    const runVla = async () => {
      const q = (document.getElementById("vla-inst-in").value || "align thermal core").trim();
      try {
        const r = await fetch("/api/vla-infer?q=" + encodeURIComponent(q));
        if (r.ok) applyPayload(await r.json());
      } catch (_) {}
    };

    document.getElementById("vla-exec-btn").onclick = runVla;
    document.getElementById("vla-inst-in").onkeydown = (e) => { if (e.key === "Enter") runVla(); };
  };

  function applyPayload(d) {
    if (!d || !Array.isArray(d.action_7dof)) return;
    const a = d.action_7dof;
    vlaState = {
      instruction: d.instruction || vlaState.instruction,
      dx: Number(a.at(0) || 0),
      dy: Number(a.at(1) || 0),
      dz: Number(a.at(2) || 0),
      yaw: Number(a.at(5) || 0),
      gripper: d.gripper_state || "OPEN",
      ts: d.ts || Date.now()
    };
    const rEl = document.getElementById("vla-dof-readout");
    if (rEl) {
      rEl.textContent = `7DOF: [${vlaState.dx.toFixed(2)}, ${vlaState.dy.toFixed(2)}, ${vlaState.dz.toFixed(2)}] // ${vlaState.gripper}`;
      rEl.style.color = vlaState.gripper === "GRASP" ? "#ffab40" : "#69f0ae";
    }
  }

  // 2. Poll live .json_vault/openvla_last_action.json every 2 seconds
  async function pollVlaJson() {
    try {
      const r = await fetch("/api/vla-action?t=" + Date.now());
      if (r.ok) applyPayload(await r.json());
    } catch (_) {}
  }
  pollVlaJson();
  setInterval(pollVlaJson, 2000);
  setTimeout(mountPrompt, 800);
  setInterval(mountPrompt, 2500);

  // 3. Render Live 7-DoF OpenVLA End-Effector Gimbal & Gripper Reticle over Thermal Terrain
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:12;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, curX = 0, curY = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; curX = w * 0.5; curY = h * 0.54; };
  resize();
  window.addEventListener("resize", resize);

  function renderReticle(now) {
    requestAnimationFrame(renderReticle);
    ctx.clearRect(0, 0, w, h);

    // Map 7-DoF dx, dy, dz offsets smoothly onto the spatial terrain target
    const targetX = w * 0.50 + vlaState.dx * w * 1.8;
    const targetY = h * 0.54 + vlaState.dy * h * 1.4 - vlaState.dz * 120;
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;

    const isGrasp = vlaState.gripper === "GRASP";
    const jawGap = isGrasp ? 7 : 18;
    const col = isGrasp ? "#ff9100" : "#00f0ff";

    // Tether line from Sim Core (top-center) -> Live 7-DoF Gripper Pose
    ctx.strokeStyle = "rgba(0, 240, 255, 0.32)";
    ctx.setLineDash(Array.of(3, 3));
    ctx.beginPath();
    ctx.moveTo(w * 0.50, h * 0.26);
    ctx.lineTo(curX, curY);
    ctx.stroke();
    ctx.setLineDash(Array.of());

    // Rotating 7-DoF Gimbal Ring
    ctx.save();
    ctx.translate(curX, curY);
    ctx.rotate(vlaState.yaw + Math.sin(now * 0.002) * 0.12);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Articulated Left & Right Parallel Gripper Jaws (clamps tight on GRASP, widens on OPEN)
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-jawGap - 6, -10); ctx.lineTo(-jawGap, -10); ctx.lineTo(-jawGap, 10); ctx.lineTo(-jawGap - 6, 10);
    ctx.moveTo(jawGap + 6, -10); ctx.lineTo(jawGap, -10); ctx.lineTo(jawGap, 10); ctx.lineTo(jawGap + 6, 10);
    ctx.stroke();
    ctx.restore();

    // Live Instruction & 7-DoF Vector HUD Callout
    ctx.font = "bold 8.5px monospace";
    ctx.fillStyle = col;
    ctx.fillText(`VLA-7DOF [${vlaState.gripper}] :: "${vlaState.instruction}"`, curX + 26, curY - 4);
    ctx.fillStyle = "#84ffff";
    ctx.fillText(`Δ(${vlaState.dx.toFixed(2)}, ${vlaState.dy.toFixed(2)}, ${vlaState.dz.toFixed(2)})`, curX + 26, curY + 7);
  }
  requestAnimationFrame(renderReticle);
})();
