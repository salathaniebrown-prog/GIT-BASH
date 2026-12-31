(function(){
  if(window.__V541__) return; window.__V541__ = true;
  window.__DC_MANUAL__ = false;
  window.__DC_STEP__ = 0;

  // 1. Bind TELEOP D-pad buttons to manual walkthrough step when DC HALL is active
  let walkTm = null;
  const pad = document.getElementById('astra-v511-dpad') || document.getElementById('astra-v510-dpad');
  if(pad){
    pad.querySelectorAll('button').forEach(b => {
      const lx = parseFloat(b.dataset.lx || 0);
      b.addEventListener('pointerdown', () => {
        const dc = document.getElementById('v540-dc-canvas');
        if(!dc || dc.style.display === 'none') return;
        if(lx === 0){ window.__DC_MANUAL__ = false; clearInterval(walkTm); return; }
        window.__DC_MANUAL__ = true;
        clearInterval(walkTm);
        walkTm = setInterval(() => { window.__DC_STEP__ += (lx > 0 ? 0.04 : -0.04); }, 50);
      });
      b.addEventListener('pointerup', () => clearInterval(walkTm));
      b.addEventListener('pointerleave', () => clearInterval(walkTm));
    });
  }

  // 2. Interactive NOC Video Wall, Workstations & Rack Inspector Modal
  const panel = document.createElement('div');
  panel.id = 'v541-noc-modal';
  Object.assign(panel.style, {
    position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)',
    width:'265px', display:'none', background:'rgba(4,16,26,0.96)',
    border:'1px solid #38bdf8', borderRadius:'7px', padding:'10px 12px',
    color:'#e0f2fe', fontFamily:'monospace', fontSize:'10px', zIndex:'10005',
    boxShadow:'0 0 22px rgba(14,165,233,0.4)'
  });
  document.body.appendChild(panel);

  const rackMap = Array.of(
    {name:'RACK-01 // ASTRA-177B', port:8330, role:'5D Spatial Shaders & Meshes'},
    {name:'RACK-02 // OPENVLA-7B', port:8335, role:'7-DoF Kinematics & ROS2 Twist'},
    {name:'RACK-03 // PQC-KEM1024', port:8340, role:'Post-Quantum Lattice Seals'},
    {name:'RACK-04 // HDC-10KBIT', port:8350, role:'10K-Bit Anomaly & RSS Drift'},
    {name:'RACK-05 // FORENSIC-AST', port:8090, role:'Code AST & SQLite WAL Audit'},
    {name:'RACK-06 // 30-NODE MESH', port:8321, role:'GSO-NODE-01..30 Synthesis Core'}
  );

  window.addEventListener('pointerdown', async (ev) => {
    const dc = document.getElementById('v540-dc-canvas');
    if(!dc || dc.style.display === 'none') return;
    if(ev.target && ev.target.closest && ev.target.closest('.astra-glass, #astra-v509-dock, #astra-v511-dpad, #v541-noc-modal')) return;

    const w = innerWidth, h = innerHeight, x = ev.clientX, y = ev.clientY;
    const hitWall = Math.abs(x - w*0.5) < w*0.14 && Math.abs(y - h*0.44) < h*0.11;
    const hitDesk = y > h - 110 && y < h - 52 && Math.abs(x - w*0.5) < w*0.32;
    const hitRack = !hitWall && !hitDesk && (x < w*0.34 || x > w*0.66) && y > h*0.24 && y < h*0.76;

    if(!hitWall && !hitDesk && !hitRack){ panel.style.display = 'none'; return; }
    panel.style.display = 'block';

    if(hitRack){
      const idx = Math.min(5, Math.floor((y / h) * 8));
      const rk = rackMap[idx];
      panel.innerHTML = '<div style="color:#00ffcc;font-weight:bold;margin-bottom:4px;">[' + rk.name + ']</div>' +
        '<div>PORT: :' + rk.port + ' [ONLINE]</div>' +
        '<div>WORKLOAD: ' + rk.role + '</div>' +
        '<div>COOLING: LIQUID COLD-AISLE 18.4°C</div>' +
        '<div style="color:#94a3b8;margin-top:6px;">Tap aisle floor to close</div>';
      return;
    }

    let fac = {};
    try{ const r = await fetch('/static/v540_facility_state.json?t=' + Date.now()); if(r.ok) fac = await r.json(); }catch(e){}
    const sub = fac.subsystems || {};
    const ap = fac.auto_patch || {};
    panel.innerHTML =
      '<div style="color:#38bdf8;font-weight:bold;margin-bottom:4px;">[CHILDRESS SOLUTIONS // NOC OPS]</div>' +
      '<div>ACCESS: <span style="color:#4ade80;">' + (sub.access_control || 'LOCKED') + '</span></div>' +
      '<div>CCTV: ' + (sub.surveillance_cctv || '12 PTZ ACTIVE') + '</div>' +
      '<div>FIBER: ' + (sub.fiber_plant || 'SMF/OM4 100G') + '</div>' +
      '<div>INTRUSION: ' + (sub.intrusion_detection || 'ZERO BREACH') + '</div>' +
      '<div>PAGING: <span id="v541-pg">' + (sub.intercom_paging || 'READY') + '</span></div>' +
      '<div>PATCH: <span style="color:#facc15;">' + (ap.status || 'VERIFIED') + ' (' + (ap.commit_head || 'HEAD') + ')</span></div>' +
      '<div style="display:flex;gap:6px;margin-top:7px;">' +
      '<button id="v541-page-btn" class="astra-btn" style="flex:1;">TEST PAGING</button>' +
      '<button id="v541-patch-btn" class="astra-btn" style="flex:1;border-color:#4ade80;color:#86efac;">AUTO-PATCH</button>' +
      '</div>';

    document.getElementById('v541-page-btn').onclick = () => {
      document.getElementById('v541-pg').textContent = 'TONE DISPATCHED [ALL ZONES]';
    };
    document.getElementById('v541-patch-btn').onclick = async (e) => {
      e.target.textContent = 'SYNCING...';
      await fetch('/snapshot?t=' + Date.now()).catch(()=>{});
      e.target.textContent = 'PATCHED!';
    };
  });
})();

// --- ASTRA v542 WEB AUDIO NOC PAGING CHIME ---
(function(){
  if(window.__V542__) return; window.__V542__ = true;
  document.addEventListener('click', (e) => {
    if(e.target && e.target.id === 'v541-page-btn'){
      try{
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        Array.of(523.25, 659.25, 783.99).forEach((freq, i) => {
          const osc = ac.createOscillator(), g = ac.createGain();
          osc.frequency.value = freq; osc.type = 'sine';
          g.gain.setValueAtTime(0.08, ac.currentTime + i*0.14);
          g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i*0.14 + 0.25);
          osc.connect(g); g.connect(ac.destination);
          osc.start(ac.currentTime + i*0.14); osc.stop(ac.currentTime + i*0.14 + 0.26);
        });
      }catch(err){}
    }
  });
})();
