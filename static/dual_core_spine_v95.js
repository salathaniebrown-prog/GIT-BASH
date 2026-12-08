(() => {
  if (window.__astraCoreSpineV95) return;
  window.__astraCoreSpineV95 = true;

  // 1. Fix "NaN JSON" in REAL-DATA HYPER-MESH by syncing from the top "JSONS xxx" badge
  setInterval(() => {
    const nEl = document.getElementById("th-net");
    const jBadge = Array.from(document.querySelectorAll("div,span,button")).find(e => /^JSONS\s+\d+/.test(e.textContent.trim()));
    if (nEl && jBadge && nEl.textContent.includes("NaN")) {
      const cnt = jBadge.textContent.trim().replace("JSONS ", "");
      nEl.textContent = nEl.textContent.replace("NaN", cnt);
    }
  }, 1500);

  // 2. Inner Counter-Rotating Harmonic Sub-Core Canvas
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, boost = 1.0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const innerPts = Array.from({ length: 12 }, (_, i) => {
    const phi = Math.acos(-1 + (2 * i) / 12);
    const theta = Math.sqrt(12 * Math.PI) * phi;
    return { x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });

  // 3. Right-Side Neural Telemetry Spine Card (docked cleanly below POLAR)
  const spine = document.createElement("div");
  spine.id = "astra-spine-v95";
  spine.style.cssText = "position:fixed;top:236px;right:12px;width:196px;z-index:38;background:rgba(5,12,24,0.90);border:1px solid #b388ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9.5px;color:#e0f7fa;box-shadow:0 0 14px rgba(179,136,255,0.2);";
  spine.innerHTML = `
    <div style="display:flex;justify-content:space-between;color:#b388ff;font-weight:bold;border-bottom:1px solid rgba(179,136,255,0.3);padding-bottom:3px;margin-bottom:4px;">
      <span>NEURAL CORE SPINE</span>
      <span style="color:#ff5252;cursor:pointer;" onclick="this.closest('#astra-spine-v95').remove()">[X]</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
      <span>INNER LATTICE</span><span style="color:#00e5ff;">12-NODE REV</span>
      <span>OUTER SHELL</span><span style="color:#ffd740;">18-NODE GOLD</span>
      <span>HARMONIC BUS</span><span id="sp-hz" style="color:#69f0ae;">432 HZ</span>
      <span>TORSION GAIN</span><span id="sp-gain" style="color:#ffab40;">1.00x</span>
    </div>
    <button id="btn-core-boost" style="width:100%;margin-top:5px;padding:3px;background:rgba(179,136,255,0.2);border:1px solid #b388ff;color:#e1bee7;font-family:monospace;font-size:9px;font-weight:bold;border-radius:4px;cursor:pointer;">CORE OVERDRIVE: 1X</button>
  `;
  document.body.appendChild(spine);

  document.getElementById("btn-core-boost").onclick = (e) => {
    boost = boost === 1.0 ? 2.4 : 1.0;
    e.target.textContent = boost > 1.0 ? "CORE OVERDRIVE: 2.4X" : "CORE OVERDRIVE: 1X";
    document.getElementById("sp-gain").textContent = boost.toFixed(2) + "x";
    document.getElementById("sp-hz").textContent = boost > 1.0 ? "528 HZ" : "432 HZ";
  };

  function drawInnerCore(t) {
    requestAnimationFrame(drawInnerCore);
    ctx.clearRect(0, 0, w, h);
    const time = t * 0.0022 * boost;
    const cx = w * 0.5, cy = h * 0.26;
    const r = Math.min(w, h) * 0.062;

    const proj = innerPts.map(p => {
      // Counter-rotates opposite to the outer 18-node golden shell
      const rx = p.x * Math.cos(-time) - p.z * Math.sin(-time);
      const rz = p.x * Math.sin(-time) + p.z * Math.cos(-time);
      const ry = p.y * Math.cos(time * 0.6) - rz * Math.sin(time * 0.6);
      return { x: cx + rx * r, y: cy + ry * r };
    });

    ctx.strokeStyle = boost > 1.0 ? "rgba(0, 229, 255, 0.72)" : "rgba(179, 136, 255, 0.52)";
    ctx.lineWidth = 1.1;
    for (let i = 0; i < proj.length; i++) {
      for (let j = i + 1; j < proj.length; j++) {
        if (Math.hypot(proj.at(i).x - proj.at(j).x, proj.at(i).y - proj.at(j).y) < r * 1.35) {
          ctx.beginPath();
          ctx.moveTo(proj.at(i).x, proj.at(i).y);
          ctx.lineTo(proj.at(j).x, proj.at(j).y);
          ctx.stroke();
        }
      }
    }

    proj.forEach(pt => {
      ctx.fillStyle = boost > 1.0 ? "#84ffff" : "#d1c4e9";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, boost > 1.0 ? 2.6 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  drawInnerCore(0);
})();
