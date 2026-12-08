(() => {
  if (window.__astraHumanoidV113) return;
  window.__astraHumanoidV113 = true;

  // 1. Hide the 5D wireframe cube (zIndex 10) so the Thermal Humanoid Assistant owns center stage
  setTimeout(() => {
    Array.from(document.querySelectorAll("canvas")).forEach(c => {
      if (c.style.zIndex === "10") c.style.display = "none";
    });
  }, 600);

  // 2. Full Center-Stage Thermal-to-Humanoid Hologram + Live Coding/Token/Crypto Traces
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");

  let w = 0, h = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  // Live coding, token usage, crypto coin & tech discovery trace packets
  const streams = Array.of(
    { tag: "AST::compile_mesh()", side: -1, yOff: -48, col: "#00f0ff", prog: 0.1 },
    { tag: "TOKENS: 1,420 tok/s", side: 1, yOff: -42, col: "#ffd740", prog: 0.35 },
    { tag: "COIN_SEAL: ED25519+HMAC", side: -1, yOff: 12, col: "#ff8c00", prog: 0.6 },
    { tag: "TECH_DISC: QUANTUM-VEC", side: 1, yOff: 18, col: "#b388ff", prog: 0.85 },
    { tag: "GIT_FLOW: 0-ERR // SYNC", side: -1, yOff: 68, col: "#00e676", prog: 0.25 },
    { tag: "VAULT_HASH: 333 BLOCKS", side: 1, yOff: 72, col: "#84ffff", prog: 0.5 }
  );

  function drawThermalHumanoid(t) {
    const cx = w * 0.50;
    const headY = h * 0.21;
    const chestY = h * 0.34;
    const sway = Math.sin(t * 0.9) * 4;
    const breath = Math.sin(t * 1.8) * 2.5;

    // A. Thermal Heat-Sensor Aura (Outer Cool Cyan -> Mid Amber -> Hot Core)
    const aura = ctx.createRadialGradient(cx + sway, chestY - 15, 8, cx + sway, chestY - 10, 125);
    aura.addColorStop(0, "rgba(255, 220, 110, 0.30)");
    aura.addColorStop(0.38, "rgba(255, 110, 20, 0.16)");
    aura.addColorStop(0.72, "rgba(0, 229, 255, 0.10)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx + sway, chestY - 10, 125, 0, Math.PI * 2);
    ctx.fill();

    // B. Sculpted Humanoid Head & Cranial Mesh Contours
    const hx = cx + sway;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.72)";
    ctx.lineWidth = 1.2;
    for (let r = -5; r <= 5; r++) {
      const v = r / 5;
      const y = headY + v * 28;
      const rx = 21 * Math.cos(v * 1.28) * (1 - 0.16 * Math.max(0, v));
      if (rx <= 1) continue;
      ctx.beginPath();
      ctx.ellipse(hx, y, rx, rx * 0.24, 0, 0, Math.PI * 2);
      ctx.strokeStyle = Math.abs(v) < 0.2 ? "rgba(255, 215, 64, 0.85)" : "rgba(0, 240, 255, 0.52)";
      ctx.stroke();
    }

    // Glowing Optical Visor & Neural Crown
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(hx - 11, headY - 5, 7, 2.5);
    ctx.fillRect(hx + 4, headY - 5, 7, 2.5);
    ctx.strokeStyle = "#ff8c00";
    ctx.beginPath();
    ctx.moveTo(hx - 14, headY - 6);
    ctx.lineTo(hx + 14, headY - 6);
    ctx.stroke();

    // C. Articulated Neck, Shoulders & Torso Wireframe Lattice
    const sy = chestY - 22 + breath * 0.4;
    ctx.strokeStyle = "rgba(0, 229, 255, 0.65)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    // Neck struts
    ctx.moveTo(hx - 8, headY + 26); ctx.lineTo(hx - 12, sy);
    ctx.moveTo(hx + 8, headY + 26); ctx.lineTo(hx + 12, sy);
    // Broad cybernetic shoulders & clavicle
    ctx.moveTo(hx - 54, sy + 14); ctx.lineTo(hx - 12, sy);
    ctx.lineTo(hx + 12, sy); ctx.lineTo(hx + 54, sy + 14);
    // Ribcage / Torso taper
    ctx.lineTo(hx + 36, chestY + 52);
    ctx.lineTo(hx - 36, chestY + 52);
    ctx.closePath();
    ctx.stroke();

    // Thermal Rib Contours (Heat-map gradient from shoulders to core)
    for (let k = 0; k < 5; k++) {
      const ry = sy + 12 + k * 11;
      const rw = 46 - k * 3.5;
      ctx.beginPath();
      ctx.ellipse(hx, ry, rw, 6, 0, 0, Math.PI);
      ctx.strokeStyle = k === 2 ? "rgba(255, 140, 0, 0.78)" : "rgba(0, 229, 255, 0.38)";
      ctx.stroke();
    }

    // D. Central Spine & Chest Arc-Core Reactor
    ctx.strokeStyle = "#ffd740";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, headY + 26);
    ctx.lineTo(hx, chestY + 54);
    ctx.stroke();

    const coreR = 11 + Math.sin(t * 4) * 1.8;
    const cg = ctx.createRadialGradient(hx, chestY + 6, 1, hx, chestY + 6, coreR * 1.8);
    cg.addColorStop(0, "#ffffff");
    cg.addColorStop(0.45, "#ff9100");
    cg.addColorStop(1, "rgba(255, 111, 0, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(hx, chestY + 6, coreR * 1.8, 0, Math.PI * 2);
    ctx.fill();

    // E. Coding, Token Usage, Crypto Coins & Tech Discovery Trace Conduits
    streams.forEach(s => {
      s.prog = (s.prog + 0.006) % 1;
      const sx = hx + s.side * 44;
      const sy0 = chestY + s.yOff * 0.45;
      const ex = hx + s.side * Math.min(165, w * 0.30);
      const ey = chestY + s.yOff;

      ctx.strokeStyle = s.col;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy0);
      ctx.lineTo(sx + s.side * 18, ey);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Traveling data photon along the coding/crypto trace
      const px = sx + (ex - sx) * s.prog;
      const py = sy0 + (ey - sy0) * Math.min(1, s.prog * 1.6);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp telemetry label at conduit endpoint
      ctx.font = "bold 8.5px monospace";
      ctx.fillStyle = s.col;
      ctx.textAlign = s.side > 0 ? "left" : "right";
      ctx.fillText(s.tag, ex + s.side * 5, ey + 3);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    });
  }

  function loop(now) {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, w, h);
    drawThermalHumanoid(now * 0.001);
  }
  loop(0);
})();
