(() => {
  if (window.__astraOpenVlaV116) return;
  window.__astraOpenVlaV116 = true;

  let targetX = 0.50, targetY = 0.55, gripOpen = true, stepCount = 0;
  let actionVec = "+0.02, -0.01, +0.04 | OPEN";

  // 1. Extend EMBODIED SIM-TO-REAL Card with OpenVLA-7B + DINOv2/SigLIP + 7-DoF Action Readout
  const mountOpenVla = () => {
    const s2r = document.getElementById("astra-sim2real-v115");
    if (!s2r || document.getElementById("vla-sec-116")) return;

    const sec = document.createElement("div");
    sec.id = "vla-sec-116";
    sec.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.35);font-size:8.5px;line-height:1.4;";
    sec.innerHTML = `
      <div style="color:#ffd740;font-weight:bold;">OPENVLA-7B // ZERO-SHOT VLA:</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
        <span>BACKBONE</span><span style="color:#84ffff;">LLAMA2-7B + DINO+SIGLIP</span>
        <span>MODE</span><span style="color:#00e676;">ZERO-SHOT 7-DOF</span>
      </div>
      <div id="vla-vec" style="margin-top:3px;padding:2px 4px;background:rgba(0,229,255,0.1);border-left:2px solid #ffd740;color:#ffe57f;font-size:8px;">
        ACT: ${actionVec}
      </div>
      <div style="display:flex;gap:4px;margin-top:4px;">
        <button id="btn-vla-step" style="flex:1;padding:2px 4px;background:rgba(255,215,64,0.22);border:1px solid #ffd740;color:#ffe57f;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">VLA STEP</button>
        <button id="btn-vla-grip" style="flex:1;padding:2px 4px;background:rgba(0,229,255,0.22);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">GRIP: OPEN</button>
      </div>
    `;
    s2r.appendChild(sec);

    const triggerVla = (promptHint) => {
      stepCount++;
      const dx = ((Math.random() - 0.5) * 0.16).toFixed(2);
      const dy = ((Math.random() - 0.5) * 0.12).toFixed(2);
      const dz = ((Math.random() - 0.5) * 0.14).toFixed(2);
      targetX = Math.max(0.28, Math.min(0.72, 0.50 + parseFloat(dx) * 1.4));
      targetY = Math.max(0.46, Math.min(0.64, 0.55 + parseFloat(dy) * 0.9));
      if (promptHint && /grasp|close|grab|lock/i.test(promptHint)) gripOpen = false;
      else if (promptHint && /open|release|drop/i.test(promptHint)) gripOpen = true;
      else gripOpen = !gripOpen;

      const gBtn = document.getElementById("btn-vla-grip");
      if (gBtn) gBtn.textContent = gripOpen ? "GRIP: OPEN" : "GRIP: LOCKED";
      actionVec = `${dx}, ${dy}, ${dz} | ${gripOpen ? "OPEN" : "GRASP"}`;
      const vEl = document.getElementById("vla-vec");
      if (vEl) vEl.textContent = `#${stepCount} ACT: ${actionVec}`;
    };

    document.getElementById("btn-vla-step").onclick = () => triggerVla();
    document.getElementById("btn-vla-grip").onclick = (e) => {
      gripOpen = !gripOpen;
      e.target.textContent = gripOpen ? "GRIP: OPEN" : "GRIP: LOCKED";
    };

    // Hook language prompts from Ask ASTRA input bar into Zero-Shot OpenVLA execution
    const cmdIn = document.getElementById("astra-cmd-in");
    if (cmdIn && !cmdIn.__vlaHooked) {
      cmdIn.__vlaHooked = true;
      cmdIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && cmdIn.value.trim()) triggerVla(cmdIn.value.trim());
      });
    }
  };

  setTimeout(mountOpenVla, 900);
  setInterval(mountOpenVla, 2500);

  // 2. Spatial 7-DoF End-Effector Gimbal & Vision-Encoder Attention Patch on Terrain
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:12;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, curX = 0.50, curY = 0.55;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  function drawGimbal(now) {
    requestAnimationFrame(drawGimbal);
    const t = now * 0.002;
    ctx.clearRect(0, 0, w, h);

    // Smooth PD-controller interpolation toward target 7-DoF pose
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    const gx = w * curX;
    const gy = h * curY;

    // DINOv2 + SigLIP Vision Encoder Attention Bounding Reticle
    const boxR = 22 + Math.sin(t * 2) * 2;
    ctx.strokeStyle = gripOpen ? "rgba(0, 229, 255, 0.75)" : "rgba(255, 215, 64, 0.9)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx - boxR, gy - boxR * 0.65, boxR * 2, boxR * 1.3);

    // 3-Axis End-Effector Coordinate Triad (X=Red, Y=Green, Z=Cyan)
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx + 18, gy);
    ctx.strokeStyle = "#ff5252"; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 18);
    ctx.strokeStyle = "#00e676"; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 11, gy + 10);
    ctx.strokeStyle = "#00e5ff"; ctx.stroke();

    // Articulated Parallel-Jaw Gripper Claws
    const jaw = gripOpen ? 10 : 3;
    ctx.strokeStyle = gripOpen ? "#84ffff" : "#ffab00";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx - jaw, gy - 6); ctx.lineTo(gx - jaw, gy + 6);
    ctx.moveTo(gx + jaw, gy - 6); ctx.lineTo(gx + jaw, gy + 6);
    ctx.stroke();

    ctx.font = "bold 8px monospace";
    ctx.fillStyle = "#ffe57f";
    ctx.fillText(`VLA-7DOF [${gripOpen ? "OPEN" : "GRASP"}]`, gx + boxR + 5, gy - 2);
  }
  requestAnimationFrame(drawGimbal);
})();
