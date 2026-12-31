(function(){
  if(window.__V544__) return; window.__V544__ = true;
  const cv = document.createElement('canvas');
  cv.id = 'v544-facility-overlay';
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'8'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');

  const views = Array.of(
    'MAIN HALL: 1,240 RACKS + HONEYCOMB COOLING',
    'AI TRAINING RACK: 16x H100 + 1.6Tb SWITCH',
    'AUTOENCODER + DIFFUSION + TRANSFORMERS',
    'POWER & 24PB: SOLAR + 20x DIESEL (90s)',
    'NETWORK: 3,000-STRAND FIBER + 4 WAN ENTRIES',
    'RAPID DEPLOYMENT STRUCTURE (MAX DENSITY)'
  );
  let vIdx = 0, t = 0;

  // Bind AISLE JUMP button to cycle all 6 facility views
  const jBtn = document.getElementById('dk-dc-jump');
  if(jBtn){
    jBtn.textContent = 'ZONE (1/6)';
    jBtn.onclick = () => {
      vIdx = (vIdx + 1) % views.length;
      jBtn.textContent = 'ZONE (' + (vIdx + 1) + '/6)';
      const dc = document.getElementById('v540-dc-canvas');
      if(dc) dc.style.display = 'block';
    };
  }

  function drawFacility(){
    const dc = document.getElementById('v540-dc-canvas');
    cv.width = innerWidth; cv.height = innerHeight;
    cx.clearRect(0, 0, cv.width, cv.height);
    if(dc && dc.style.display === 'none'){ requestAnimationFrame(drawFacility); return; }

    const w = cv.width, h = cv.height, x0 = w * 0.5, y0 = h * 0.47;

    // Side Perimeter Air Vents + Evaporative Honeycomb Water Cooling Matrix
    Array.of(12, w - 34).forEach((vx, side) => {
      cx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      cx.fillStyle = 'rgba(6, 24, 38, 0.78)';
      cx.fillRect(vx, h * 0.24, 22, h * 0.48);
      cx.strokeRect(vx, h * 0.24, 22, h * 0.48);
      for(let hy = h * 0.26; hy < h * 0.70; hy += 12){
        const mist = 0.35 + 0.45 * Math.sin(t * 3 + hy * 0.08 + side);
        cx.fillStyle = 'rgba(0, 255, 204,' + mist.toFixed(2) + ')';
        cx.fillRect(vx + 4, hy, 14, 5);
      }
      cx.save();
      cx.translate(vx + (side === 0 ? 30 : -8), h * 0.56);
      cx.rotate(-Math.PI / 2);
      cx.font = 'bold 8px monospace'; cx.fillStyle = '#7dd3fc';
      cx.fillText('AIR VENTS // HONEYCOMB H2O COOLING', 0, 0);
      cx.restore();
    });

    // Zone Banner
    cx.font = 'bold 10px monospace'; cx.fillStyle = '#00ffcc';
    cx.fillText('HYPERSCALE TWIN // ' + views[vIdx], x0 - 165, 42);

    // Interactive Cutaway Schematic Panel matching active Zone
    const pw = 290, ph = 112, px = x0 - pw * 0.5, py = y0 + 42;
    cx.fillStyle = 'rgba(3, 13, 22, 0.90)';
    cx.strokeStyle = '#00ffcc';
    cx.lineWidth = 1.4;
    cx.fillRect(px, py, pw, ph);
    cx.strokeRect(px, py, pw, ph);

    cx.font = 'bold 9px monospace';
    if(vIdx === 0){
      cx.fillStyle = '#00ffcc'; cx.fillText('[FACILITY OVERVIEW // 1,240 ENCLOSED RACKS]', px+8, py+15);
      cx.fillStyle = '#bae6fd'; cx.font = '8.5px monospace';
      cx.fillText('STORAGE: 22.8 / 24.0 PB (TRIPLE-SITE REDUNDANT)', px+8, py+32);
      cx.fillText('POWER: 16.4 MW SOLAR + 20x DIESEL (90s CUTOVER)', px+8, py+47);
      cx.fillText('NETWORK: 3,000-STRAND FIBER | 4 WAN ENTRIES', px+8, py+62);
      cx.fillText('RDS POD: 2,400 SERVERS (MAX DENSITY + EVAP LOOP)', px+8, py+77);
      cx.fillStyle = '#4ade80'; cx.fillText('PER-RACK BBU: 100% | HONEYCOMB AIR: 18.2°C', px+8, py+94);
    } else if(vIdx === 1){
      cx.fillStyle = '#4ade80'; cx.fillText('[AI TRAINING RACK // 16x NVIDIA H100 + INFERENCE]', px+8, py+15);
      cx.fillStyle = '#e0f2fe'; cx.font = '8.5px monospace';
      cx.fillText('1. I/O TRAY: INGESTS & DISPATCHES RACK TENSORS', px+8, py+32);
      cx.fillText('2. COMPUTE TRAY: SCHEDULES DATA -> 16x H100 GPUs', px+8, py+47);
      cx.fillText('3. FABRIC SWITCH: 1.6 Tb/s THROUGHPUT | 1 TB RAM', px+8, py+62);
      cx.fillText('4. AI INFERENCE RACKS: LIVE LLM PROMPT -> OUTPUT', px+8, py+77);
      cx.fillStyle = '#facc15'; cx.fillText('5. RACK BATTERY BBU: ONLINE (ZERO-DROP RIDE-THRU)', px+8, py+94);
    } else if(vIdx === 2){
      cx.fillStyle = '#a78bfa'; cx.fillText('[DUAL-NETWORK AUTOENCODER + DIFFUSION + TRANSFORMER]', px+8, py+15);
      cx.fillStyle = '#e0f2fe'; cx.font = '8.5px monospace';
      cx.fillText('NET-1 ENCODER: UNSTRUCTURED DATA -> LATENT PARAMS', px+8, py+33);
      cx.fillText('NET-2 DECODER: RECONSTRUCTS REAL-WORLD GRAPHICS', px+8, py+49);
      cx.fillText('DIFFUSION ENGINE: 50-STEP LATENT DENOISING ACTIVE', px+8, py+65);
      cx.fillStyle = '#00ffcc'; cx.fillText('TRANSFORMERS: 128K CTX // 7-EXPERT MOE ONLINE', px+8, py+83);
    } else if(vIdx === 3){
      cx.fillStyle = '#facc15'; cx.fillText('[POWER & 20-24 PB REDUNDANT STORAGE ARCHITECTURE]', px+8, py+15);
      cx.fillStyle = '#e0f2fe'; cx.font = '8.5px monospace';
      cx.fillText('PRIMARY: ROOFTOP + ARRAY SOLAR MICROGRID (16.4 MW)', px+8, py+33);
      cx.fillText('BACKUP: 20x DIESEL GENERATORS (90s GRID FAILOVER)', px+8, py+49);
      cx.fillText('RACK LEVEL: DEDICATED LITHIUM BBU PER CABINET', px+8, py+65);
      cx.fillStyle = '#38bdf8'; cx.fillText('STORAGE: 20-24 PB ERASURE-CODED REDUNDANT POOL', px+8, py+83);
    } else if(vIdx === 4){
      cx.fillStyle = '#38bdf8'; cx.fillText('[MULTI-STAGE FIBER & BUILDING DISTRIBUTION]', px+8, py+15);
      cx.fillStyle = '#e0f2fe'; cx.font = '8.5px monospace';
      cx.fillText('STAGE 1: 320-SERVER MINI-CLUSTER LEAF SWITCHING', px+8, py+33);
      cx.fillText('STAGE 2: BUILDING DISTRIBUTION FRAMEWORK (BDF)', px+8, py+49);
      cx.fillText('STAGE 3: 3,000-STRAND MASSIVE FIBER TRUNK CABLES', px+8, py+65);
      cx.fillStyle = '#4ade80'; cx.fillText('STAGE 4: 4x REDUNDANT WAN POINTS OF ENTRY (POE)', px+8, py+83);
    } else {
      cx.fillStyle = '#fb923c'; cx.fillText('[RAPID DEPLOYMENT STRUCTURE // IN-BUILDING POD]', px+8, py+15);
      cx.fillStyle = '#e0f2fe'; cx.font = '8.5px monospace';
      cx.fillText('FOOTPRINT: COMPACT COOLING-ONLY ENCLOSURE', px+8, py+33);
      cx.fillText('DENSITY: 2,400 SERVERS FLOOR-TO-CEILING', px+8, py+49);
      cx.fillText('TOPOLOGY: MIRRORS MAIN DC FIBER + BBU + H100', px+8, py+65);
      cx.fillStyle = '#00ffcc'; cx.fillText('OUTPUT: MAXIMUM COMPUTE PER SQUARE METER', px+8, py+83);
    }

    t += 0.02;
    requestAnimationFrame(drawFacility);
  }
  drawFacility();
})();
