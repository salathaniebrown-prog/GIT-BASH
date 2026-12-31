(function(){
  if(window.__V539__) return; window.__V539__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'6',display:'none'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');

  const aisles = Array.of('MAIN CORRIDOR','AISLE-01: ASTRA-177B','AISLE-02: 30-NODE','QUANTUM-CORE');
  let aisleIdx = 0, walkZ = 0, active = false, flux = 4.2;

  async function pullHall(){
    try{
      const r = await fetch('/static/v539_ue5_hall.json?t=' + Date.now());
      if(r.ok){ const d = await r.json(); if(d.flux) flux = d.flux; }
    }catch(e){}
  }
  pullHall(); setInterval(pullHall, 5000);

  function renderHall(){
    if(!active){ requestAnimationFrame(renderHall); return; }
    cv.width = innerWidth; cv.height = innerHeight;
    const w = cv.width, h = cv.height, vx = w * 0.5, vy = h * 0.46;
    cx.fillStyle = '#020810'; cx.fillRect(0, 0, w, h);

    // Chilled-Aisle Volumetric Atmospheric Glow
    const fog = cx.createRadialGradient(vx, vy, 12, vx, vy, Math.max(w, h) * 0.55);
    fog.addColorStop(0, 'rgba(0, 255, 204, 0.22)');
    fog.addColorStop(0.5, 'rgba(14, 116, 144, 0.10)');
    fog.addColorStop(1, 'rgba(2, 8, 16, 0.96)');
    cx.fillStyle = fog; cx.fillRect(0, 0, w, h);

    // Perspective Server Rack Bays (Left & Right Corridors)
    const bays = 10;
    for(let i = bays; i >= 1; i--){
      const z = ((i - (walkZ % 1)) / bays);
      const scale = 1 / (z * 4.2 + 0.25);
      const rw = w * 0.14 * scale, rh = h * 0.44 * scale;
      const lx = vx - w * 0.26 * scale - rw, rx = vx + w * 0.26 * scale;
      const ry = vy - rh * 0.5;

      // Rack Chassis + Emissive Liquid-Cooling Blade LEDs
      Array.of(lx, rx).forEach((bx, side) => {
        cx.fillStyle = 'rgba(6, 20, 32, 0.92)';
        cx.strokeStyle = side === 0 ? 'rgba(0,255,204,0.55)' : 'rgba(56,189,248,0.55)';
        cx.lineWidth = 1.3;
        cx.fillRect(bx, ry, rw, rh);
        cx.strokeRect(bx, ry, rw, rh);

        // Animated Blade Server Telemetry Bars
        for(let b = 1; b <= 6; b++){
          const by = ry + (rh / 7) * b;
          const pulse = 0.4 + 0.6 * Math.sin(walkZ * 5 + i + b + side);
          cx.fillStyle = pulse > 0.75 ? '#facc15' : (side === 0 ? '#00ffcc' : '#4ade80');
          cx.fillRect(bx + rw * 0.14, by, rw * 0.72 * pulse, Math.max(1.5, 2.5 * scale));
        }
      });

      // Overhead Optical Cable Tray + Live Code Execution Packets
      cx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      cx.beginPath(); cx.moveTo(lx + rw, ry); cx.lineTo(rx, ry); cx.stroke();
      const pktX = lx + rw + ((walkZ * 0.4 + i * 0.17) % 1) * (rx - (lx + rw));
      cx.fillStyle = '#facc15';
      cx.beginPath(); cx.arc(pktX, ry, Math.max(2, 3.5 * scale), 0, 6.283); cx.fill();
    }

    // Quantum Core Reactor at Hall End
    cx.strokeStyle = '#00ffcc'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(vx, vy, 28 + Math.sin(walkZ * 3) * 4, 0, 6.283); cx.stroke();
    cx.font = 'bold 10px monospace'; cx.fillStyle = '#00ffcc';
    cx.fillText('UE5 NANITE/LUMEN TWIN // ' + aisles[aisleIdx] + ' // FLUX:' + flux, vx - 155, 28);

    walkZ += 0.025;
    requestAnimationFrame(renderHall);
  }
  renderHall();

  // Dock Controls: UE5 HALL: ON/OFF & AISLE JUMP
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-ue5-hall')){
    const btn = document.createElement('button');
    btn.id = 'dk-ue5-hall'; btn.className = 'astra-btn';
    btn.style.borderColor = '#00ffcc'; btn.style.color = '#00ffcc';
    btn.textContent = 'UE5 HALL: OFF';
    btn.onclick = () => {
      active = !active;
      cv.style.display = active ? 'block' : 'none';
      btn.textContent = active ? 'UE5 HALL: ON' : 'UE5 HALL: OFF';
    };
    box.appendChild(btn);

    const aj = document.createElement('button');
    aj.id = 'dk-aisle-jump'; aj.className = 'astra-btn';
    aj.style.borderColor = '#facc15'; aj.style.color = '#fde047';
    aj.textContent = 'AISLE JUMP';
    aj.onclick = () => {
      aisleIdx = (aisleIdx + 1) % aisles.length;
      if(!active){ active = true; cv.style.display = 'block'; btn.textContent = 'UE5 HALL: ON'; }
    };
    box.appendChild(aj);
  }
})();
