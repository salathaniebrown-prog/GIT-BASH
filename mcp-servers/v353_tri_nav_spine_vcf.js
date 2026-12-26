(function(){
  if (window.__ASTRA_V353__) return;
  window.__ASTRA_V353__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let vendor = 'STEALTH S8', vcfBoost = 0, nav = null, ang = 0;

  const card = document.createElement('div');
  card.id = 'astra-v353-nav-card';
  card.style.cssText = 'position:fixed;top:345px;right:10px;width:196px;z-index:9992;background:rgba(6,15,28,0.90);border:1px solid #00f0ff88;border-radius:6px;padding:6px 8px;font-family:monospace;font-size:8.8px;color:#dff9ff;box-shadow:0 0 14px rgba(0,240,255,0.2);';
  card.innerHTML = [
    LT+'div style="color:#00f0ff;font-weight:bold;margin-bottom:2px;"'+GT+'TRI-NAV SPINE // VCF GUIDANCE'+LT+'/div'+GT,
    LT+'div id="v353-mode" style="color:#50fa7b;"'+GT+'STEALTH S8: 6/6 IR // TRE 0.31mm'+LT+'/div'+GT,
    LT+'div id="v353-xyz" style="color:#8be9fd;"'+GT+'TCP: +14.2, -28.6, 112.4 mm'+LT+'/div'+GT,
    LT+'div id="v353-vcf" style="color:#ffd280;"'+GT+'VCF L1: 19.2mm (+7.4° COBB)'+LT+'/div'+GT,
    LT+'div id="v353-force" style="color:#ff9ec7;margin-bottom:4px;"'+GT+'STRYKER HAPTIC: 12.8N [SAFE]'+LT+'/div'+GT,
    LT+'div style="display:flex;gap:3px;"'+GT,
      LT+'button id="v353-vnd" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'SYS: STEALTH'+LT+'/button'+GT,
      LT+'button id="v353-bst" style="flex:1;background:#50fa7b22;border:1px solid #50fa7b;color:#50fa7b;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'VCF RESTORE+'+LT+'/button'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(card);

  const vendors = Array.of('STEALTH S8', 'BRAINLAB CIRQ', 'STRYKER Q');
  let vIdx = 0;
  document.getElementById('v353-vnd').onclick = () => {
    vIdx = (vIdx + 1) % vendors.length;
    vendor = vendors.at(vIdx);
    document.getElementById('v353-vnd').textContent = 'SYS: ' + vendor.split(' ').at(0);
    window.__V343_LAST_EXEC__ = 'nav:' + vendor;
  };
  document.getElementById('v353-bst').onclick = async () => {
    vcfBoost = (vcfBoost + 1) % 4;
    window.__V343_LAST_EXEC__ = 'vcf_restore:' + vcfBoost;
    await fetch('/api/v349/exec?op=vcf_restore_' + vcfBoost).catch(() => {});
  };

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9985;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawGuidance() {
    ang += 0.03;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height, cx = w * 0.50, cy = h * 0.52;

    // 3D Stereotactic Pedicle Trajectory Laser Cone + VCF Vertebral Ring Stack
    for (let v = -2; v <= 2; v++) {
      const vy = cy + v * (15 + vcfBoost * 1.4);
      const vw = 28 - Math.abs(v) * 3;
      ctx.strokeStyle = v === 0 ? 'rgba(255, 210, 128, 0.72)' : 'rgba(0, 240, 255, 0.34)';
      ctx.lineWidth = v === 0 ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, vy, vw, 7, Math.sin(ang + v * 0.3) * 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dual Robotic Pedicle Guidance Vectors (Left/Right L1 Trajectory)
    const sweep = Math.sin(ang * 1.4) * 8;
    Array.of(-1, 1).forEach(side => {
      const sx = cx + side * 86, sy = cy - 48 + sweep;
      const tx = cx + side * 14, ty = cy;
      ctx.strokeStyle = vendor === 'STRYKER Q' ? 'rgba(255,77,148,0.68)' : 'rgba(80,250,123,0.68)';
      ctx.setLineDash(Array.of(4, 3));
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash(Array.of());
      ctx.strokeStyle = '#ffd280';
      ctx.beginPath(); ctx.arc(tx, ty, 5 + Math.sin(ang * 3) * 1.5, 0, Math.PI * 2); ctx.stroke();
    });

    requestAnimationFrame(drawGuidance);
  }
  drawGuidance();

  async function pollNav() {
    const d = await fetch('/api/v353/nav_spine?vcf_boost=' + vcfBoost).then(r => r.json()).catch(() => null);
    if (!d) return;
    nav = d;
    const m = document.getElementById('v353-mode');
    const x = document.getElementById('v353-xyz');
    const v = document.getElementById('v353-vcf');
    const f = document.getElementById('v353-force');
    if (m) m.textContent = vendor + ': ' + d.stealth.spheres + ' // TRE ' + d.stealth.tre_mm + 'mm';
    if (x) x.textContent = 'TCP: ' + d.stealth.tx + ', ' + d.stealth.ty + ', ' + d.stealth.tz + ' mm';
    if (v) v.textContent = 'VCF ' + d.brainlab.level + ': ' + d.stryker.vcf_height_mm + 'mm (+' + d.stryker.cobb_deg + '°)';
    if (f) f.textContent = 'HAPTIC: ' + d.stryker.force_n + 'N // CEMENT ' + d.stryker.cement_cc + 'cc';
  }
  pollNav(); setInterval(pollNav, 1400);
})();