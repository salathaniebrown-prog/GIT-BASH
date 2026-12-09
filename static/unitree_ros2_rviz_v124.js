(() => {
  if (window.__astraUnitreeV124) return;
  window.__astraUnitreeV124 = true;

  let showTfAxes = true;
  let gaitMode = "VLA REACH"; // "IDLE", "WALK", "VLA REACH"
  let targetVec = { dx: 0.02, dy: -0.01, dz: 0.03, grip: "GRASP" };

  // Poll live OpenVLA 7-DoF action so the Unitree arm tracks real commands
  setInterval(async () => {
    try {
      const r = await fetch("/api/vla-action?t=" + Date.now());
      if (r.ok) {
        const d = await r.json();
        const a = d.action_7dof || Array.of(0, 0, 0, 0, 0, 0, 1);
        targetVec = {
          dx: Number(a.at(0)) || 0,
          dy: Number(a.at(1)) || 0,
          dz: Number(a.at(2)) || 0,
          grip: d.gripper_state || "OPEN"
        };
      }
    } catch (_) {}
  }, 1500);

  // 1. Mount ROS 2 + RViz2 Unitree Control Panel in Right Rail
  const mountRosCard = () => {
    const s2r = document.getElementById("astra-sim2real-v115");
    if (!s2r || document.getElementById("ros2-unitree-124")) return;

    const box = document.createElement("div");
    box.id = "ros2-unitree-124";
    box.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.4);font-size:8.5px;";
    box.innerHTML = `
      <div style="color:#00f0ff;font-weight:bold;">UNITREE-H1 // ROS2 + RVIZ2</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;margin-top:2px;">
        <span>ROS2 DDS</span><span style="color:#00e676;">JAZZY // /joint_states</span>
        <span>TF2 TREE</span><span id="ros-tf-st" style="color:#84ffff;">24 FRAMES (240Hz)</span>
        <span>GAIT / IK</span><span id="ros-gait-st" style="color:#ffd740;">VLA REACH</span>
      </div>
      <div style="display:flex;gap:4px;margin-top:4px;">
        <button id="btn-rviz-tf" style="flex:1;padding:2px;background:rgba(0,229,255,0.22);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">RVIZ TF: ON</button>
        <button id="btn-unitree-gait" style="flex:1;padding:2px;background:rgba(255,171,0,0.22);border:1px solid #ffab00;color:#ffd740;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">MODE: REACH</button>
      </div>
    `;
    s2r.appendChild(box);

    document.getElementById("btn-rviz-tf").onclick = (e) => {
      showTfAxes = !showTfAxes;
      e.target.textContent = showTfAxes ? "RVIZ TF: ON" : "RVIZ TF: OFF";
    };

    document.getElementById("btn-unitree-gait").onclick = (e) => {
      gaitMode = gaitMode === "VLA REACH" ? "WALK" : (gaitMode === "WALK" ? "IDLE" : "VLA REACH");
      e.target.textContent = `MODE: ${gaitMode.split(" ").at(-1)}`;
      document.getElementById("ros-gait-st").textContent = gaitMode;
    };
  };
  setTimeout(mountRosCard, 900);
  setInterval(mountRosCard, 2500);

  // 2. Giant Articulated Unitree Humanoid + Embedded Internal Core & RViz2 TF Canvas
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:13;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");

  let w = 0, h = 0;
  const resize = () => {
    w = innerWidth;
    h = innerHeight;
    cv.width = Math.floor(w * dpr);
    cv.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  // Draw RViz2 RGB Coordinate Frame (X=Red, Y=Green, Z=Blue) at any joint
  function drawTfAxis(x, y, ang, len) {
    if (!showTfAxes) return;
    const l = len || 11;
    ctx.lineWidth = 1.4;
    // X-axis (Red)
    ctx.strokeStyle = "#ff5252";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); ctx.stroke();
    // Y-axis (Green)
    ctx.strokeStyle = "#00e676";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang - 1.57) * l, y + Math.sin(ang - 1.57) * l); ctx.stroke();
    // Z-axis (Blue)
    ctx.strokeStyle = "#40c4ff";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - l); ctx.stroke();
  }

  function drawLimb(x1, y1, x2, y2, width, col) {
    ctx.strokeStyle = col || "rgba(0, 240, 255, 0.85)";
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Inner fiber-optic telemetry conduit inside limb
    ctx.strokeStyle = "rgba(255, 215, 64, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function renderUnitree(now) {
    requestAnimationFrame(renderUnitree);
    const t = now * 0.001;
    ctx.clearRect(0, 0, w, h);

    // Giant Unitree proportions anchored on the Thermal Floor (y=64%) up to Crown (y=15%)
    const cx = w * 0.50;
    const floorY = h * 0.64;
    const walkPhase = gaitMode === "WALK" ? Math.sin(t * 4.2) : Math.sin(t * 1.1) * 0.12;
    const bob = gaitMode === "WALK" ? Math.abs(Math.sin(t * 4.2)) * 5 : Math.sin(t * 1.8) * 2.5;

    const pelvisY = floorY - h * 0.19 - bob;
    const chestY = pelvisY - h * 0.16;
    const shoulderY = chestY - h * 0.04;
    const headY = shoulderY - h * 0.075;

    // A. RViz2 Floor Base Grid Ring & Ground Reaction Force (GRF) Pads
    ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, 76, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // B. Articulated Unitree Legs (Hip -> Knee -> Ankle -> Foot Pads on Thermal Floor)
    const hipW = 24;
    Array.of(-1, 1).forEach(side => {
      const stride = gaitMode === "WALK" ? walkPhase * side * 18 : 0;
      const lift = gaitMode === "WALK" ? Math.max(0, -walkPhase * side) * 10 : 0;
      const hx = cx + side * hipW;
      const kx = hx + side * 4 + stride * 0.55;
      const ky = (pelvisY + floorY) * 0.5 - lift * 0.5;
      const ax = hx + side * 6 + stride;
      const ay = floorY - 6 - lift;

      drawLimb(hx, pelvisY, kx, ky, 5.5, "rgba(0, 229, 255, 0.78)");
      drawLimb(kx, ky, ax, ay, 4.5, "rgba(0, 229, 255, 0.85)");

      // Foot contact pad
      ctx.strokeStyle = lift > 2 ? "#ffab40" : "#00e676";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ax - 9, ay, 18, 5);

      drawTfAxis(hx, pelvisY, 0, 9);
      drawTfAxis(kx, ky, 0, 9);
      drawTfAxis(ax, ay, 0, 9);
    });

    // C. Unitree Armored Exoskeleton Torso (Houses Internal Telemetry & Chest Core)
    const shW = 48;
    ctx.fillStyle = "rgba(4, 14, 28, 0.62)";
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - shW, shoulderY);
    ctx.lineTo(cx + shW, shoulderY);
    ctx.lineTo(cx + 28, pelvisY);
    ctx.lineTo(cx - 28, pelvisY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embedded Internal Reactor & Telemetry Readouts *Inside* the Unitree Chest
    const pulse = 12 + Math.sin(t * 4) * 2;
    const rg = ctx.createRadialGradient(cx, chestY, 2, cx, chestY, pulse * 1.9);
    rg.addColorStop(0, "#ffffff");
    rg.addColorStop(0.45, "#ff9100");
    rg.addColorStop(1, "rgba(255, 111, 0, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, chestY, pulse * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "bold 7.5px monospace";
    ctx.fillStyle = "#84ffff";
    ctx.textAlign = "center";
    ctx.fillText("CORE: 333 JSON // 1814 KEV", cx, chestY - 18);
    ctx.fillStyle = "#ffd740";
    ctx.fillText("SIM2REAL: 99.2% // 240Hz", cx, pelvisY - 8);
    ctx.textAlign = "left";

    // D. Unitree Head Dome + Sweeping 360° Head-LiDAR Fan
    ctx.fillStyle = "rgba(4, 16, 32, 0.85)";
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 17, headY - 16, 34, 26, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing Visor + Sweeping LiDAR Ray
    const scanAng = Math.sin(t * 3.2) * 0.65;
    ctx.fillStyle = "#00e676";
    ctx.fillRect(cx - 12, headY - 6, 24, 3.5);
    ctx.strokeStyle = "rgba(0, 230, 118, 0.28)";
    ctx.beginPath();
    ctx.moveTo(cx, headY - 4);
    ctx.lineTo(cx + Math.sin(scanAng) * 140, headY + 55);
    ctx.stroke();
    drawTfAxis(cx, headY - 18, 0, 10);

    // E. Articulated Arms: Left Stabilizer Arm + Right OpenVLA 7-DoF Manipulator Arm
    // Left arm
    const lShX = cx - shW, lElX = lShX - 14, lElY = shoulderY + 42 - walkPhase * 10;
    const lWrX = lElX - 6, lWrY = lElY + 38 - walkPhase * 12;
    drawLimb(lShX, shoulderY + 4, lElX, lElY, 4.5, "rgba(0, 229, 255, 0.8)");
    drawLimb(lElX, lElY, lWrX, lWrY, 3.8, "rgba(0, 229, 255, 0.85)");
    drawTfAxis(lShX, shoulderY + 4, 0, 9);
    drawTfAxis(lWrX, lWrY, 0, 9);

    // Right arm driven live by OpenVLA 7-DoF target vector
    const rShX = cx + shW;
    const reachX = rShX + 24 + targetVec.dx * 420;
    const reachY = shoulderY + 58 + targetVec.dy * 360 - targetVec.dz * 220;
    const rElX = (rShX + reachX) * 0.5 + 16;
    const rElY = (shoulderY + reachY) * 0.5 + 8;

    drawLimb(rShX, shoulderY + 4, rElX, rElY, 4.5, "#ffd740");
    drawLimb(rElX, rElY, reachX, reachY, 3.8, "#ff9100");
    drawTfAxis(rShX, shoulderY + 4, 0, 10);
    drawTfAxis(reachX, reachY, 0, 12);

    // Parallel Gripper Jaws at Right End-Effector
    const isGrasp = targetVec.grip === "GRASP";
    const jaw = isGrasp ? 4 : 11;
    ctx.strokeStyle = isGrasp ? "#ff5252" : "#00e676";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(reachX - jaw, reachY + 2); ctx.lineTo(reachX - jaw, reachY + 13);
    ctx.moveTo(reachX + jaw, reachY + 2); ctx.lineTo(reachX + jaw, reachY + 13);
    ctx.stroke();

    ctx.font = "bold 8px monospace";
    ctx.fillStyle = isGrasp ? "#ff5252" : "#00e676";
    ctx.fillText(`TCP [${targetVec.grip}]`, reachX + 14, reachY + 6);
  }
  requestAnimationFrame(renderUnitree);
})();
