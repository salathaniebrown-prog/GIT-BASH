(function(){
  if(window.__V540__) return; window.__V540__ = true;
  const cv = document.createElement('canvas');
  cv.id = 'v540-dc-canvas';
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'7',display:'none'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');

  const zones = Array.of('NOC MAIN CORRIDOR','AISLE-01: COMPUTE & FIBER','AISLE-02: ACCESS & CCTV','NOC VIDEO WALL & PATCH CORE');
  let liveFlux = "4.20", liveCoh = "3.37", liveKem = "6CE5F4BD";
  setInterval(async () => {
    try{
      const r = await fetch("/static/v538_5d_synthesis.json?t=" + Date.now());
      if(r.ok){
        const d = await r.json();
        const u = d.unified_5d_tensor;
        if(u){ liveFlux = String(u.spatial_flux); liveCoh = String(u.coherence_idx); liveKem = String(u.kem_anchor || "").slice(0,8).toUpperCase(); }
      }
    }catch(e){}
  }, 4000);
  let zIdx = 0, walk = 0, on = false, patchVer = 'v540-GOLD';

  function drawEnterpriseDC(){
    if(!on){ requestAnimationFrame(drawEnterpriseDC); return; }
    cv.width = innerWidth; cv.height = innerHeight;
    const w = cv.width, h = cv.height, vx = w * 0.5, vy = h * 0.47;

    // 1. Dark Industrial Interior Base
    cx.fillStyle = '#040911';
    cx.fillRect(0, 0, w, h);

    // 2. Industrial Steel Ceiling + Skylight Daylight Shafts
    cx.fillStyle = '#08121e';
    cx.beginPath(); cx.moveTo(0,0); cx.lineTo(w,0); cx.lineTo(vx+w*0.18,vy-h*0.14); cx.lineTo(vx-w*0.18,vy-h*0.14); cx.closePath(); cx.fill();
    for(let s = 1; s <= 4; s++){
      const sz = ((s - (walk % 1)) / 4);
      const sc = 1 / (sz * 3.6 + 0.35);
      const sw = w * 0.24 * sc, sh = h * 0.045 * sc;
      const sy = vy - h * 0.14 * sc - sh * 1.6;
      // Skylight panel
      cx.fillStyle = 'rgba(186, 230, 253, 0.38)';
      cx.fillRect(vx - sw * 0.5, sy, sw, sh);
      // Volumetric skylight beam cone
      const beam = cx.createLinearGradient(vx, sy, vx, vy + h * 0.25 * sc);
      beam.addColorStop(0, 'rgba(125, 211, 252, 0.14)');
      beam.addColorStop(1, 'rgba(2, 132, 199, 0.0)');
      cx.fillStyle = beam;
      cx.beginPath(); cx.moveTo(vx - sw*0.5, sy + sh); cx.lineTo(vx + sw*0.5, sy + sh);
      cx.lineTo(vx + sw*1.3, vy + h*0.25*sc); cx.lineTo(vx - sw*1.3, vy + h*0.25*sc); cx.closePath(); cx.fill();
    }

    // 3. Reflective Dark Floor + Blue LED Cold-Aisle Strips
    const flGrad = cx.createLinearGradient(0, vy, 0, h);
    flGrad.addColorStop(0, '#051324');
    flGrad.addColorStop(1, '#02070d');
    cx.fillStyle = flGrad;
    cx.beginPath(); cx.moveTo(0,h); cx.lineTo(w,h); cx.lineTo(vx+w*0.18,vy+h*0.16); cx.lineTo(vx-w*0.18,vy+h*0.16); cx.closePath(); cx.fill();

    // Glowing Blue LED Floor Containment Rails
    Array.of(-1, 1).forEach(dir => {
      cx.strokeStyle = '#0ea5e9';
      cx.shadowColor = '#38bdf8';
      cx.shadowBlur = 12;
      cx.lineWidth = 3;
      cx.beginPath();
      cx.moveTo(vx + dir * w * 0.11, vy + h * 0.16);
      cx.lineTo(vx + dir * w * 0.36, h);
      cx.stroke();
      cx.shadowBlur = 0;
    });

    // 4. Rows of Dark Enclosed Server Racks + Glowing Status LEDs + Scalable Fiber Trays
    const bays = 9;
    for(let i = bays; i >= 1; i--){
      const z = (i - (walk % 1)) / bays;
      const sc = 1 / (z * 4.0 + 0.28);
      const rw = w * 0.13 * sc, rh = h * 0.42 * sc;
      const lx = vx - w * 0.22 * sc - rw, rx = vx + w * 0.22 * sc;
      const ry = vy - rh * 0.46;

      Array.of(lx, rx).forEach((bx, side) => {
        // Dark matte enclosed rack cabinet
        cx.fillStyle = '#070e17';
        cx.strokeStyle = '#1e293b';
        cx.lineWidth = 1.5;
        cx.fillRect(bx, ry, rw, rh);
        cx.strokeRect(bx, ry, rw, rh);

        // Glass door inner bezel + blue LED floor reflection
        cx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        cx.strokeRect(bx + rw*0.08, ry + rh*0.05, rw*0.84, rh*0.90);

        // Dense Blade Server Status LEDs (Green/Cyan/Amber code push)
        const rows = 10;
        for(let r = 1; r < rows; r++){
          const ly = ry + (rh / rows) * r;
          const act = Math.sin(walk * 6 + i * 1.7 + r + side);
          cx.fillStyle = act > 0.65 ? '#facc15' : (act > -0.2 ? '#10b981' : '#00f0ff');
          cx.fillRect(bx + rw*0.16, ly, rw*0.52, Math.max(1.2, 2.0*sc));
          cx.fillStyle = '#38bdf8';
          cx.fillRect(bx + rw*0.74, ly, rw*0.10, Math.max(1.2, 2.0*sc));
        }

        // Surveillance PTZ Dome Camera + Intercom/Paging Node on alternating bays
        if(i % 3 === 0){
          cx.fillStyle = '#0f172a';
          cx.beginPath(); cx.arc(bx + (side===0?rw:0), ry + rh*0.08, Math.max(2.5, 4.5*sc), 0, 6.283); cx.fill();
          cx.fillStyle = '#f43f5e';
          cx.beginPath(); cx.arc(bx + (side===0?rw:0), ry + rh*0.08, Math.max(1.2, 2.0*sc), 0, 6.283); cx.fill();
        }
      });

      // Neat Scalable Overhead Fiber-Optic Conduit Trays (Yellow SMF + Aqua OM4)
      const trayY = ry - 6 * sc;
      cx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      cx.lineWidth = Math.max(1, 2 * sc);
      cx.beginPath(); cx.moveTo(lx + rw*0.5, trayY); cx.lineTo(rx + rw*0.5, trayY); cx.stroke();
      cx.strokeStyle = 'rgba(0, 255, 204, 0.55)';
      cx.beginPath(); cx.moveTo(lx + rw*0.5, trayY - 3*sc); cx.lineTo(rx + rw*0.5, trayY - 3*sc); cx.stroke();

      // Live Code Execution Optical Packet along Fiber Tray
      const px = lx + rw*0.5 + ((walk * 0.55 + i * 0.21) % 1) * (rx - lx);
      cx.fillStyle = '#00ffcc';
      cx.beginPath(); cx.arc(px, trayY - 1.5*sc, Math.max(1.8, 3*sc), 0, 6.283); cx.fill();
    }

    // 5. End-of-Aisle NOC Video Wall + Access Control Mantrap + Monitoring Workstations
    const vw = w * 0.24, vh = h * 0.17;
    cx.fillStyle = 'rgba(4, 18, 30, 0.95)';
    cx.strokeStyle = '#38bdf8';
    cx.lineWidth = 1.6;
    cx.fillRect(vx - vw*0.5, vy - vh*0.65, vw, vh);
    cx.strokeRect(vx - vw*0.5, vy - vh*0.65, vw, vh);
    cx.font = 'bold 8.5px monospace'; cx.fillStyle = '#00ffcc';
    cx.fillText('NOC VIDEO WALL // :8321 LIVE', vx - vw*0.44, vy - vh*0.42);
    cx.fillStyle = '#bae6fd'; cx.font = '7.5px monospace';
    cx.fillText('ACCESS: CHILDRESS [SEALED]', vx - vw*0.44, vy - vh*0.20);
    cx.fillText('CCTV: 12 PTZ | PAGING: OK', vx - vw*0.44, vy + vh*0.02);
    cx.fillStyle = '#4ade80';
    cx.fillText('5D FLUX:' + liveFlux + ' COH:' + liveCoh, vx - vw*0.44, vy + vh*0.24);
    cx.fillStyle = '#facc15'; cx.fillText('KEM:' + liveKem + ' [' + patchVer + ']', vx - vw*0.44, vy + vh*0.44);

    // Foreground NOC Monitoring Workstations (Left & Right Desks)
    Array.of(-1, 1).forEach(side => {
      const dx = vx + side * w * 0.22 - 44, dy = h - 98;
      cx.fillStyle = 'rgba(7, 22, 36, 0.92)';
      cx.strokeStyle = '#0ea5e9';
      cx.fillRect(dx, dy, 88, 36);
      cx.strokeRect(dx, dy, 88, 36);
      cx.fillStyle = '#38bdf8'; cx.font = '7.5px monospace';
      cx.fillText(side === -1 ? 'WORKSTATION-01' : 'ACCESS / INTRUSION', dx + 6, dy + 14);
      cx.fillStyle = '#4ade80';
      cx.fillText(side === -1 ? 'FIBER: 100G READY' : 'DOORS: LOCKED', dx + 6, dy + 27);
    });

    // Top Facility Banner
    cx.font = 'bold 9.5px monospace'; cx.fillStyle = '#7dd3fc';
    cx.fillText('CHILDRESS SOLUTIONS // TIER-IV VIRTUAL DATACENTER [' + zones[zIdx] + ']', vx - 205, 26);

    walk = window.__DC_MANUAL__ ? Math.max(0, window.__DC_STEP__) : (walk + 0.018);
    requestAnimationFrame(drawEnterpriseDC);
  }
  drawEnterpriseDC();

  // Upgrade existing UE5 HALL & AISLE JUMP dock buttons to control this photorealistic facility
  const hallBtn = document.getElementById('dk-ue5-hall');
  const jumpBtn = document.getElementById('dk-aisle-jump');
  if(hallBtn){
    hallBtn.textContent = 'DC HALL: OFF';
    hallBtn.onclick = () => {
      on = !on;
      cv.style.display = on ? 'block' : 'none';
      hallBtn.textContent = on ? 'DC HALL: ON' : 'DC HALL: OFF';
    };
  }
  if(jumpBtn){
    jumpBtn.onclick = () => {
      zIdx = (zIdx + 1) % zones.length;
      if(!on){ on = true; cv.style.display = 'block'; if(hallBtn) hallBtn.textContent = 'DC HALL: ON'; }
    };
  }
})();
