(() => {
  if (window.__astraUltraV88) return;
  window.__astraUltraV88 = true;

  const fx = document.createElement("canvas");
  fx.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9;";
  document.body.appendChild(fx);
  const ctx = fx.getContext("2d");

  let w = 0, h = 0, scanX = 0;
  const resize = () => { w = fx.width = innerWidth; h = fx.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const waves = [];
  const arcs = [];

  function spawnShockwave(color = "#00f0ff", power = 1.0) {
    waves.push({
      x: w * 0.5,
      y: h * 0.58,
      r: 12,
      maxR: Math.min(w, h) * (0.34 + power * 0.14),
      alpha: 0.9,
      color
    });
  }

  function spawnCausalArc(color = "#ff8c00") {
    const startX = w * 0.5 + (Math.random() - 0.5) * 90;
    const startY = h * 0.26 + (Math.random() - 0.5) * 70;
    const endX = w * (0.28 + Math.random() * 0.44);
    const endY = h * (0.52 + Math.random() * 0.16);
    arcs.push({ startX, startY, endX, endY, life: 1.0, color });
  }

  // Hook into existing v=86/v=87 buttons + live telemetry events
  setTimeout(() => {
    const map = [
      ["btn-shed-ram", "#00e676", 1.1],
      ["btn-verify-coin", "#84ffff", 1.2],
      ["btn-sleep-lock", "#ff5252", 1.4]
    ];
    map.forEach(([id, col, pwr]) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", () => {
        spawnShockwave(col, pwr);
        for (let i = 0; i < 4; i++) spawnCausalArc(col);
      });
    });
  }, 1200);

  // Autonomous causal arcs & seismic/load pulses every 3.5s
  setInterval(async () => {
    try {
      const r = await fetch("/api/real");
      if (r.ok) {
        const d = await r.json();
        const ld = Number(d.load_1m ?? d.load ?? 1.2);
        const breach = document.body.innerText.includes("BREACH");
        spawnCausalArc(breach ? "#ff3d00" : "#ffab00");
        if (ld > 2.5 || breach) {
          spawnShockwave(breach ? "#ff5252" : "#00e5ff", Math.min(1.5, ld / 6));
        }
      }
    } catch (_) {}
  }, 3500);

  function render() {
    requestAnimationFrame(render);
    ctx.clearRect(0, 0, w, h);

    // 1. Sweeping Lidar Phase Scanline across terrain band
    scanX = (scanX + 1.6) % w;
    const grad = ctx.createLinearGradient(scanX - 40, 0, scanX + 4, 0);
    grad.addColorStop(0, "rgba(0, 240, 255, 0)");
    grad.addColorStop(1, "rgba(0, 240, 255, 0.16)");
    ctx.fillStyle = grad;
    ctx.fillRect(scanX - 40, h * 0.44, 44, h * 0.30);

    // 2. Expanding Thermal Shockwave Rings
    for (let i = waves.length - 1; i >= 0; i--) {
      const sw = waves[i];
      sw.r += 3.8;
      sw.alpha *= 0.965;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.42, 0, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (sw.r >= sw.maxR || sw.alpha < 0.03) waves.splice(i, 1);
    }

    // 3. Causal Plasma Arcs linking Neural Core -> Terrain Ridges
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i];
      a.life -= 0.025;
      const midX = (a.startX + a.endX) * 0.5 + (Math.random() - 0.5) * 18;
      const midY = (a.startY + a.endY) * 0.5 - 24;
      ctx.beginPath();
      ctx.moveTo(a.startX, a.startY);
      ctx.quadraticCurveTo(midX, midY, a.endX, a.endY);
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = Math.max(0, a.life);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(a.endX, a.endY, 3 * a.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (a.life <= 0) arcs.splice(i, 1);
    }
  }
  render();
})();
