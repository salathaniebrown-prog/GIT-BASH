(() => {
  if (window.__astraAnatomyV114) return;
  window.__astraAnatomyV114 = true;

  // 1. Retire redundant 4D/5D cube & v113 canvases so FPS jumps and center stage stays pure
  setTimeout(() => {
    Array.from(document.querySelectorAll("canvas")).forEach(c => {
      const z = c.style.zIndex;
      if (z === "9" || z === "10" || z === "12") c.style.display = "none";
    });
  }, 500);

  // 2. Unified Crown Humanoid + Full-Height Spinal Column + Body Nerve Mesh Canvas
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:11;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");

  let w = 0, h = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const nerves = Array.of(
    { tag: "AST::compile_mesh()", side: -1, yPct: 0.25, col: "#00f0ff", p: 0.10 },
    { tag: "TOKENS: 1,420/s", side: 1, yPct: 0.25, col: "#ffd740", p: 0.30 },
    { tag: "COIN: ED25519+HMAC", side: -1, yPct: 0.38, col: "#ff8c00", p: 0.55 },
    { tag: "TECH: QUANTUM-VEC", side: 1, yPct: 0.38, col: "#b388ff", p: 0.75 },
    { tag: "WORKFLOW: 0-ERR", side: -1, yPct: 0.51, col: "#00e676", p: 0.20 },
    { tag: "VAULT: 333 BLOCKS", side: 1, yPct: 0.51, col: "#84ffff", p: 0.65 }
  );

  function renderOrganism(now) {
    requestAnimationFrame(renderOrganism);
    const t = now * 0.001;
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.50;
    const sway = Math.sin(t * 0.85) * 3.5;
    const hx = cx + sway;

    // A. Crown Humanoid Head (Top-Center Above Everything)
    const headY = h * 0.145;
    const crownAura = ctx.createRadialGradient(hx, headY + 10, 6, hx, headY + 14, 95);
    crownAura.addColorStop(0, "rgba(255, 230, 140, 0.38)");
    crownAura.addColorStop(0.45, "rgba(0, 229, 255, 0.18)");
    crownAura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = crownAura;
    ctx.beginPath();
    ctx.arc(hx, headY + 14, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 1.4;
    for (let r = -5; r <= 5; r++) {
      const v = r / 5;
      const y = headY + v * 26;
      const rx = 20 * Math.cos(v * 1.25) * (1 - 0.18 * Math.max(0, v));
      if (rx <= 1) continue;
      ctx.beginPath();
      ctx.ellipse(hx, y, rx, rx * 0.25, 0, 0, Math.PI * 2);
      ctx.strokeStyle = Math.abs(v) < 0.15 ? "#ffd740" : "rgba(0, 240, 255, 0.82)";
      ctx.stroke();
    }

    // Luminous Cybernetic Visor Eyes
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#00f0ff";
    ctx.shadowBlur = 8;
    ctx.fillRect(hx - 11, headY - 4, 7.5, 2.8);
    ctx.fillRect(hx + 3.5, headY - 4, 7.5, 2.8);
    ctx.shadowBlur = 0;

    // Collarbone & Upper Shoulders Arching into the Board
    const shY = headY + 34;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.78)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - 7, headY + 25);
    ctx.lineTo(hx - 12, shY);
    ctx.lineTo(hx - 68, shY + 14);
    ctx.moveTo(hx + 7, headY + 25);
    ctx.lineTo(hx + 12, shY);
    ctx.lineTo(hx + 68, shY + 14);
    ctx.stroke();

    // B. Full-Height Luminous Spinal Column (Runs Vertically Through Entire Board)
    const spineTop = headY + 26;
    const spineBot = h * 0.68;
    const segs = 22;

    ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx - 3, spineTop);
    ctx.lineTo(cx - 3, spineBot);
    ctx.moveTo(hx + 3, spineTop);
    ctx.lineTo(cx + 3, spineBot);
    ctx.stroke();

    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const vx = hx * (1 - f) + cx * f + Math.sin(t * 2.2 - f * 6) * 1.8;
      const vy = spineTop + (spineBot - spineTop) * f;
      const pulse = Math.sin(t * 4 - f * 8) * 0.5 + 0.5;
      const vw = 8 + Math.sin(f * Math.PI) * 7;

      ctx.strokeStyle = pulse > 0.65 ? "#ffd740" : "rgba(0, 240, 255, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(vx - vw, vy);
      ctx.lineTo(vx + vw, vy);
      ctx.stroke();

      ctx.fillStyle = pulse > 0.7 ? "#ffffff" : "#ff9100";
      ctx.beginPath();
      ctx.arc(vx, vy, 2.0 + pulse * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // C. Rib-Lattice & Coding / Token / Crypto Nerve Branches into the Body Mesh
    nerves.forEach(n => {
      n.p = (n.p + 0.007) % 1;
      const ny = h * n.yPct;
      const sx = cx + n.side * 10;
      const mx = cx + n.side * Math.min(72, w * 0.15);
      const ex = cx + n.side * Math.min(148, w * 0.28);

      ctx.strokeStyle = n.col;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, ny - 6);
      ctx.quadraticCurveTo(mx, ny - 14, ex, ny + 6);
      ctx.stroke();

      const u = n.p;
      const px = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex;
      const py = (1 - u) * (1 - u) * (ny - 6) + 2 * (1 - u) * u * (ny - 14) + u * u * (ny + 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 8.5px monospace";
      ctx.fillStyle = n.col;
      ctx.textAlign = n.side > 0 ? "left" : "right";
      ctx.fillText(n.tag, ex + n.side * 5, ny + 9);
      ctx.textAlign = "left";
    });
  }
  requestAnimationFrame(renderOrganism);
})();
