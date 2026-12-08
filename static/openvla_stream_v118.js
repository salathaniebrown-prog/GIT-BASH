(() => {
  if (window.__astraVlaStreamV118) return;
  window.__astraVlaStreamV118 = true;

  let vlaState = {
    instruction: "grasp thermal core",
    action_7dof: Array.of(0.02, -0.01, 0.03, 0, 0, 0.04, 0.0),
    gripper_state: "GRASP"
  };

  // 1. Mount Live OpenVLA 7-DoF Stream Readout & Zero-Shot Prompt Input inside EMBODIED SIM-TO-REAL
  const mountVlaUi = () => {
    const card = document.getElementById("astra-sim2real-v115");
    if (!card || document.getElementById("vla-118-box")) return;

    const box = document.createElement("div");
    box.id = "vla-118-box";
    box.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.3);font-size:8.5px;";
    box.innerHTML = `
      <div style="color:#ffd740;font-weight:bold;">OPENVLA-7B // LLAMA2 + DINOV2</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;margin-top:2px;">
        <span>7-DOF VECTOR</span><span id="vla-vec" style="color:#84ffff;">0.02, -0.01, 0.03</span>
        <span>END-EFFECTOR</span><span id="vla-grip" style="color:#ff5252;font-weight:bold;">GRASP</span>
      </div>
      <div style="display:flex;gap:3px;margin-top:4px;">
        <input id="vla-cmd-in" type="text" placeholder="VLA cmd (e.g. pick node 4)..." style="flex:1;min-width:0;background:rgba(0,0,0,0.75);border:1px solid rgba(0,229,255,0.45);color:#e0f7fa;padding:2px 4px;font-family:monospace;font-size:8px;border-radius:3px;" />
        <button id="vla-send-btn" style="padding:2px 5px;background:rgba(0,229,255,0.22);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">ACT</button>
      </div>
      <div id="vla-inst-lbl" style="color:#b2ebf2;font-size:8px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">CMD: "grasp thermal core"</div>
    `;
    card.appendChild(box);

    const dispatchCmd = async () => {
      const inp = document.getElementById("vla-cmd-in");
      const q = (inp && inp.value.trim()) || "";
      if (!q) return;
      const r = await fetch("/api/vla-action?cmd=" + encodeURIComponent(q));
      if (r.ok) {
        vlaState = await r.json();
        updateLabels();
      }
      inp.value = "";
    };

    document.getElementById("vla-send-btn").onclick = dispatchCmd;
    document.getElementById("vla-cmd-in").onkeydown = (e) => { if (e.key === "Enter") dispatchCmd(); };
  };

  function updateLabels() {
    const a = vlaState.action_7dof || Array.of(0, 0, 0, 0, 0, 0, 1);
    const vEl = document.getElementById("vla-vec");
    if (vEl) vEl.textContent = `${Number(a.at(0)).toFixed(2)}, ${Number(a.at(1)).toFixed(2)}, ${Number(a.at(2)).toFixed(2)}`;
    const gEl = document.getElementById("vla-grip");
    if (gEl) {
      gEl.textContent = vlaState.gripper_state || "OPEN";
      gEl.style.color = vlaState.gripper_state === "GRASP" ? "#ff5252" : "#00e676";
    }
    const iEl = document.getElementById("vla-inst-lbl");
    if (iEl) iEl.textContent = `CMD: "${vlaState.instruction || "idle"}"`;
  }

  // 2. Poll live .json_vault/openvla_last_action.json via /api/vla-action every 1.5s
  async function pollVla() {
    try {
      const r = await fetch("/api/vla-action?t=" + Date.now());
      if (r.ok) {
        vlaState = await r.json();
        updateLabels();
      }
    } catch (_) {}
  }
  setTimeout(mountVlaUi, 900);
  setInterval(mountVlaUi, 2500);
  pollVla();
  setInterval(pollVla, 1500);

  // 3. Live 7-DoF Spatial Gripper Reticle driven by openvla_last_action.json
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:12;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  function drawGripper(now) {
    requestAnimationFrame(drawGripper);
    ctx.clearRect(0, 0, w, h);

    const a = vlaState.action_7dof || Array.of(0, 0, 0, 0, 0, 0, 1);
    const dx = Number(a.at(0)) || 0;
    const dy = Number(a.at(1)) || 0;
    const dz = Number(a.at(2)) || 0;
    const yaw = Number(a.at(5)) || 0;
    const isGrasp = vlaState.gripper_state === "GRASP";

    // Map 7-DoF Δx, Δy, Δz onto the 3D thermal terrain target point
    const gx = w * 0.50 + dx * 1400 + Math.sin(now * 0.002) * 4;
    const gy = h * 0.52 + dy * 1100 - dz * 600;
    const jawGap = isGrasp ? 7 : 18;
    const col = isGrasp ? "#ff5252" : "#00e676";

    // Kinematic tether from Core -> 7-DoF End-Effector
    ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
    ctx.setLineDash(Array.of(3, 3));
    ctx.beginPath();
    ctx.moveTo(w * 0.50, h * 0.26);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.setLineDash(Array.of());

    // Rotating 7-DoF Gimbal Ring & Articulated Gripper Jaws
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(yaw * 4);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Left & Right Parallel Gripper Jaws
    ctx.fillStyle = col;
    ctx.fillRect(-jawGap - 4, -9, 3.5, 18);
    ctx.fillRect(jawGap + 0.5, -9, 3.5, 18);
    ctx.restore();

    // Crisp 7-DoF HUD Tag beside Reticle
    ctx.font = "bold 8.5px monospace";
    ctx.fillStyle = col;
    ctx.fillText(`VLA-7DOF [${vlaState.gripper_state}] (${dx.toFixed(2)}, ${dy.toFixed(2)}, ${dz.toFixed(2)})`, gx + 26, gy + 3);
  }
  requestAnimationFrame(drawGripper);
})();
