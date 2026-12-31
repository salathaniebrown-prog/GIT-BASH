(function(){
  const style = document.createElement("style");
  style.id = "celestial-oled-lcd-style";
  style.textContent = `
    body.lcd-matrix::after {
      content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 99990;
      background: repeating-linear-gradient(90deg, rgba(255,0,60,0.03) 0px, rgba(0,255,140,0.03) 1px, rgba(0,170,255,0.03) 2px, transparent 3px);
      mix-blend-mode: screen;
    }
  `;
  document.head.appendChild(style);

  const cvs = document.createElement("canvas");
  cvs.id = "celestial-optical-layer";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:6;background:transparent !important;";
  document.body.appendChild(cvs);
  const ctx = cvs.getContext("2d");

  function resize(){ cvs.width = window.innerWidth; cvs.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);

  const modes = Array.of(
    { name: "OPTICS: OLED+LCD HYBRID", solar: 1.0, lunar: 0.85, lcd: true, filter: "contrast(1.38) saturate(1.52) brightness(1.08)" },
    { name: "OPTICS: SOLAR OLED", solar: 1.35, lunar: 0.4, lcd: false, filter: "contrast(1.45) saturate(1.65) brightness(1.14)" },
    { name: "OPTICS: LUNAR + PLANET", solar: 0.55, lunar: 1.25, lcd: false, filter: "contrast(1.36) saturate(1.48) brightness(1.06)" },
    { name: "OPTICS: LCD POLARIZED", solar: 0.85, lunar: 0.85, lcd: true, filter: "contrast(1.50) saturate(1.35) brightness(1.10)" }
  );
  let mIdx = 0;

  const btn = document.createElement("button");
  btn.style.cssText = "position:fixed;bottom:44px;left:12px;z-index:99999;background:#000000;color:#ffdd66;border:1px solid #ffdd66;border-radius:5px;padding:4px 9px;font-family:monospace;font-size:10.5px;font-weight:bold;box-shadow:0 0 12px rgba(255,221,102,0.38);cursor:pointer;";

  function applyOptics(i){
    const m = modes[i];
    btn.textContent = m.name;
    document.body.classList.toggle("lcd-matrix", m.lcd);
    const mainCvs = document.querySelector("canvas");
    if (mainCvs) mainCvs.style.filter = m.filter;
  }
  btn.onclick = () => { mIdx = (mIdx + 1) % modes.length; applyOptics(mIdx); };
  applyOptics(0);
  document.body.appendChild(btn);

  function renderOptics(){
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    const m = modes[mIdx];
    const t = Date.now() * 0.0007;

    // 1. Solar Self-Emissive OLED Corona (Top-Center-Left Optical Source)
    const sx = cvs.width * 0.28, sy = cvs.height * 0.22;
    const sGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 135 * m.solar);
    sGrad.addColorStop(0, "rgba(255, 245, 190, 0.42)");
    sGrad.addColorStop(0.3, "rgba(255, 175, 40, 0.16)");
    sGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sGrad;
    ctx.beginPath(); ctx.arc(sx, sy, 135 * m.solar, 0, Math.PI * 2); ctx.fill();

    // 2. Lunar Reflective Albedo Glow (Upper-Right Optical Source)
    const lx = cvs.width * 0.72, ly = cvs.height * 0.26;
    const lGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 105 * m.lunar);
    lGrad.addColorStop(0, "rgba(210, 240, 255, 0.34)");
    lGrad.addColorStop(0.45, "rgba(110, 190, 255, 0.12)");
    lGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lGrad;
    ctx.beginPath(); ctx.arc(lx, ly, 105 * m.lunar, 0, Math.PI * 2); ctx.fill();

    // 3. Orbiting Planetary Light Nodes (Kepler / Trappist Optical Refraction)
    const cx = cvs.width * 0.5, cy = cvs.height * 0.48;
    const bodies = Array.of(
      { r: 125, spd: 1.0, col: "rgba(0, 240, 255, 0.55)", sz: 4.5 },
      { r: 175, spd: -0.65, col: "rgba(0, 255, 150, 0.48)", sz: 5.5 },
      { r: 225, spd: 0.42, col: "rgba(255, 190, 80, 0.45)", sz: 4.0 }
    );
    bodies.forEach((b, idx) => {
      const a = t * b.spd + idx * 2.1;
      const px = cx + Math.cos(a) * b.r;
      const py = cy + Math.sin(a) * (b.r * 0.36);
      const pGrad = ctx.createRadialGradient(px, py, 1, px, py, b.sz * 5);
      pGrad.addColorStop(0, b.col);
      pGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pGrad;
      ctx.beginPath(); ctx.arc(px, py, b.sz * 5, 0, Math.PI * 2); ctx.fill();
    });

    requestAnimationFrame(renderOptics);
  }
  requestAnimationFrame(renderOptics);
})();