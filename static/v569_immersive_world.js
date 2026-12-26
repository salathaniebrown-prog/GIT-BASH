// --- ASTRA v569 FULL-VIEWPORT IMMERSIVE ARCHITECTURAL WORLD + SPATIAL PINS ---
(function () {
  if (window.__V569_WORLD__) return;
  window.__V569_WORLD__ = true;

  const modes = ['HALL', 'AERIAL', 'RACK', 'FIBER'];
  const labels = {
    HALL: 'CAM: DC HALL + RDS',
    AERIAL: 'CAM: AERIAL SOLAR+20GEN',
    RACK: 'CAM: 16xH100 CUTAWAY',
    FIBER: 'CAM: 3000-FIBER MPOE'
  };
  const files = {
    HALL: '/static/renders/dc_hall.jpg',
    AERIAL: '/static/renders/dc_aerial.jpg',
    RACK: '/static/renders/rack_h100.jpg',
    FIBER: '/static/renders/fiber_mpoe.jpg'
  };

  const pins = {
    HALL: [
      { x: 0.20, y: 0.48, tag: '16x H100 + COMPUTE/IO TRAYS', c: '#00f5d4' },
      { x: 0.74, y: 0.56, tag: 'RDS POD // MAX kW/m²', c: '#ffbe0b' },
      { x: 0.50, y: 0.16, tag: '3,000-STRAND OVERHEAD TRUNK', c: '#38bdf8' },
      { x: 0.11, y: 0.34, tag: 'HONEYCOMB H2O COOLING', c: '#72efdd' }
    ],
    AERIAL: [
      { x: 0.46, y: 0.28, tag: 'ROOFTOP SOLAR CANOPY', c: '#00f5d4' },
      { x: 0.62, y: 0.62, tag: '20x DIESEL GEN (90s FAILOVER)', c: '#ffbe0b' },
      { x: 0.42, y: 0.46, tag: 'HONEYCOMB INTAKE LOUVERS', c: '#72efdd' },
      { x: 0.16, y: 0.80, tag: '4x REDUNDANT MPOE VAULTS', c: '#ff70a6' }
    ],
    RACK: [
      { x: 0.50, y: 0.24, tag: 'COMPUTE + I/O TRAYS', c: '#38bdf8' },
      { x: 0.50, y: 0.42, tag: '16x NVIDIA H100 SXM5 GPUs', c: '#00f5d4' },
      { x: 0.50, y: 0.64, tag: '1.6 Tb/s SWITCH + 1 TB RAM', c: '#ff70a6' },
      { x: 0.50, y: 0.84, tag: 'PER-RACK LFP BBU (90s)', c: '#ffbe0b' }
    ],
    FIBER: [
      { x: 0.24, y: 0.82, tag: '4x REDUNDANT MPOE ENTRIES', c: '#00f5d4' },
      { x: 0.50, y: 0.52, tag: 'BUILDING DIST. FRAME (3,000-STRAND)', c: '#38bdf8' },
      { x: 0.82, y: 0.54, tag: 'RDS MICRO-POD LINK', c: '#ffbe0b' }
    ]
  };

  let idx = 0;
  const imgs = {};
  Object.keys(files).forEach(k => {
    const im = new Image();
    im.onload = () => { imgs[k] = im; };
    im.src = files[k] + '?t=' + Date.now();
  });

  function ensureCamBtn() {
    if (document.getElementById('v561-cam-btn')) return;
    const anchor = document.getElementById('v556-export-z16-btn') ||
      Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('LLM INFER'));
    if (!anchor || !anchor.parentElement) return;
    const btn = document.createElement('button');
    btn.id = 'v561-cam-btn';
    btn.textContent = labels[modes[idx]];
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#00f5d4';
    btn.style.color = '#00f5d4';
    btn.onclick = () => {
      idx = (idx + 1) % modes.length;
      btn.textContent = labels[modes[idx]];
    };
    anchor.insertAdjacentElement('afterend', btn);
  }

  function renderFullViewport() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      const mode = modes[idx];
      const im = imgs[mode];
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const t = performance.now() * 0.0008;
        ctx.save();

        // Full-bleed edge-to-edge architectural render with subtle 3D camera parallax
        if (im && im.complete && im.naturalWidth > 0) {
          const scale = Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.04;
          const dw = im.naturalWidth * scale;
          const dh = im.naturalHeight * scale;
          const dx = (w - dw) * 0.5 + Math.sin(t) * 6;
          const dy = (h - dh) * 0.5 + Math.cos(t * 0.8) * 4;
          ctx.globalAlpha = 0.94;
          ctx.drawImage(im, dx, dy, dw, dh);
          ctx.globalAlpha = 1.0;

          // Subtle top/bottom vignette so HUD text stays crisp without boxing the image
          const vig = ctx.createLinearGradient(0, 0, 0, h);
          vig.addColorStop(0, 'rgba(2, 8, 16, 0.58)');
          vig.addColorStop(0.28, 'rgba(2, 8, 16, 0.06)');
          vig.addColorStop(0.74, 'rgba(2, 8, 16, 0.08)');
          vig.addColorStop(1, 'rgba(2, 8, 16, 0.68)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, w, h);
        }

        // Spatial 3D Callout Pins anchored directly onto the hardware in the scene
        ctx.font = 'bold 9px monospace';
        (pins[mode] || []).forEach((p, i) => {
          const px = w * p.x + Math.sin(t + i) * 3;
          const py = h * p.y + Math.cos(t + i) * 2;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = p.c;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + 10, py - 10);
          ctx.lineTo(px + 18, py - 10);
          ctx.stroke();

          ctx.fillStyle = 'rgba(2, 10, 18, 0.76)';
          const tw = ctx.measureText(p.tag).width + 8;
          ctx.fillRect(px + 18, py - 18, tw, 14);
          ctx.fillStyle = p.c;
          ctx.fillText(p.tag, px + 22, py - 8);
        });

        ctx.restore();
      }
    }
    requestAnimationFrame(renderFullViewport);
  }

  setInterval(ensureCamBtn, 700);
  setTimeout(ensureCamBtn, 200);
  requestAnimationFrame(renderFullViewport);
})();
