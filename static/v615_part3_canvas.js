(function initV615Canvas() {
  const dc = window.__ASTRA_V615__;
  const particles = Array.from({ length: 100 }, (_, i) => ({
    lane: i % 8, u: (i * 0.131) % 1, pwr: i % 4 === 0, r: 1.8 + (i % 3) * 0.8
  }));
  let phase = 0;
  let lastNow = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    phase += dt * dc.pulseSpeed * 0.5;

    const cvs = document.getElementById('astra-canvas');
    if (cvs) {
      if (cvs.width !== window.innerWidth || cvs.height !== window.innerHeight) {
        cvs.width = window.innerWidth;
        cvs.height = window.innerHeight;
      }
      const ctx = cvs.getContext('2d');
      const w = cvs.width, h = cvs.height, vx = w * 0.5, vy = h * 0.52;

      ctx.fillStyle = '#02090d';
      ctx.fillRect(0, 0, w, h);

      const im = dc.renders[dc.view];
      if (im && im.complete && im.naturalWidth > 0) {
        const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.03;
        const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        ctx.globalAlpha = 0.92;
        ctx.drawImage(im, (w - dw) * 0.5 + Math.sin(phase * 0.2) * 5, (h - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1.0;
      } else {
        for (let d = 1; d <= 9; d++) {
          const z = d / 9;
          const sx = 55 + z * (w * 0.36);
          const ty = vy - 35 - z * 115;
          const by = vy + 45 + z * 165;
          const rw = 12 + z * 26;
          Array.of(-1, 1).forEach(side => {
            const rx = side < 0 ? vx - sx - rw : vx + sx;
            const isRds = side > 0 && d >= 4 && d <= 6;
            ctx.fillStyle = isRds ? 'rgba(65, 48, 8, 0.88)' : 'rgba(8, 22, 34, 0.92)';
            ctx.fillRect(rx, ty, rw, by - ty);
            ctx.strokeStyle = isRds ? '#ffbe0b' : '#00f5d466';
            ctx.strokeRect(rx, ty, rw, by - ty);
            for (let b = 0; b < 8; b++) {
              const ly = ty + 5 + (b / 8) * (by - ty - 10);
              ctx.fillStyle = b === 7 ? '#ffbe0b' : (Math.sin(phase * 3 + d + b) > 0 ? '#00f5d4' : '#093844');
              ctx.fillRect(rx + 2, ly, Math.max(3, rw - 4), 2);
            }
          });
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lanes = Array.of(
        { sx: w * 0.08, sy: h * 0.24, cx: vx - 80, cy: vy - 80, ex: vx - 14, ey: vy - 12, pwr: false },
        { sx: w * 0.92, sy: h * 0.24, cx: vx + 80, cy: vy - 80, ex: vx + 14, ey: vy - 12, pwr: false },
        { sx: w * 0.06, sy: h * 0.82, cx: vx - 110, cy: vy + 65, ex: vx - 18, ey: vy + 16, pwr: false },
        { sx: w * 0.94, sy: h * 0.82, cx: vx + 110, cy: vy + 65, ex: vx + 18, ey: vy + 16, pwr: false },
        { sx: w * 0.16, sy: h * 0.22, cx: vx - 40, cy: vy - 95, ex: vx - 6, ey: vy - 20, pwr: true },
        { sx: w * 0.84, sy: h * 0.22, cx: vx + 40, cy: vy - 95, ex: vx + 6, ey: vy - 20, pwr: true },
        { sx: w * 0.14, sy: h * 0.85, cx: vx - 60, cy: vy + 95, ex: vx - 10, ey: vy + 22, pwr: true },
        { sx: w * 0.86, sy: h * 0.85, cx: vx + 60, cy: vy + 95, ex: vx + 10, ey: vy + 22, pwr: true }
      );

      lanes.forEach(L => {
        ctx.strokeStyle = L.pwr ? 'rgba(255,190,11,0.34)' : 'rgba(0,245,212,0.34)';
        ctx.lineWidth = L.pwr ? 2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(L.sx, L.sy);
        ctx.quadraticCurveTo(L.cx, L.cy, L.ex, L.ey);
        ctx.stroke();
      });

      particles.forEach(pt => {
        pt.u = (pt.u + dt * dc.pulseSpeed * (pt.pwr ? 0.52 : 0.74)) % 1;
        const L = lanes.at(pt.lane);
        const u = pt.u, inv = 1 - u;
        const px = inv * inv * L.sx + 2 * inv * u * L.cx + u * u * L.ex;
        const py = inv * inv * L.sy + 2 * inv * u * L.cy + u * u * L.ey;
        const g = ctx.createRadialGradient(px, py, 0, px, py, pt.r * 3.2);
        g.addColorStop(0, pt.pwr ? 'rgba(255,240,170,0.95)' : 'rgba(210,255,252,0.95)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pt.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
