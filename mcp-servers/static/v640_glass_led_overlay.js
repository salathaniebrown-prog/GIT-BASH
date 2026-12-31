(function() {
  let c = document.getElementById('astra-glass-canvas');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'astra-glass-canvas';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20;';
    document.body.appendChild(c);
  }
  const ctx = c.getContext('2d');
  const cols = ['#38bdf8', '#10b981', '#8b5cf6', '#f59e0b'];
  const chips = ['CPU', 'GPU', 'ASIC', 'NEURO'];
  const racks = [
    { rx: 0.055, sc: 1.00, dir: 1 }, { rx: 0.160, sc: 0.88, dir: 1 },
    { rx: 0.255, sc: 0.76, dir: 1 }, { rx: 0.340, sc: 0.64, dir: 1 },
    { rx: 0.585, sc: 0.64, dir: -1 }, { rx: 0.665, sc: 0.76, dir: -1 },
    { rx: 0.755, sc: 0.88, dir: -1 }, { rx: 0.855, sc: 1.00, dir: -1 }
  ];

  function draw(t) {
    if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
    ctx.clearRect(0, 0, c.width, c.height);
    const cy = c.height * 0.53;

    racks.forEach((r, i) => {
      const col = cols[i % 4];
      const w = Math.min(36, c.width * 0.085) * r.sc;
      const h = Math.min(330, c.height * 0.45) * r.sc;
      const d = w * 0.36 * r.dir;
      const dy = h * 0.055;
      const x = c.width * r.rx, y = cy - h / 2;

      // 1. 3D Side Chassis Depth
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x + (r.dir > 0 ? w : 0), y);
      ctx.lineTo(x + (r.dir > 0 ? w : 0) + d, y + dy);
      ctx.lineTo(x + (r.dir > 0 ? w : 0) + d, y + h - dy);
      ctx.lineTo(x + (r.dir > 0 ? w : 0), y + h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.stroke();

      // 2. Tempered Glass Front Door Tint + Diagonal Specular Glare
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
      grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.03)');
      grad.addColorStop(1, 'rgba(186, 230, 253, 0.11)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, w, h);

      // Glass Diagonal Reflection Streak
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + 6);
      ctx.lineTo(x + w * 0.8, y + h * 0.35);
      ctx.stroke();

      // 3. Glowing Neon Vertical LED Strip Frame + Door Handle
      ctx.shadowBlur = 14;
      ctx.shadowColor = col;
      ctx.fillStyle = col;
      ctx.fillRect(x + 1.5, y + 3, 2.2, h - 6);
      ctx.fillRect(x + w - 3.7, y + 3, 2.2, h - 6);
      ctx.fillRect(x + 2, y + 1.5, w - 4, 2);
      ctx.fillRect(x + 2, y + h - 3.5, w - 4, 2);

      // Door Lock Handle & Animated Telemetry Scanline
      ctx.fillRect(x + (r.dir > 0 ? w - 7 : 5), cy - 8, 2, 16);
      const scanY = y + ((t * 0.045 + i * 38) % (h - 10));
      ctx.fillRect(x + 5, scanY, w - 10, 1.8);
      ctx.shadowBlur = 0;

      ctx.fillStyle = col;
      ctx.font = 'bold 8px monospace';
      ctx.fillText(chips[i % 4], x + 3, y - 5);
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
