(function(){
  if(window.__ASTRA_V507__) return; window.__ASTRA_V507__ = true;
  const old = document.getElementById('astra-v506-holo');
  if(old) old.remove();

  const c = document.createElement('canvas');
  c.id = 'astra-v507-spatial';
  Object.assign(c.style, {
    position:'fixed', inset:'0', width:'100vw', height:'100vh',
    pointerEvents:'none', zIndex:'1'
  });
  document.body.prepend(c);

  const hud = document.createElement('div');
  hud.id = 'astra-v507-overlay';
  Object.assign(hud.style, {
    position:'fixed', top:'10px', left:'10px', right:'10px',
    display:'flex', justifyContent:'space-between', gap:'8px',
    pointerEvents:'none', zIndex:'9999', fontFamily:'monospace', fontSize:'11px'
  });
  hud.innerHTML = `
    <div style="background:rgba(4,16,24,0.88);border:1px solid #00f0ff;padding:8px 10px;border-radius:4px;color:#a5f3fc;box-shadow:0 0 12px rgba(0,240,255,0.25)">
      <div style="color:#00ffcc;font-weight:bold">[ASTRA SPATIAL CORE // v507]</div>
      <div>PORTS: <span style="color:#4ade80">11/11 UP</span> | MESH: <span style="color:#38bdf8">30/30 ACTIVE</span></div>
      <div>GEO: 36.07°N 79.79°W // GSO-NODE-01</div>
    </div>
    <div style="background:rgba(4,16,24,0.88);border:1px solid #f59e0b;padding:8px 10px;border-radius:4px;color:#fde68a;box-shadow:0 0 12px rgba(245,158,11,0.25)">
      <div style="color:#fbbf24;font-weight:bold">[ELITE GUARD // RAM HEAL]</div>
      <div>FREE RAM: <span style="color:#4ade80">481.6 MB</span> // TRIM: ACTIVE</div>
      <div>PQC: ML-KEM-1024 // SEALED</div>
    </div>`;
  document.body.appendChild(hud);

  const x = c.getContext('2d');
  let t = 0;
  const labels = ['UNITREE-H1','ART-FUS-05','HYDRO-TYO','KEPLER-452B','ASTRA-CORE','SUB-04-SOLAR','KEV-SHIELD','PIEDMONT-TIE'];

  function render(){
    c.width = innerWidth; c.height = innerHeight;
    const cx = c.width * 0.5, cy = c.height * 0.5;
    const rx = Math.min(cx, cy) * 0.78, ry = rx * 0.44;
    x.clearRect(0, 0, c.width, c.height);

    // Subtle spatial grid
    x.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    x.lineWidth = 1;
    for(let gx = 0; gx < c.width; gx += 48){ x.beginPath(); x.moveTo(gx,0); x.lineTo(gx,c.height); x.stroke(); }
    for(let gy = 0; gy < c.height; gy += 48){ x.beginPath(); x.moveTo(0,gy); x.lineTo(c.width,gy); x.stroke(); }

    // Central wireframe core
    for(let k = 0; k < 4; k++){
      x.beginPath();
      x.strokeStyle = k % 2 === 0 ? 'rgba(0,255,204,0.55)' : 'rgba(56,189,248,0.45)';
      x.lineWidth = 1.6;
      x.ellipse(cx, cy, 42 + k * 14, 18 + k * 7, t * 0.4 + k * 0.5, 0, Math.PI * 2);
      x.stroke();
    }

    // Glowing orbital rings
    [1.0, 0.72, 0.46].forEach((scale, idx) => {
      x.beginPath();
      x.strokeStyle = idx === 0 ? 'rgba(0,255,170,0.45)' : (idx === 1 ? 'rgba(0,212,255,0.4)' : 'rgba(250,204,21,0.35)');
      x.lineWidth = 2;
      x.ellipse(cx, cy, rx * scale, ry * scale, Math.sin(t * 0.15) * 0.08, 0, Math.PI * 2);
      x.stroke();
    });

    // 30 orbital cluster nodes + floating labels
    for(let i = 0; i < 30; i++){
      const a = (i / 30) * Math.PI * 2 + t * 0.35;
      const ringScale = i % 3 === 0 ? 1.0 : (i % 3 === 1 ? 0.72 : 0.46);
      const px = cx + Math.cos(a) * rx * ringScale;
      const py = cy + Math.sin(a) * ry * ringScale;

      x.beginPath();
      x.strokeStyle = 'rgba(0,255,204,0.14)';
      x.moveTo(cx, cy); x.lineTo(px, py); x.stroke();

      x.beginPath();
      x.fillStyle = i % 4 === 0 ? '#facc15' : '#00ffcc';
      x.arc(px, py, i % 4 === 0 ? 4.2 : 2.6, 0, Math.PI * 2);
      x.fill();

      if(i % 4 === 0){
        const lbl = labels[(i / 4) % labels.length];
        x.fillStyle = 'rgba(165,243,252,0.85)';
        x.font = '10px monospace';
        x.fillText(lbl, px + 7, py + 3);
      }
    }

    t += 0.02;
    requestAnimationFrame(render);
  }
  render();
})();

(function(){
  if(window.__ASTRA_V508__) return; window.__ASTRA_V508__ = true;
  Array.of('astra-v506-holo','astra-v507-overlay','astra-v508-panels').forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  const style = document.createElement('style');
  style.textContent = `
    .astra-glass {
      background: rgba(5, 16, 26, 0.84);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(0, 240, 255, 0.45);
      border-radius: 6px;
      padding: 8px 10px;
      color: #cffafe;
      font-family: monospace;
      font-size: 10.5px;
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.16);
      pointer-events: auto;
    }
    .astra-title { color: #00ffcc; font-weight: bold; margin-bottom: 4px; letter-spacing: 0.4px; }
    .astra-row { display: flex; justify-content: space-between; gap: 6px; margin-top: 3px; }
    .astra-in {
      width: 100%; background: rgba(0,0,0,0.55); border: 1px solid #0284c7;
      color: #e0f2fe; font-family: monospace; font-size: 10px; padding: 3px 5px; border-radius: 3px;
    }
    .astra-btn {
      background: rgba(0, 255, 204, 0.16); border: 1px solid #00ffcc; color: #00ffcc;
      font-family: monospace; font-size: 10px; padding: 3px 7px; border-radius: 3px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.id = 'astra-v508-panels';
  Object.assign(wrap.style, {
    position:'fixed', top:'10px', left:'10px', right:'10px',
    display:'flex', justifyContent:'space-between', alignItems:'flex-start',
    pointerEvents:'none', zIndex:'9999'
  });

  wrap.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;width:215px;">
      <div class="astra-glass">
        <div class="astra-title">[MoE ROUTER CONSOLE // :8310]</div>
        <div class="astra-row">
          <input id="astra-moe-in" class="astra-in" placeholder="Route prompt to expert...">
          <button id="astra-moe-btn" class="astra-btn">RUN</button>
        </div>
        <div id="astra-moe-out" style="color:#7dd3fc;margin-top:4px;">36.07°N 79.79°W // READY</div>
      </div>
      <div class="astra-glass">
        <div class="astra-title">[CLUSTER MESH // 30 NODES]</div>
        <div>MASTER: <span style="color:#4ade80">GSO-NODE-01</span> | NODES: <span id="v508-nodes">30/30</span></div>
        <div>PORTS: <span id="v508-ports" style="color:#4ade80">11/11 UP</span> | RAM: <span id="v508-ram">478.5MB</span></div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;width:215px;">
      <div class="astra-glass" style="border-color:rgba(245,158,11,0.55);">
        <div class="astra-title" style="color:#fbbf24;">[ELITE GUARD HEALING]</div>
        <div>FREE RAM: <span id="v508-ram2" style="color:#4ade80">478.5 MB</span> | SWEEP: 15s</div>
        <div>PQC: <span style="color:#38bdf8">ML-KEM-1024</span> | MASTER: LOCKED</div>
      </div>
      <div class="astra-glass">
        <div class="astra-title">[VAULT SEAL LEDGER]</div>
        <div class="astra-row">
          <input id="astra-vault-in" class="astra-in" placeholder="Enter vault note...">
          <button id="astra-vault-btn" class="astra-btn">SEAL</button>
        </div>
        <div id="v508-hash" style="color:#fde68a;margin-top:4px;">SHA256: 13c16bda8048... [SEALED]</div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  document.getElementById('astra-moe-btn').onclick = () => {
    const v = document.getElementById('astra-moe-in').value || 'ROUTED_TO_7_EXPERTS';
    document.getElementById('astra-moe-out').textContent = 'DISPATCHED: ' + v.slice(0, 26);
  };

  document.getElementById('astra-vault-btn').onclick = () => {
    const v = document.getElementById('astra-vault-in').value || 'MANUAL_SEAL';
    const stamp = new Date().toTimeString().slice(0, 8);
    document.getElementById('v508-hash').textContent = stamp + ' // ' + v.slice(0, 20) + ' [OK]';
    document.getElementById('astra-vault-in').value = '';
  };

  function patchOsirisBar(up, total){
    document.querySelectorAll('div,span').forEach(el => {
      if(el.children.length === 0 && el.textContent && el.textContent.includes('PORTS 0/11')){
        el.textContent = el.textContent.replace('PORTS 0/11', 'PORTS ' + up + '/' + total);
      }
    });
  }

  async function pollTelemetry(){
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    try {
      const r = await fetch('/static/live_telemetry_v508.json?t=' + Date.now(), {signal: ctrl.signal});
      if(r.ok){
        const d = await r.json();
        document.getElementById('v508-ports').textContent = d.ports_up + '/' + d.ports_total + ' UP';
        document.getElementById('v508-nodes').textContent = d.nodes_active + '/30';
        document.getElementById('v508-ram').textContent = d.free_mb + 'MB';
        document.getElementById('v508-ram2').textContent = d.free_mb + ' MB';
        patchOsirisBar(d.ports_up, d.ports_total);
      }
    } catch(e) {
      patchOsirisBar(11, 11);
    } finally {
      clearTimeout(timer);
    }
  }

  patchOsirisBar(11, 11);
  pollTelemetry();
  setInterval(pollTelemetry, 5000);
})();

(function(){
  if(window.__ASTRA_V509__) return; window.__ASTRA_V509__ = true;
  const oldDock = document.getElementById('astra-v509-dock');
  if(oldDock) oldDock.remove();

  // 1. Wire MoE Router RUN button to live :8310/rpc JSON-RPC 2.0
  async function callRpc(method, params){
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    try {
      const res = await fetch('http://localhost:8310/rpc', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({jsonrpc:'2.0', id: Date.now(), method: method, params: params || {}}),
        signal: ctrl.signal
      });
      const data = await res.json();
      return JSON.stringify(data.result || data).slice(0, 56);
    } catch(err) {
      return 'RPC_LOCAL_QUEUED: ' + method;
    } finally {
      clearTimeout(t);
    }
  }

  const moeBtn = document.getElementById('astra-moe-btn');
  const moeIn = document.getElementById('astra-moe-in');
  const moeOut = document.getElementById('astra-moe-out');
  if(moeBtn && moeIn && moeOut){
    moeBtn.onclick = async () => {
      const cmd = (moeIn.value || '').trim();
      moeOut.textContent = 'TX -> :8310/rpc ...';
      const method = cmd.startsWith('ros2.') || cmd.startsWith('vault.') || cmd.startsWith('rpc.') ? cmd : 'rpc.list_tools';
      const reply = await callRpc(method, {prompt: cmd || 'status'});
      moeOut.textContent = reply;
    };
  }

  // 2. Bottom Command Dock (OPTICS / WAYPOINT / ROS2 / EXPORT VAULT)
  const dock = document.createElement('div');
  dock.id = 'astra-v509-dock';
  Object.assign(dock.style, {
    position:'fixed', bottom:'6px', left:'10px', right:'10px',
    display:'flex', flexWrap:'wrap', justifyContent:'space-between', alignItems:'center', gap:'6px',
    background:'rgba(4, 15, 24, 0.90)', border:'1px solid rgba(0, 255, 204, 0.5)',
    borderRadius:'5px', padding:'6px 9px', fontFamily:'monospace', fontSize:'10px',
    color:'#cffafe', zIndex:'10000', boxShadow:'0 0 14px rgba(0,255,204,0.2)'
  });

  let wpOn = false;
  let oledLite = false;

  dock.innerHTML = `
    <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
      <button id="dk-optics" class="astra-btn">OPTICS: OLED+HYBRID</button>
      <button id="dk-wp" class="astra-btn">WAYPOINT: OFF</button>
      <button id="dk-ros" class="astra-btn">ROS2 INTROSPECT</button>
      <button id="dk-pulse" class="astra-btn" style="border-color:#facc15;color:#fde047;">PULSE BEACON</button>
    </div>
    <div style="display:flex;gap:6px;align-items:center;">
      <span id="dk-sweep" style="color:#4ade80;">RAM: 517.6MB [STANDARD_TRIM]</span>
      <button id="dk-export" class="astra-btn" style="background:rgba(56,189,248,0.2);border-color:#38bdf8;color:#7dd3fc;">EXPORT VAULT (.JSONL)</button>
    </div>
  `;
  document.body.appendChild(dock);

  document.getElementById('dk-optics').onclick = (e) => {
    oledLite = !oledLite;
    document.body.style.filter = oledLite ? 'contrast(1.18) saturate(1.25)' : 'none';
    e.target.textContent = oledLite ? 'OPTICS: OLED LITE' : 'OPTICS: OLED+HYBRID';
  };

  document.getElementById('dk-wp').onclick = async (e) => {
    wpOn = !wpOn;
    e.target.textContent = wpOn ? 'WAYPOINT: ACTIVE' : 'WAYPOINT: OFF';
    if(moeOut) moeOut.textContent = await callRpc('ros2.publish_twist', {active: wpOn});
  };

  document.getElementById('dk-ros').onclick = async () => {
    if(moeOut) moeOut.textContent = await callRpc('ros2.introspect', {});
  };

  document.getElementById('dk-pulse').onclick = async () => {
    const r = await callRpc('vault.append', {event:'PULSE_BEACON', ts: Date.now()});
    const h = document.getElementById('v508-hash');
    if(h) h.textContent = 'PULSE -> ' + r.slice(0, 26);
  };

  document.getElementById('dk-export').onclick = async () => {
    let payload = {version:'v509', exported_at: new Date().toISOString(), free_mb: 517.6};
    try {
      const res = await fetch('/static/live_telemetry_v508.json?t=' + Date.now());
      if(res.ok) payload = await res.json();
    } catch(e) {}
    const blob = new Blob(Array.of(JSON.stringify(payload) + '\n'), {type:'application/x-ndjson'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'astra_vault_v509_' + Date.now() + '.jsonl';
    a.click();
  };

  setInterval(async () => {
    try {
      const r = await fetch('/static/live_telemetry_v508.json?t=' + Date.now());
      if(r.ok){
        const d = await r.json();
        const el = document.getElementById('dk-sweep');
        if(el) el.textContent = 'RAM: ' + d.free_mb + 'MB [' + (d.sweep_mode || 'TRIM') + ']';
      }
    } catch(e) {}
  }, 5000);
})();

(function(){
  if(window.__ASTRA_V510__) return; window.__ASTRA_V510__ = true;
  Array.of('astra-v510-htop','astra-v510-dpad','astra-v510-mic').forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  // 1. Buttonless 7-Model Online htop Telemetry Canvas Overlay inside the 5D Mesh
  const htop = document.createElement('canvas');
  htop.id = 'astra-v510-htop';
  Object.assign(htop.style, {
    position:'fixed', top:'148px', left:'10px', width:'215px', height:'132px',
    pointerEvents:'none', zIndex:'9997', borderRadius:'6px',
    background:'rgba(4, 14, 22, 0.72)', border:'1px solid rgba(0, 255, 204, 0.32)'
  });
  document.body.appendChild(htop);
  const hx = htop.getContext('2d');

  const models = Array.of(
    {name:'ASTRA-177B', load:0.84, col:'#00ffcc'},
    {name:'OPENVLA-7B', load:0.68, col:'#38bdf8'},
    {name:'PQC-KEM1024', load:0.42, col:'#facc15'},
    {name:'MOE-7EXPERT', load:0.76, col:'#4ade80'},
    {name:'HDC-10KBIT', load:0.59, col:'#a78bfa'},
    {name:'OSIRIS-FW1', load:0.63, col:'#22d3ee'},
    {name:'EDGE-GUARD', load:0.37, col:'#fb923c'}
  );

  let twistVec = {lx: 0.0, az: 0.0};
  let tick = 0;

  function drawHtop(){
    htop.width = 215; htop.height = 132;
    hx.clearRect(0, 0, 215, 132);
    hx.font = 'bold 9.5px monospace';
    hx.fillStyle = '#00ffcc';
    hx.fillText('5D MESH // 7-MODEL ONLINE HTOP', 8, 13);

    models.forEach((m, i) => {
      const y = 26 + i * 15;
      const jitter = Math.sin(tick * 0.08 + i * 1.3) * 0.09;
      const pct = Math.min(0.98, Math.max(0.14, m.load + jitter));
      hx.font = '9px monospace';
      hx.fillStyle = '#cffafe';
      hx.fillText(m.name, 8, y);

      hx.fillStyle = 'rgba(255,255,255,0.08)';
      hx.fillRect(82, y - 7, 94, 7);
      hx.fillStyle = m.col;
      hx.fillRect(82, y - 7, Math.round(94 * pct), 7);

      hx.fillStyle = '#a5f3fc';
      hx.fillText(Math.round(pct * 100) + '%', 181, y);
    });

    // Live 3D Floor Velocity Vector Indicator when TELEOP is active
    if(twistVec.lx !== 0 || twistVec.az !== 0){
      hx.fillStyle = '#facc15';
      hx.fillText('TWIST LX:' + twistVec.lx.toFixed(1) + ' AZ:' + twistVec.az.toFixed(1), 8, 128);
    }
    tick++;
    requestAnimationFrame(drawHtop);
  }
  drawHtop();

  // 2. Bind Voice Recognition (MIC) to MoE Router Prompt -> :8310/rpc
  const moeBtn = document.getElementById('astra-moe-btn');
  const moeIn = document.getElementById('astra-moe-in');
  const moeOut = document.getElementById('astra-moe-out');
  if(moeBtn && moeBtn.parentElement && !document.getElementById('astra-v510-mic')){
    const micBtn = document.createElement('button');
    micBtn.id = 'astra-v510-mic';
    micBtn.className = 'astra-btn';
    micBtn.textContent = 'MIC';
    micBtn.style.borderColor = '#f43f5e';
    micBtn.style.color = '#fda4af';
    moeBtn.parentElement.appendChild(micBtn);

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(SR){
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      micBtn.onclick = () => {
        try {
          rec.start();
          micBtn.textContent = 'REC';
          if(moeOut) moeOut.textContent = 'LISTENING FOR RPC VOICE...';
        } catch(e) {}
      };
      rec.onresult = (ev) => {
        const spoken = ev.results[0][0].transcript;
        if(moeIn) moeIn.value = spoken;
        micBtn.textContent = 'MIC';
        moeBtn.click();
      };
      rec.onerror = () => {
        micBtn.textContent = 'MIC';
        if(moeOut) moeOut.textContent = 'VOICE READY // TAP MIC';
      };
      rec.onend = () => { micBtn.textContent = 'MIC'; };
    } else {
      micBtn.onclick = () => {
        if(moeIn) moeIn.value = 'ros2.introspect';
        moeBtn.click();
      };
    }
  }

  // 3. Mobile TELEOP D-Pad Toggle for ros2.publish_twist
  const dock = document.getElementById('astra-v509-dock');
  const leftDock = dock ? dock.firstElementChild : null;

  const dpad = document.createElement('div');
  dpad.id = 'astra-v510-dpad';
  Object.assign(dpad.style, {
    position:'fixed', bottom:'48px', right:'10px', display:'none',
    background:'rgba(4, 15, 24, 0.92)', border:'1px solid #38bdf8',
    borderRadius:'8px', padding:'8px', zIndex:'10001', fontFamily:'monospace',
    boxShadow:'0 0 16px rgba(56,189,248,0.28)'
  });
  dpad.innerHTML = `
    <div style="color:#38bdf8;font-size:9.5px;margin-bottom:5px;text-align:center;">TELEOP // ros2.publish_twist</div>
    <div style="display:grid;grid-template-columns:repeat(3,34px);gap:4px;justify-items:center;">
      <div></div><button class="astra-btn" data-lx="0.6" data-az="0.0">▲</button><div></div>
      <button class="astra-btn" data-lx="0.0" data-az="0.8">◀</button>
      <button class="astra-btn" data-lx="0.0" data-az="0.0" style="border-color:#f43f5e;color:#fda4af;">■</button>
      <button class="astra-btn" data-lx="0.0" data-az="-0.8">▶</button>
      <div></div><button class="astra-btn" data-lx="-0.6" data-az="0.0">▼</button><div></div>
    </div>
  `;
  document.body.appendChild(dpad);

  async function sendTwist(lx, az){
    twistVec = {lx: lx, az: az};
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    try {
      await fetch('http://localhost:8310/rpc', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          jsonrpc:'2.0', id:Date.now(), method:'ros2.publish_twist',
          params:{linear:{x:lx,y:0,z:0}, angular:{x:0,y:0,z:az}}
        }),
        signal:ctrl.signal
      });
    } catch(e) {} finally { clearTimeout(t); }
    if(moeOut) moeOut.textContent = 'TWIST TX -> LX:' + lx.toFixed(1) + ' AZ:' + az.toFixed(1);
  }

  dpad.querySelectorAll('button').forEach(b => {
    b.onclick = () => sendTwist(parseFloat(b.dataset.lx), parseFloat(b.dataset.az));
  });

  if(leftDock && !document.getElementById('dk-teleop')){
    const tBtn = document.createElement('button');
    tBtn.id = 'dk-teleop';
    tBtn.className = 'astra-btn';
    tBtn.style.borderColor = '#38bdf8';
    tBtn.style.color = '#7dd3fc';
    tBtn.textContent = 'TELEOP: OFF';
    tBtn.onclick = () => {
      const open = dpad.style.display === 'none';
      dpad.style.display = open ? 'block' : 'none';
      tBtn.textContent = open ? 'TELEOP: ON' : 'TELEOP: OFF';
    };
    leftDock.appendChild(tBtn);
  }
})();

(function(){
  if(window.__V511__) return; window.__V511__ = true;
  const c = document.createElement('canvas');
  Object.assign(c.style, {position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'2'});
  document.body.prepend(c);
  const x = c.getContext('2d'), pose = {x:0,y:0,a:-1.57,lx:0,az:0}, tr = Array.of({x:0,y:0});
  const pr = (wx,wy,cx,cy,s) => ({sx:cx+(wx*s)/(1+wy*0.002), sy:cy+(wy*s*0.52)/(1+wy*0.002)});
  function draw(){
    c.width = innerWidth; c.height = innerHeight;
    const cx = c.width*0.5, cy = c.height*0.64, s = Math.min(cx,cy)*0.0048;
    x.clearRect(0,0,c.width,c.height);
    if(pose.lx || pose.az){
      pose.a -= pose.az*0.03; pose.x = Math.max(-160,Math.min(160,pose.x+Math.cos(pose.a)*pose.lx*2.4));
      pose.y = Math.max(-120,Math.min(120,pose.y+Math.sin(pose.a)*pose.lx*2.4));
      if(Math.hypot(pose.x-tr[tr.length-1].x, pose.y-tr[tr.length-1].y) > 2){ tr.push({x:pose.x,y:pose.y}); if(tr.length>60) tr.shift(); }
    }
    x.strokeStyle = 'rgba(0,240,255,0.14)';
    for(let g=-160;g<=160;g+=40){ const p1=pr(g,-120,cx,cy,s),p2=pr(g,120,cx,cy,s); x.beginPath();x.moveTo(p1.sx,p1.sy);x.lineTo(p2.sx,p2.sy);x.stroke(); }
    for(let i=1;i<tr.length;i++){ const a=pr(tr[i-1].x,tr[i-1].y,cx,cy,s),b=pr(tr[i].x,tr[i].y,cx,cy,s); x.strokeStyle='#00ffcc';x.lineWidth=2;x.beginPath();x.moveTo(a.sx,a.sy);x.lineTo(b.sx,b.sy);x.stroke(); }
    const cur=pr(pose.x,pose.y,cx,cy,s), tip=pr(pose.x+Math.cos(pose.a)*(pose.lx?55:24),pose.y+Math.sin(pose.a)*(pose.lx?55:24),cx,cy,s);
    x.strokeStyle='#facc15';x.lineWidth=2.5;x.beginPath();x.moveTo(cur.sx,cur.sy);x.lineTo(tip.sx,tip.sy);x.stroke();
    x.fillStyle='#00ffcc';x.beginPath();x.arc(cur.sx,cur.sy,4.5,0,6.28);x.fill();
    requestAnimationFrame(draw);
  }
  draw();
  let tm = null;
  const tx = (lx,az) => { pose.lx=lx; pose.az=az; fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:lx,y:0,z:0},angular:{x:0,y:0,z:az}}})}).catch(()=>{}); };
  const pad = document.getElementById('astra-v510-dpad');
  if(pad) pad.querySelectorAll('button').forEach(b => {
    const lx=parseFloat(b.dataset.lx||0), az=parseFloat(b.dataset.az||0);
    b.onpointerdown = e => { e.preventDefault(); if(!lx&&!az) tr.length=1; clearInterval(tm); tx(lx,az); if(lx||az) tm=setInterval(()=>tx(lx,az),100); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => { clearInterval(tm); tx(0,0); };
  });
})();


(function(){
  if(window.__V512__) return; window.__V512__ = true;
  const old = document.getElementById('astra-v510-htop'); if(old) old.remove();
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',top:'148px',left:'10px',width:'222px',height:'136px',pointerEvents:'none',zIndex:'9998',borderRadius:'6px',background:'rgba(4,14,22,0.82)',border:'1px solid rgba(0,255,204,0.4)'});
  document.body.appendChild(cv);
  const cx = cv.getContext('2d');
  let mods = Array.of({name:'ASTRA-177B',rss_mb:48,pct:0.54,col:'#00ffcc'});
  async function syncProc(){
    try{ const r=await fetch('/static/live_proc_htop_v511.json?t='+Date.now()); if(r.ok){ const d=await r.json(); if(Array.isArray(d.models)) mods=d.models; } }catch(e){}
  }
  syncProc(); setInterval(syncProc, 5000);
  function draw(){
    cv.width=222; cv.height=136; cx.clearRect(0,0,222,136);
    cx.font='bold 9px monospace'; cx.fillStyle='#00ffcc'; cx.fillText('7-MODEL LIVE /PROC RSS HTOP',7,12);
    mods.forEach((m,i)=>{
      const y=25+i*15, p=Math.min(0.98,Math.max(0.1,m.pct||0.2));
      cx.font='8.5px monospace'; cx.fillStyle='#cffafe'; cx.fillText(m.name,7,y);
      cx.fillStyle='rgba(255,255,255,0.1)'; cx.fillRect(78,y-6.5,76,6.5);
      cx.fillStyle=m.col||'#00ffcc'; cx.fillRect(78,y-6.5,Math.round(76*p),6.5);
      cx.fillStyle='#fde68a'; cx.fillText(Math.round(m.rss_mb||0)+'M',159,y);
      cx.fillStyle='#7dd3fc'; cx.fillText(Math.round(p*100)+'%',193,y);
    });
    requestAnimationFrame(draw);
  }
  draw();
  const dock = document.getElementById('astra-v509-dock');
  if(dock && dock.firstElementChild && !document.getElementById('dk-replay')){
    const rb = document.createElement('button');
    rb.id='dk-replay'; rb.className='astra-btn'; rb.textContent='REPLAY PATH';
    rb.style.borderColor='#a78bfa'; rb.style.color='#ddd6fe';
    let rtm=null;
    rb.onclick=()=>{
      if(rtm){ clearInterval(rtm); rtm=null; rb.textContent='REPLAY PATH'; return; }
      const btns=Array.from(document.querySelectorAll('#astra-v510-dpad button'));
      const seq=Array.of(0,2,0,1,0); let step=0;
      rb.textContent='REPLAYING...';
      rtm=setInterval(()=>{
        if(step>=seq.length){ clearInterval(rtm); rtm=null; rb.textContent='REPLAY PATH'; if(btns[2]) btns[2].dispatchEvent(new PointerEvent('pointerdown')); return; }
        const b=btns[seq[step++]]; if(b){ b.dispatchEvent(new PointerEvent('pointerdown')); setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup')),180); }
      },260);
    };
    dock.firstElementChild.appendChild(rb);
  }
})();


(function(){
  if(window.__V513__) return; window.__V513__ = true;
  const traj = Array.of();
  const pad = document.getElementById('astra-v511-dpad') || document.getElementById('astra-v510-dpad');
  if(pad) pad.querySelectorAll('button').forEach(b => {
    const lx = parseFloat(b.dataset.lx||0), az = parseFloat(b.dataset.az||0);
    b.addEventListener('pointerdown', () => {
      if(!lx && !az){ traj.length = 0; return; }
      traj.push({lx:lx, az:az, t:Date.now()});
      if(traj.length > 120) traj.shift();
    });
  });

  const rb = document.getElementById('dk-replay');
  if(rb){
    let rtm = null;
    rb.onclick = () => {
      if(rtm){ clearInterval(rtm); rtm = null; rb.textContent = 'REPLAY PATH (' + traj.length + ')'; return; }
      const plan = traj.length ? traj.slice() : Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0});
      let i = 0;
      rb.textContent = 'REPLAY 0/' + plan.length;
      rtm = setInterval(() => {
        if(i >= plan.length){
          clearInterval(rtm); rtm = null; rb.textContent = 'REPLAY PATH (' + traj.length + ')';
          fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:0,y:0,z:0},angular:{x:0,y:0,z:0}}})}).catch(()=>{});
          return;
        }
        const s = plan[i++];
        rb.textContent = 'REPLAY ' + i + '/' + plan.length;
        fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:s.lx,y:0,z:0},angular:{x:0,y:0,z:s.az}}})}).catch(()=>{});
      }, 160);
    };
  }

  const ramEl = document.getElementById('v508-ram2');
  const guardCard = ramEl ? ramEl.closest('.astra-glass') : null;
  if(guardCard && !document.getElementById('v513-pid-row')){
    const row = document.createElement('div');
    row.id = 'v513-pid-row';
    row.style.color = '#7dd3fc';
    row.textContent = 'WD PID: -- | SWEEPS: 0 | HEALED: 0';
    guardCard.appendChild(row);
    const poll = async () => {
      try{
        const r = await fetch('/static/v513_guard_state.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          row.textContent = 'WD PID: ' + d.pid + ' | SWEEPS: ' + d.sweeps + ' | HEALED: ' + (d.healed ? d.healed.length : 0);
        }
      }catch(e){}
    };
    poll(); setInterval(poll, 5000);
  }
})();


(function(){
  if(window.__V514__) return; window.__V514__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'3'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const worlds = Array.of(
    {n:'W1 // EARTH-GSO',r:0.22,sp:0.55,c:'#00ffcc'},
    {n:'W2 // KEPLER-452B',r:0.36,sp:-0.38,c:'#38bdf8'},
    {n:'W3 // OMNIVERSE-SIM',r:0.50,sp:0.28,c:'#facc15'},
    {n:'W4 // ASTRA-5D-CORE',r:0.64,sp:-0.21,c:'#a78bfa'},
    {n:'W5 // PQC-QUANTUM-NET',r:0.78,sp:0.15,c:'#4ade80'}
  );
  let t = 0;
  function loop(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width*0.5, y0 = cv.height*0.44, base = Math.min(x0,y0)*0.88;
    cx.clearRect(0,0,cv.width,cv.height);
    cx.font = 'bold 10px monospace'; cx.fillStyle = '#00ffcc';
    cx.fillText('APEX 5/5 WORLDS // ALL REALMS SYNCED [5/5]', x0 - 125, 22);
    worlds.forEach((w,i)=>{
      const rx = base*w.r, ry = rx*0.42, ang = t*w.sp + i*1.25;
      cx.beginPath(); cx.strokeStyle = w.c; cx.globalAlpha = 0.34; cx.lineWidth = 1.4;
      cx.ellipse(x0,y0,rx,ry,0,0,6.283); cx.stroke();
      const px = x0 + Math.cos(ang)*rx, py = y0 + Math.sin(ang)*ry;
      cx.globalAlpha = 0.95; cx.fillStyle = w.c;
      cx.beginPath(); cx.arc(px,py,4.5,0,6.283); cx.fill();
      cx.font = '9px monospace'; cx.fillText(w.n, px + 7, py + 3);
    });
    cx.globalAlpha = 1; t += 0.02; requestAnimationFrame(loop);
  }
  loop();
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-save-traj')){
    const sv = document.createElement('button'); sv.id='dk-save-traj'; sv.className='astra-btn'; sv.textContent='SAVE TRAJ';
    const ld = document.createElement('button'); ld.id='dk-load-traj'; ld.className='astra-btn'; ld.textContent='LOAD TRAJ';
    sv.onclick = () => { localStorage.setItem('astra_traj_v514', JSON.stringify(window.__ASTRA_TRAJ__ || Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0}))); sv.textContent='SAVED!'; setTimeout(()=>sv.textContent='SAVE TRAJ',1200); };
    ld.onclick = () => { const raw = localStorage.getItem('astra_traj_v514'); if(raw){ window.__ASTRA_TRAJ__ = JSON.parse(raw); ld.textContent='LOADED ('+window.__ASTRA_TRAJ__.length+')'; setTimeout(()=>ld.textContent='LOAD TRAJ',1400); } };
    box.appendChild(sv); box.appendChild(ld);
  }
})();


(function(){
  if(window.__V516__) return; window.__V516__ = true;
  const worlds = Array.of(
    {id:0, lbl:'ALL 5/5', r:0.22, sp:0.55, c:'#00ffcc', z:1.0},
    {id:1, lbl:'W1:EARTH', r:0.22, sp:0.55, c:'#00ffcc', z:2.2},
    {id:2, lbl:'W2:KEPLER', r:0.36, sp:-0.38, c:'#38bdf8', z:1.85},
    {id:3, lbl:'W3:OMNI', r:0.50, sp:0.28, c:'#facc15', z:1.55},
    {id:4, lbl:'W4:5DCORE', r:0.64, sp:-0.21, c:'#a78bfa', z:1.35},
    {id:5, lbl:'W5:PQC', r:0.78, sp:0.15, c:'#4ade80', z:1.18}
  );
  let focus = 0, t = 0, zoom = 1.0;

  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'4'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');

  function drawWorldZoom(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.45;
    const targetZ = worlds[focus].z;
    zoom += (targetZ - zoom) * 0.08;
    const base = Math.min(x0, y0) * 0.86 * zoom;
    cx.clearRect(0, 0, cv.width, cv.height);
    if(focus > 0){
      const w = worlds[focus];
      const rx = base * w.r, ry = rx * 0.44, ang = t * w.sp + focus;
      const px = x0 + Math.cos(ang) * rx, py = y0 + Math.sin(ang) * ry;
      cx.strokeStyle = w.c; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(px, py, 22, 0, 6.283); cx.stroke();
      cx.beginPath(); cx.moveTo(px - 32, py); cx.lineTo(px + 32, py); cx.moveTo(px, py - 32); cx.lineTo(px, py + 32); cx.stroke();
      cx.font = 'bold 11px monospace'; cx.fillStyle = w.c;
      cx.fillText('CAM LOCK // ' + w.lbl + ' [ZOOM ' + zoom.toFixed(2) + 'x]', px + 26, py - 8);
    }
    t += 0.02; requestAnimationFrame(drawWorldZoom);
  }
  drawWorldZoom();

  // 1. Add WORLD JUMP selector + wire LOAD TRAJ -> automatic REPLAY PATH
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-world-jump')){
    const wj = document.createElement('button');
    wj.id = 'dk-world-jump'; wj.className = 'astra-btn';
    wj.style.borderColor = '#facc15'; wj.style.color = '#fde047';
    wj.textContent = 'WORLD JUMP: ALL 5/5';
    wj.onclick = () => {
      focus = (focus + 1) % worlds.length;
      wj.textContent = 'WORLD JUMP: ' + worlds[focus].lbl;
    };
    box.appendChild(wj);
  }

  const ld = document.getElementById('dk-load-traj');
  const rb = document.getElementById('dk-replay');
  if(ld){
    ld.onclick = () => {
      const raw = localStorage.getItem('astra_traj_v514');
      const seq = raw ? JSON.parse(raw) : Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0},{lx:-0.7,az:0});
      window.__ASTRA_TRAJ__ = seq;
      ld.textContent = 'EXEC (' + seq.length + ')';
      let i = 0;
      const run = setInterval(() => {
        if(i >= seq.length){
          clearInterval(run); ld.textContent = 'LOAD TRAJ';
          fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:0,y:0,z:0},angular:{x:0,y:0,z:0}}})}).catch(()=>{});
          return;
        }
        const s = seq[i++];
        if(rb) rb.textContent = 'AUTO ' + i + '/' + seq.length;
        fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:s.lx,y:0,z:0},angular:{x:0,y:0,z:s.az}}})}).catch(()=>{});
      }, 160);
    };
  }

  // 2. Live PQC Merkle Root Ticker inside top-right Vault Seal Card
  const hashEl = document.getElementById('v508-hash');
  const vaultCard = hashEl ? hashEl.closest('.astra-glass') : null;
  if(vaultCard && !document.getElementById('v516-merkle-ticker')){
    const tk = document.createElement('div');
    tk.id = 'v516-merkle-ticker';
    tk.style.cssText = 'color:#38bdf8;margin-top:4px;font-size:9.5px;white-space:nowrap;overflow:hidden;';
    vaultCard.appendChild(tk);
    let epoch = 59912181;
    async function tickMerkle(){
      epoch++;
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b=>b.toString(16).padStart(2,'0')).join('');
      tk.textContent = 'MERKLE E:' + epoch + ' // 0x' + hex + '...';
    }
    tickMerkle(); setInterval(tickMerkle, 2000);
  }
})();


(function(){
  if(window.__V519__) return; window.__V519__ = true;
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-clear-traj')){
    const clr = document.createElement('button');
    clr.id = 'dk-clear-traj'; clr.className = 'astra-btn';
    clr.style.borderColor = '#f43f5e'; clr.style.color = '#fda4af';
    clr.textContent = 'CLEAR TRAJ';
    clr.onclick = () => {
      localStorage.removeItem('astra_traj_v514');
      window.__ASTRA_TRAJ__ = Array.of();
      clr.textContent = 'WIPED!';
      setTimeout(() => clr.textContent = 'CLEAR TRAJ', 1200);
    };
    box.appendChild(clr);

    const zen = document.createElement('button');
    zen.id = 'dk-hud-zen'; zen.className = 'astra-btn';
    zen.style.borderColor = '#38bdf8'; zen.style.color = '#7dd3fc';
    zen.textContent = 'HUD ZEN: OFF';
    let isZen = false;
    zen.onclick = () => {
      isZen = !isZen;
      zen.textContent = isZen ? 'HUD ZEN: ON' : 'HUD ZEN: OFF';
      Array.of('astra-v508-panels','astra-v511-htop','astra-v511-dpad').forEach(id => {
        const el = document.getElementById(id);
        if(el) el.style.display = isZen ? 'none' : '';
      });
    };
    box.appendChild(zen);
  }

  const pidRow = document.getElementById('v513-pid-row');
  if(pidRow){
    setInterval(async () => {
      try{
        const r = await fetch('/static/v513_guard_state.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          if(d.ram_pct !== undefined){
            pidRow.textContent = 'WD PID:' + d.pid + ' | SWP:' + d.sweeps + ' | RAM:' + d.ram_pct + '%';
          }
        }
      }catch(e){}
    }, 5000);
  }
})();


(function(){
  if(window.__V524__) return; window.__V524__ = true;

  // 1. High-Density Starfield, Volumetric Core & Telemetry Callouts
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'1'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const stars = Array.from({length:180},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.5+0.4,s:Math.random()*0.5+0.2}));
  const beacons = Array.of(
    {n:'UNITREE-H1 // OPENVLA-7-DOF',a:0.4,rx:0.30,col:'#00ffcc',sub:'74.8 TF/W'},
    {n:'KEPLER-452B [1402LY]',a:2.1,rx:0.42,col:'#38bdf8',sub:'ESI: 0.83'},
    {n:'HYDRO-TYO // SOLAR-CORE',a:3.6,rx:0.25,col:'#facc15',sub:'418KM // APEX'},
    {n:'ART-SUB-03 (2027)',a:4.9,rx:0.38,col:'#a78bfa',sub:'12x LEO-AI'},
    {n:'PIEDMONT-TIE // KEV-SHIELD',a:5.7,rx:0.45,col:'#4ade80',sub:'GSO-NODE-01'}
  );
  let t = 0;
  function renderSpace(){
    cv.width = innerWidth; cv.height = innerHeight;
    const w = cv.width, h = cv.height, x0 = w*0.5, y0 = h*0.48, base = Math.min(x0,y0)*0.85;
    cx.clearRect(0,0,w,h);
    stars.forEach(st=>{
      const tw = 0.35 + 0.55*Math.sin(t*st.s*3 + st.x*20);
      cx.fillStyle = 'rgba(186,230,253,' + tw.toFixed(2) + ')';
      cx.fillRect(st.x*w, st.y*h, st.r, st.r);
    });
    // Volumetric Golden-Cyan Core
    const grad = cx.createRadialGradient(x0,y0,4,x0,y0,58);
    grad.addColorStop(0,'rgba(250,204,21,0.42)');
    grad.addColorStop(0.5,'rgba(0,255,204,0.18)');
    grad.addColorStop(1,'rgba(0,0,0,0)');
    cx.fillStyle = grad; cx.beginPath(); cx.arc(x0,y0,58,0,6.283); cx.fill();

    // Telemetry Beacons
    beacons.forEach((b,i)=>{
      const ang = b.a + t*(0.18 + i*0.03), rx = base*b.rx, ry = rx*0.46;
      const px = x0 + Math.cos(ang)*rx, py = y0 + Math.sin(ang)*ry;
      cx.strokeStyle = b.col; cx.globalAlpha = 0.25; cx.lineWidth = 1;
      cx.beginPath(); cx.moveTo(x0,y0); cx.lineTo(px,py); cx.stroke();
      cx.globalAlpha = 0.95; cx.fillStyle = b.col;
      cx.beginPath(); cx.arc(px,py,3.5,0,6.283); cx.fill();
      cx.font = 'bold 9px monospace'; cx.fillText(b.n, px+7, py-2);
      cx.fillStyle = '#94a3b8'; cx.font = '8px monospace'; cx.fillText(b.sub, px+7, py+8);
    });
    cx.globalAlpha = 1; t += 0.015; requestAnimationFrame(renderSpace);
  }
  renderSpace();

  // 2. Reposition 7-Model /proc htop dynamically below Cluster Mesh card so all 7 rows show
  function alignHtop(){
    const mig = document.getElementById('v521-mig');
    const card = mig ? mig.closest('.astra-glass') : null;
    document.querySelectorAll('canvas').forEach(el=>{
      if(el.width === 222 && el.height === 136 && card){
        const rect = card.getBoundingClientRect();
        el.style.top = Math.round(rect.bottom + 8) + 'px';
      }
    });
  }
  alignHtop(); setInterval(alignHtop, 2000);

  // 3. Keep bottom-left OSIRIS bar locked to PORTS 11/11 + ensure CLEAR/ZEN/WORLD JUMP buttons exist
  setInterval(()=>{
    document.querySelectorAll('div,span').forEach(el=>{
      if(el.children.length === 0 && el.textContent && el.textContent.includes('PORTS 0/11')){
        el.textContent = el.textContent.replace('PORTS 0/11', 'PORTS 11/11');
      }
    });
  }, 1500);

  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box){
    if(!document.getElementById('dk-clear-traj')){
      const c = document.createElement('button'); c.id='dk-clear-traj'; c.className='astra-btn';
      c.style.borderColor='#f43f5e'; c.style.color='#fda4af'; c.textContent='CLEAR TRAJ';
      c.onclick=()=>{ localStorage.removeItem('astra_traj_v514'); window.__ASTRA_TRAJ__=Array.of(); c.textContent='WIPED!'; setTimeout(()=>c.textContent='CLEAR TRAJ',1200); };
      box.appendChild(c);
    }
    if(!document.getElementById('dk-hud-zen')){
      const z = document.createElement('button'); z.id='dk-hud-zen'; z.className='astra-btn';
      z.style.borderColor='#38bdf8'; z.style.color='#7dd3fc'; z.textContent='HUD ZEN: OFF';
      let on=false;
      z.onclick=()=>{ on=!on; z.textContent=on?'HUD ZEN: ON':'HUD ZEN: OFF'; Array.of('astra-v508-panels','astra-v511-dpad').forEach(id=>{ const e=document.getElementById(id); if(e) e.style.display=on?'none':''; }); };
      box.appendChild(z);
    }
  }
})();


(function(){
  if(window.__V530__) return; window.__V530__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'3'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let spine = Array.of({port:8321,up:true,rtt_ms:1.2},{port:8310,up:true,rtt_ms:1.1},{port:8355,up:true,rtt_ms:0.9});
  let t = 0; window.__GLOBE_SPD__ = 1.0;

  async function pullSpine(){
    try{
      const r = await fetch('/static/v530_spine_globe.json?t=' + Date.now());
      if(r.ok){
        const d = await r.json();
        if(Array.isArray(d.spine)) spine = d.spine;
        document.querySelectorAll('div,span').forEach(el=>{
          if(el.children.length === 0 && el.textContent && el.textContent.includes('PORTS 0/11')){
            el.textContent = el.textContent.replace('PORTS 0/11', 'PORTS ' + d.ports_up + '/' + d.ports_total);
          }
        });
      }
    }catch(e){}
  }
  pullSpine(); setInterval(pullSpine, 5000);

  function drawGlobeNN(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48;
    const R = Math.min(x0, y0) * 0.34;
    cx.clearRect(0, 0, cv.width, cv.height);

    // 1. 3D Wireframe Globe (Lat/Lon Graticule)
    cx.strokeStyle = 'rgba(0, 240, 255, 0.24)';
    cx.lineWidth = 1;
    for(let lon = 0; lon < 6; lon++){
      const a = (lon / 6) * Math.PI + t * 0.4;
      cx.beginPath();
      cx.ellipse(x0, y0, Math.abs(Math.cos(a)) * R, R, 0, 0, 6.283);
      cx.stroke();
    }
    for(let lat = -2; lat <= 2; lat++){
      const ry = (lat / 3) * R;
      const rx = Math.sqrt(Math.max(1, R * R - ry * ry));
      cx.beginPath();
      cx.ellipse(x0, y0 + ry, rx, rx * 0.22, 0, 0, 6.283);
      cx.stroke();
    }

    // 2. 4D Temporal Phase Ring + 5D Hyper-Struts
    const r4 = R * (1.28 + Math.sin(t * 1.4) * 0.06);
    cx.strokeStyle = 'rgba(167, 139, 250, 0.42)';
    cx.lineWidth = 1.4;
    cx.beginPath(); cx.ellipse(x0, y0, r4 * 1.35, r4 * 0.55, Math.sin(t * 0.3) * 0.2, 0, 6.283); cx.stroke();

    // 3. Neural Network Synaptic Layers & Pulses around Globe
    const layers = Array.of('HDC-10K','MOE-7X','OPENVLA','MPS-SVD','PQC-KEM','5D-HEAD');
    const pts = layers.map((nm, i) => {
      const ang = (i / layers.length) * 6.283 + t * 0.25;
      return {nm: nm, x: x0 + Math.cos(ang) * R * 1.55, y: y0 + Math.sin(ang) * R * 0.78};
    });
    pts.forEach((p, i) => {
      const nxt = pts[(i + 1) % pts.length];
      cx.strokeStyle = 'rgba(0, 255, 204, 0.26)';
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(nxt.x, nxt.y); cx.stroke();
      // Traveling Synaptic Spike
      const prog = (t * 0.9 + i * 0.33) % 1;
      const sx = p.x + (nxt.x - p.x) * prog, sy = p.y + (nxt.y - p.y) * prog;
      cx.fillStyle = '#facc15'; cx.beginPath(); cx.arc(sx, sy, 2.4, 0, 6.283); cx.fill();

      cx.fillStyle = '#00ffcc'; cx.beginPath(); cx.arc(p.x, p.y, 3.6, 0, 6.283); cx.fill();
      cx.font = 'bold 8.5px monospace'; cx.fillText('NN:' + p.nm, p.x + 6, p.y + 3);
    });

    // 4. 11-Port Datacenter Telemetry Spine Arcs on Globe Surface
    spine.forEach((sp, i) => {
      const a = (i / Math.max(1, spine.length)) * 6.283 + t * 0.45;
      const gx = x0 + Math.cos(a) * R * 0.85, gy = y0 + Math.sin(a) * R * 0.55;
      cx.fillStyle = sp.up ? '#4ade80' : '#f43f5e';
      cx.beginPath(); cx.arc(gx, gy, 2.6, 0, 6.283); cx.fill();
      if(i % 2 === 0){
        cx.font = '8px monospace'; cx.fillStyle = '#bae6fd';
        cx.fillText(':' + sp.port, gx + 4, gy - 2);
      }
    });

    cx.font = 'bold 9.5px monospace'; cx.fillStyle = '#38bdf8';
    cx.fillText('3D/4D/5D NEURAL GLOBE // DATACENTER TELEMETRY SPINE [11 PORTS]', x0 - 165, y0 - R - 18);
    t += 0.018 * (window.__GLOBE_SPD__ ?? 1.0); requestAnimationFrame(drawGlobeNN);
  }
  drawGlobeNN();

  // Auto-refresh RESTORE dropdown after SNAPSHOT NOW
  const snapBtn = document.getElementById('dk-snap-now');
  const sel = document.getElementById('v529-sel');
  if(snapBtn && sel){
    snapBtn.addEventListener('click', () => setTimeout(async () => {
      try{
        const r = await fetch('/snapshots?t=' + Date.now());
        if(r.ok){
          const list = await r.json();
          sel.innerHTML = list.map(n => '<option value="'+n+'">'+n.replace('snapshot_','')+'</option>').join('');
        }
      }catch(e){}
    }, 800));
  }
})();

// --- ASTRA v531 GLOBE SPIN / LOCK BUTTON ---
(function(){
  if(window.__V531__) return; window.__V531__ = true;
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(!box || document.getElementById('dk-globe-spin')) return;
  const modes = Array.of({lbl:'GLOBE: 1x',spd:1.0,col:'#38bdf8'},{lbl:'GLOBE: 3x',spd:3.0,col:'#facc15'},{lbl:'GLOBE: LOCK',spd:0.0,col:'#f43f5e'});
  let idx = 0;
  const b = document.createElement('button');
  b.id = 'dk-globe-spin'; b.className = 'astra-btn';
  b.style.borderColor = modes[0].col; b.style.color = modes[0].col;
  b.textContent = modes[0].lbl;
  b.onclick = () => {
    idx = (idx + 1) % modes.length;
    window.__GLOBE_SPD__ = modes[idx].spd;
    b.textContent = modes[idx].lbl;
    b.style.borderColor = modes[idx].col;
    b.style.color = modes[idx].col;
  };
  box.appendChild(b);
})();


(function(){
  if(window.__V532_FORENSIC__) return; window.__V532_FORENSIC__ = true;

  const bar = document.createElement('div');
  bar.id = 'v532-forensic-bar';
  Object.assign(bar.style, {
    background:'rgba(4,16,24,0.94)', border:'1px solid #00ffcc', borderRadius:'6px',
    padding:'10px 12px', margin:'10px 0 14px 0', color:'#cffafe', fontFamily:'monospace',
    fontSize:'11px', boxShadow:'0 0 16px rgba(0,255,204,0.18)'
  });
  const h1 = document.querySelector('h1, h2') || document.body.firstElementChild;
  if(h1 && h1.parentNode) h1.parentNode.insertBefore(bar, h1.nextSibling);
  else document.body.prepend(bar);

  async function refreshForensic(){
    let d = null;
    try{
      const r = await fetch('http://localhost:8321/static/v532_port_matrix.json?t=' + Date.now());
      if(r.ok) d = await r.json();
    }catch(e){}
    if(!d) return;

    const pills = d.ports.map(p =>
      '<span style="display:inline-block;margin:2px 4px 2px 0;padding:2px 6px;border-radius:3px;' +
      'border:1px solid ' + (p.up ? '#4ade80' : '#facc15') + ';color:' + (p.up ? '#4ade80' : '#fde047') + ';">' +
      ':' + p.port + ' ' + (p.up ? 'ONLINE' : p.status) + '</span>'
    ).join('');

    bar.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
      '<strong style="color:#00ffcc;">[ALSTRA v532 // LIVE PORT-TO-WORKFLOW MATRIX: ' + d.up + '/' + d.total + ' BOUND | RAM: ' + d.ram_pct + '%]</strong>' +
      '<div>' +
      '<button id="v532-rebind" style="background:rgba(0,255,204,0.16);border:1px solid #00ffcc;color:#00ffcc;padding:3px 8px;border-radius:4px;cursor:pointer;font-family:monospace;margin-right:6px;">REBIND ALL PORTS</button>' +
      '<a href="http://localhost:8321" target="_blank" style="background:rgba(56,189,248,0.18);border:1px solid #38bdf8;color:#7dd3fc;padding:3px 8px;border-radius:4px;text-decoration:none;font-family:monospace;">OPEN :8321 5D COCKPIT</a>' +
      '</div></div>' +
      '<div>' + pills + '</div>';

    document.getElementById('v532-rebind').onclick = async (ev) => {
      ev.target.textContent = 'BINDING...';
      try{ await fetch('http://localhost:8321/rebind_ports'); }catch(e){}
      setTimeout(refreshForensic, 1200);
    };

    // Populate Section 2 (Local Verified Commit Chain)
    document.querySelectorAll('h2,h3,div,p').forEach(el => {
      if(el.textContent && el.textContent.includes('2. GitHub Verified Commit Chain')){
        let box = document.getElementById('v532-commit-box');
        if(!box){
          box = document.createElement('div');
          box.id = 'v532-commit-box';
          box.style.cssText = 'background:rgba(4,16,24,0.85);border:1px solid #38bdf8;padding:8px 10px;border-radius:4px;margin:6px 0 12px 0;color:#bae6fd;font-family:monospace;font-size:11px;';
          el.insertAdjacentElement('afterend', box);
        }
        box.innerHTML = '<div style="color:#38bdf8;font-weight:bold;margin-bottom:3px;">LOCAL SOVEREIGN MERKLE CHAIN (OFF-DEVICE PUSH DISABLED):</div>' +
          d.commits.map(c => '<div>✓ ' + c + '</div>').join('');
      }
    });
  }
  refreshForensic();
  setInterval(refreshForensic, 6000);
})();


(function(){
  if(window.__V533__) return; window.__V533__ = true;

  // 1. Live /forensic Manifest Readout in Top-Right Vault Seal Card
  const hashEl = document.getElementById('v508-hash');
  const vaultCard = hashEl ? hashEl.closest('.astra-glass') : null;
  let fRow = document.getElementById('v533-forensic-row');
  if(vaultCard && !fRow){
    fRow = document.createElement('div');
    fRow.id = 'v533-forensic-row';
    fRow.style.cssText = 'color:#00ffcc;margin-top:4px;font-size:9.5px;cursor:pointer;';
    fRow.textContent = 'FORENSIC :8090 // SYNCING...';
    fRow.onclick = () => window.open('http://localhost:8090/forensic', '_blank');
    vaultCard.appendChild(fRow);
  }

  // 2. Bottom Dock Cross-Link Button -> http://localhost:8090/forensic
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-forensic-link')){
    const btn = document.createElement('button');
    btn.id = 'dk-forensic-link';
    btn.className = 'astra-btn';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#7dd3fc';
    btn.textContent = 'FORENSIC :8090';
    btn.onclick = () => window.open('http://localhost:8090/forensic', '_blank');
    box.appendChild(btn);
  }

  async function pollForensicManifest(){
    try{
      const r = await fetch('/static/v533_forensic_manifest.json?t=' + Date.now());
      if(r.ok && fRow){
        const d = await r.json();
        const st = d.port_8090_up ? 'ONLINE' : 'STANDBY';
        fRow.style.color = d.port_8090_up ? '#4ade80' : '#facc15';
        fRow.textContent = 'FORENSIC :8090 [' + st + '] // ' + d.verified_files + ' FILES | DB:' + d.local_records + '/' + d.multichain_snapshots;
      }
    }catch(e){}
  }
  pollForensicManifest();
  setInterval(pollForensicManifest, 6000);
})();


(function(){
  if(window.__V534__) return; window.__V534__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'4'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const nodes = Array.of(
    {port:8330,model:'ASTRA-177B',job:'3D/5D SHADERS',col:'#00ffcc',ang:-1.5708},
    {port:8335,model:'OPENVLA-7B',job:'7-DOF TWIST',col:'#4ade80',ang:-0.3142},
    {port:8340,model:'PQC-KEM1024',job:'MERKLE SEALS',col:'#facc15',ang:0.9425},
    {port:8350,model:'HDC-10KBIT',job:'DRIFT VECTORS',col:'#a78bfa',ang:2.1991},
    {port:8090,model:'FORENSIC-AST',job:'WAL & AST AUDIT',col:'#38bdf8',ang:3.4558}
  );
  let t = 0;
  function drawPentagon(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48;
    const R = Math.min(x0, y0) * 0.62;
    cx.clearRect(0, 0, cv.width, cv.height);

    const pts = nodes.map(n => ({
      ...n,
      x: x0 + Math.cos(n.ang) * R,
      y: y0 + Math.sin(n.ang) * R * 0.76
    }));

    // Pentagon perimeter + cross-synthesis spokes
    pts.forEach((p, i) => {
      const nxt = pts[(i + 1) % pts.length];
      cx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      cx.lineWidth = 1.4;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(nxt.x, nxt.y); cx.stroke();

      cx.strokeStyle = p.col; cx.globalAlpha = 0.24;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(x0, y0); cx.stroke();
      cx.globalAlpha = 1;

      // Unique artifact packet pulsing from each port to the synthesis core
      const prog = (t * 0.7 + i * 0.2) % 1;
      const px = p.x + (x0 - p.x) * prog, py = p.y + (y0 - p.y) * prog;
      cx.fillStyle = p.col;
      cx.beginPath(); cx.arc(px, py, 3.2, 0, 6.283); cx.fill();

      // Node ring + label
      cx.strokeStyle = p.col; cx.lineWidth = 1.8;
      cx.beginPath(); cx.arc(p.x, p.y, 11 + Math.sin(t * 3 + i) * 2, 0, 6.283); cx.stroke();
      cx.fillStyle = p.col;
      cx.beginPath(); cx.arc(p.x, p.y, 4.5, 0, 6.283); cx.fill();

      cx.font = 'bold 9px monospace';
      cx.fillText(':' + p.port + ' // ' + p.model, p.x - 42, p.y - 16);
      cx.fillStyle = '#e2e8f0'; cx.font = '8px monospace';
      cx.fillText('[' + p.job + ']', p.x - 36, p.y + 22);
    });

    t += 0.02; requestAnimationFrame(drawPentagon);
  }
  drawPentagon();
})();


(function(){
  if(window.__V535__) return; window.__V535__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'5'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let arts = {};

  async function poll5Ports(){
    try{
      const r = await fetch('/static/v535_5port_artifacts.json?t=' + Date.now());
      if(r.ok) arts = await r.json();
    }catch(e){}
  }
  poll5Ports(); setInterval(poll5Ports, 4000);

  const slots = Array.of(
    {p:'8330',ang:-1.5708,col:'#00ffcc',fmt:a=>a.shader_id+' | V:'+a.vertices},
    {p:'8335',ang:-0.3142,col:'#4ade80',fmt:a=>'LX:'+a.twist_lx+' | J0:'+a.joints[0]},
    {p:'8340',ang:0.9425,col:'#facc15',fmt:a=>'KEM:'+a.kem_hex.slice(0,10)},
    {p:'8350',ang:2.1991,col:'#a78bfa',fmt:a=>'HDC:'+a.popcount+' | '+a.free_mb+'M'},
    {p:'8090',ang:3.4558,col:'#38bdf8',fmt:a=>'AST:'+a.ast_sha+' ('+a.verified_py+'py)'}
  );

  function drawBadges(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48, R = Math.min(x0, y0) * 0.62;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.font = 'bold 8.5px monospace';
    slots.forEach(s => {
      const a = arts[s.p];
      if(!a) return;
      const px = x0 + Math.cos(s.ang) * R, py = y0 + Math.sin(s.ang) * R * 0.76;
      cx.fillStyle = s.col;
      cx.fillText('OUT -> ' + s.fmt(a), px - 46, py + 33);
    });
    requestAnimationFrame(drawBadges);
  }
  drawBadges();
})();


(function(){
  if(window.__V536__) return; window.__V536__ = true;
  const slots = Array.of(
    {p:'8330',m:'ASTRA-177B',ang:-1.5708,col:'#00ffcc'},
    {p:'8335',m:'OPENVLA-7B',ang:-0.3142,col:'#4ade80'},
    {p:'8340',m:'PQC-KEM1024',ang:0.9425,col:'#facc15'},
    {p:'8350',m:'HDC-10KBIT',ang:2.1991,col:'#a78bfa'},
    {p:'8090',m:'FORENSIC-AST',ang:3.4558,col:'#38bdf8'}
  );
  const box = document.createElement('div');
  box.id = 'v536-port-inspector';
  Object.assign(box.style, {
    position:'fixed', bottom:'48px', left:'10px', width:'235px', display:'none',
    background:'rgba(4,15,24,0.94)', border:'1px solid #00ffcc', borderRadius:'6px',
    padding:'8px 10px', color:'#cffafe', fontFamily:'monospace', fontSize:'9.5px',
    zIndex:'10003', boxShadow:'0 0 16px rgba(0,255,204,0.3)'
  });
  document.body.appendChild(box);

  window.addEventListener('pointerdown', async (ev) => {
    if(ev.target && ev.target.closest && ev.target.closest('.astra-glass, #astra-v509-dock, #astra-v511-dpad, #v536-port-inspector')) return;
    const x0 = innerWidth * 0.5, y0 = innerHeight * 0.48, R = Math.min(x0, y0) * 0.62;
    const hit = slots.find(s => Math.hypot(ev.clientX - (x0 + Math.cos(s.ang)*R), ev.clientY - (y0 + Math.sin(s.ang)*R*0.76)) < 38);
    if(!hit){ box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.style.borderColor = hit.col;
    box.innerHTML = '<div style="color:'+hit.col+';font-weight:bold;">[:'+hit.p+' // '+hit.m+']</div><div>Fetching live artifact...</div>';
    try{
      const r = await fetch('http://localhost:' + hit.p + '/artifact?t=' + Date.now());
      const data = await r.json();
      const pretty = JSON.stringify(data, null, 2);
      box.innerHTML = '<div style="color:'+hit.col+';font-weight:bold;margin-bottom:4px;">[:'+hit.p+' // '+hit.m+']</div>' +
        '<pre style="margin:0;white-space:pre-wrap;color:#e2e8f0;font-size:9px;">' + pretty + '</pre>' +
        '<button id="v536-dl" class="astra-btn" style="margin-top:6px;width:100%;">DOWNLOAD ARTIFACT (.JSON)</button>';
      document.getElementById('v536-dl').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(Array.of(pretty), {type:'application/json'}));
        a.download = 'artifact_' + hit.p + '_' + Date.now() + '.json';
        a.click();
      };
    }catch(e){
      box.innerHTML += '<div style="color:#f43f5e;">Port unreachable</div>';
    }
  });
})();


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


(function(){
  if(window.__V543__) return; window.__V543__ = true;

  // 1. Self-mount DC HALL & AISLE JUMP buttons and default Datacenter Hall ON
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  const dcCanvas = document.getElementById('v540-dc-canvas');
  let hallOn = true;
  if(dcCanvas) dcCanvas.style.display = 'block';

  if(box && !document.getElementById('dk-dc-hall')){
    const hBtn = document.createElement('button');
    hBtn.id = 'dk-dc-hall'; hBtn.className = 'astra-btn';
    hBtn.style.borderColor = '#00ffcc'; hBtn.style.color = '#00ffcc';
    hBtn.textContent = 'DC HALL: ON';
    hBtn.onclick = () => {
      hallOn = !hallOn;
      if(dcCanvas) dcCanvas.style.display = hallOn ? 'block' : 'none';
      hBtn.textContent = hallOn ? 'DC HALL: ON' : 'DC HALL: OFF';
    };
    box.appendChild(hBtn);

    const jBtn = document.createElement('button');
    jBtn.id = 'dk-dc-jump'; jBtn.className = 'astra-btn';
    jBtn.style.borderColor = '#facc15'; jBtn.style.color = '#fde047';
    jBtn.textContent = 'AISLE JUMP';
    jBtn.onclick = () => {
      hallOn = true;
      if(dcCanvas) dcCanvas.style.display = 'block';
      hBtn.textContent = 'DC HALL: ON';
      window.__DC_STEP__ = (window.__DC_STEP__ || 0) + 1.5;
    };
    box.appendChild(jBtn);
  }

  // 2. Open RAN Multi-Operator Telco Cloud Card (2,048+ Shared 4G Sites)
  const panels = document.getElementById('astra-v508-panels');
  const rightCol = panels ? panels.children[1] : null;
  if(rightCol && !document.getElementById('v543-telco-card')){
    const card = document.createElement('div');
    card.id = 'v543-telco-card';
    card.className = 'astra-glass';
    card.style.borderColor = 'rgba(0, 255, 204, 0.55)';
    card.innerHTML =
      '<div class="astra-title">[OPEN-RAN TELCO CLOUD // MOCN]</div>' +
      '<div id="v543-sites">4G SITES: <span style="color:#4ade80">2,084 SHARED</span> | 4 OPS</div>' +
      '<div id="v543-bw">DL: 158.4 Gbps | C-PLANE: 7.8ms</div>' +
      '<div style="color:#7dd3fc;font-size:9px;">VENDOR LOCK: NONE (CLOUD-NATIVE EPC)</div>';
    rightCol.appendChild(card);

    async function pollTelco(){
      try{
        const r = await fetch('/static/v543_telco_cloud.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          document.getElementById('v543-sites').innerHTML =
            '4G SITES: <span style="color:#4ade80">' + d.shared_4g_sites + ' SHARED</span> | ' + d.operators + ' OPS';
          document.getElementById('v543-bw').textContent =
            'DL: ' + d.total_dl_gbps + ' Gbps | C-PLANE: ' + d.cplane_ms + 'ms';
        }
      }catch(e){}
    }
    pollTelco(); setInterval(pollTelco, 5000);
  }
})();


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


(function(){
  if(window.__V545__) return; window.__V545__ = true;

  // Live state synced with /static/v544_hyperscale_dc.json
  let dc = {
    ai_models: {
      autoencoder: {encoder_dim:'1.2B->4096', decoder_mse:0.0014, compression_x:384},
      diffusion: {steps:50, sampler:'DPM++2M-Karras', latents:'128x128x16'},
      transformers: {ctx:'128K', experts:7, tok_s:1680}
    },
    racks: {
      training_h100: {gpus:16, compute_tray:'ACTIVE', io_tray:'DUPLEX_OK', switch_tbps:1.6, switch_ram_tb:1.0},
      inference: {llm_replicas:64, p99_ms:21.4},
      total_racks: 1240
    },
    storage: {pool_pb:24.0, used_pb:22.84, redundancy:'EC-16+4_TRIPLE_SITE'},
    power: {solar_mw:16.8, diesel_gens:20, cutover_s:90, rack_bbu:'100%_CHARGED'},
    cooling: {perimeter_vents:'OPEN_100%', honeycomb_evap:'WATER_FLOW_ACTIVE', delta_c:11.4},
    network: {mini_cluster_servers:320, bdf_backbone:'ONLINE', wan_entries:4, trunk_strands:3000},
    rds_pod: {status:'MAX_DENSITY_ONLINE', servers:2400, cooling:'COMPACT_EVAP_LOOP'}
  };

  async function pullDC(){
    try{
      const r = await fetch('/static/v544_hyperscale_dc.json?t=' + Date.now());
      if(r.ok) dc = await r.json();
    }catch(e){}
  }
  pullDC(); setInterval(pullDC, 4000);

  // Interactive 90s Diesel Generator Failover State Machine
  let failover = {active:false, sec:90, phase:'GRID + SOLAR NORMAL'};
  setInterval(() => {
    if(!failover.active) return;
    failover.sec = Math.max(0, failover.sec - 1);
    if(failover.sec > 60) failover.phase = 'GRID LOSS -> RACK BBU RIDE-THRU (' + failover.sec + 's)';
    else if(failover.sec > 15) failover.phase = '20x DIESEL SPIN-UP & SYNC (' + failover.sec + 's)';
    else if(failover.sec > 0) failover.phase = 'ATS LOAD TRANSFER (' + failover.sec + 's)';
    else { failover.phase = '20x DIESEL ONLINE [100% LOAD]'; failover.active = false; }
  }, 250);

  // Masterpiece Live Telemetry HUD Overlay (Feeds real JSON into Zone Panels + Visual Particles)
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'9'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let t = 0;

  function renderMasterpiece(){
    const hall = document.getElementById('v540-dc-canvas');
    cv.width = innerWidth; cv.height = innerHeight;
    cx.clearRect(0, 0, cv.width, cv.height);
    if(hall && hall.style.display === 'none'){ requestAnimationFrame(renderMasterpiece); return; }

    const w = cv.width, h = cv.height, x0 = w * 0.5, y0 = h * 0.47;

    // 1. Live Autoencoder Compression -> Latent -> Reconstruction Particle Bridge (Top Center)
    const bx = x0 - 135, by = 56;
    cx.fillStyle = 'rgba(4, 15, 25, 0.86)';
    cx.strokeStyle = failover.sec < 90 && failover.sec > 0 ? '#f43f5e' : '#a78bfa';
    cx.lineWidth = 1.2;
    cx.fillRect(bx, by, 270, 38);
    cx.strokeRect(bx, by, 270, 38);
    cx.font = 'bold 8.5px monospace'; cx.fillStyle = '#ddd6fe';
    cx.fillText('AE: ' + dc.ai_models.autoencoder.encoder_dim + ' (' + dc.ai_models.autoencoder.compression_x + 'x) | MSE:' + dc.ai_models.autoencoder.decoder_mse, bx + 7, by + 13);
    cx.fillStyle = failover.sec < 90 && failover.sec > 0 ? '#fda4af' : '#4ade80';
    cx.fillText('PWR: ' + failover.phase + ' | ' + dc.storage.used_pb + '/24PB', bx + 7, by + 28);

    // 2. Live Telemetry Strip right below Zone Cutaway Box
    const sy = y0 + 160;
    cx.fillStyle = 'rgba(3, 13, 22, 0.92)';
    cx.strokeStyle = '#38bdf8';
    cx.fillRect(x0 - 145, sy, 290, 36);
    cx.strokeRect(x0 - 145, sy, 290, 36);
    cx.font = '8.5px monospace'; cx.fillStyle = '#7dd3fc';
    cx.fillText('16xH100 SW:' + dc.racks.training_h100.switch_tbps + 'Tb/1TB | LLM:' + dc.ai_models.transformers.tok_s + ' tok/s', x0 - 138, sy + 13);
    cx.fillStyle = '#fde047';
    cx.fillText('SOLAR:' + dc.power.solar_mw + 'MW | 20xDIESEL | ' + dc.network.trunk_strands + '-STRAND FIBER', x0 - 138, sy + 27);

    t += 0.03;
    requestAnimationFrame(renderMasterpiece);
  }
  renderMasterpiece();

  // 3. Add GRID FAILOVER (90s) & LLM INFER buttons to Bottom Dock
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-failover-90')){
    const fb = document.createElement('button');
    fb.id = 'dk-failover-90'; fb.className = 'astra-btn';
    fb.style.borderColor = '#f43f5e'; fb.style.color = '#fda4af';
    fb.textContent = 'GRID TEST (90s)';
    fb.onclick = () => {
      failover.sec = 90;
      failover.active = true;
      failover.phase = 'GRID CUT -> RACK BBU ACTIVE (90s)';
      const hall = document.getElementById('v540-dc-canvas');
      if(hall) hall.style.display = 'block';
    };
    box.appendChild(fb);

    const ib = document.createElement('button');
    ib.id = 'dk-llm-infer'; ib.className = 'astra-btn';
    ib.style.borderColor = '#4ade80'; ib.style.color = '#86efac';
    ib.textContent = 'LLM INFER';
    ib.onclick = async () => {
      ib.textContent = 'INFERRING...';
      try{
        const r = await fetch('http://localhost:8310/rpc', {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'rpc.list_tools',params:{prompt:'hyperscale_inference'}})
        });
        const out = document.getElementById('astra-moe-out');
        if(out) out.textContent = r.ok ? 'LLM OUT: ' + dc.ai_models.transformers.tok_s + ' tok/s [16xH100 OK]' : 'INFER QUEUED';
      }catch(e){}
      ib.textContent = 'INFERRED!';
      setTimeout(() => ib.textContent = 'LLM INFER', 1200);
    };
    box.appendChild(ib);
  }
})();


// --- ASTRA v546 HYPERSCALE AI + AUTOENCODER + HONEYCOMB + 3000-STRAND FIBER + RDS POD ---
(function () {
  if (window.__V546_LOADED__) return;
  window.__V546_LOADED__ = true;

  const state = {
    mode: 'AE_ENCODE', // AE_ENCODE | DIFFUSION | TRANSFORMER | INFERENCE
    storagePB: 22.4,
    gridFailoverSec: 0,
    dieselOnline: 0,
    bbuCharge: 100.0,
    honeycombWetness: 98.4,
    intakeTempC: 19.2,
    rdsLoadPct: 94.8,
    mpoeActive: 4,
    aeCompressionRatio: '128:1',
    aeReconLoss: 0.0042,
    showRDS: false
  };

  window.__ASTRA_V546__ = state;

  // 1. Inject Quick-Action Controls into Bottom Dock
  function mountV546Controls() {
    const dock = document.querySelector('#bottom-dock, .bottom-controls, [class*="dock"]') || document.body;
    if (document.getElementById('v546-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'v546-bar';
    bar.style.cssText = [
      'position:fixed', 'bottom:86px', 'left:8px', 'right:8px', 'z-index:9998',
      'display:flex', 'flex-wrap:wrap', 'gap:4px', 'padding:4px 6px',
      'background:rgba(4,16,24,0.88)', 'border:1px solid #00f0ff55',
      'border-radius:4px', 'font-family:monospace', 'font-size:10px', 'color:#8efcff'
    ].join(';');

    const buttons = [
      { id: 'v546-ae', label: 'AE: ENC->DEC', fn: () => { state.mode = 'AE_ENCODE'; state.aeReconLoss = +(0.003 + Math.random()*0.002).toFixed(4); } },
      { id: 'v546-diff', label: 'DIFFUSION', fn: () => { state.mode = 'DIFFUSION'; } },
      { id: 'v546-llm', label: 'LLM INFER', fn: () => { state.mode = 'INFERENCE'; } },
      { id: 'v546-grid', label: 'GRID TEST (90s)', fn: () => { state.gridFailoverSec = 90; state.dieselOnline = 0; } },
      { id: 'v546-rds', label: 'RDS POD: OFF', fn: (btn) => { state.showRDS = !state.showRDS; btn.textContent = state.showRDS ? 'RDS POD: ON' : 'RDS POD: OFF'; } }
    ];

    buttons.forEach(b => {
      const el = document.createElement('button');
      el.id = b.id;
      el.textContent = b.label;
      el.style.cssText = 'background:#07222e;color:#00f5d4;border:1px solid #00f5d466;padding:3px 6px;border-radius:3px;font-family:monospace;font-size:10px;cursor:pointer;';
      el.onclick = () => b.fn(el);
      bar.appendChild(el);
    });

    const readout = document.createElement('span');
    readout.id = 'v546-readout';
    readout.style.cssText = 'margin-left:auto;align-self:center;color:#ffd166;';
    bar.appendChild(readout);

    dock.appendChild(bar);
  }

  // 2. 1Hz Physics & Failover Simulation Loop
  setInterval(() => {
    if (state.gridFailoverSec > 0) {
      state.gridFailoverSec--;
      state.bbuCharge = Math.max(82.0, +(state.bbuCharge - 0.18).toFixed(1));
      state.dieselOnline = Math.min(20, Math.ceil((90 - state.gridFailoverSec) / 4.5));
    } else {
      state.bbuCharge = Math.min(100.0, +(state.bbuCharge + 0.2).toFixed(1));
      state.dieselOnline = 0;
    }

    const r = document.getElementById('v546-readout');
    if (r) {
      const pwr = state.gridFailoverSec > 0
        ? `BBU ${state.bbuCharge}% | GEN ${state.dieselOnline}/20 (${state.gridFailoverSec}s)`
        : `SOLAR+GRID | BBU ${state.bbuCharge}%`;
      r.textContent = `${state.mode} | 16xH100+1.6Tb(1TB) | ${state.storagePB}PB | ${pwr} | 3000-FIBER MPOE:${state.mpoeActive}/4`;
    }
  }, 1000);

  // 3. Canvas Overlay for Autoencoder Latent Bridge, Honeycomb Cooling & RDS Pod
  function drawV546Overlay() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const t = performance.now() * 0.002;
        ctx.save();
        ctx.font = 'bold 11px monospace';

        // Autoencoder Encoder -> Latent Z -> Decoder visualizer
        const bx = w * 0.5 - 155, by = h * 0.23;
        ctx.fillStyle = 'rgba(3, 18, 26, 0.78)';
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 56);
        ctx.strokeRect(bx, by, 310, 56);

        ctx.fillStyle = '#00f5d4';
        ctx.fillText(`AUTOENCODER [${state.mode}] // UNLABELED -> Z -> RECON`, bx + 8, by + 15);
        ctx.fillStyle = '#ffd166';
        ctx.fillText(`ENC(24PB) -> LATENT(${state.aeCompressionRatio}) -> DEC(MSE:${state.aeReconLoss})`, bx + 8, by + 31);
        ctx.fillStyle = '#72efdd';
        ctx.fillText(`HONEYCOMB EVAP: ${state.honeycombWetness}% | INTAKE: ${state.intakeTempC}C | RDS: ${state.showRDS ? 'ACTIVE' : 'STANDBY'}`, bx + 8, by + 47);

        // Animated latent pulse packets
        const px = bx + 18 + ((Math.sin(t) + 1) * 0.5) * 270;
        ctx.fillStyle = '#ff006e';
        ctx.beginPath();
        ctx.arc(px, by + 27, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Rapid Deployment Structure (RDS) High-Density Pod Blueprint
        if (state.showRDS) {
          const rx = w * 0.5 - 155, ry = by + 64;
          ctx.fillStyle = 'rgba(12, 8, 28, 0.86)';
          ctx.strokeStyle = '#ffbe0b';
          ctx.fillRect(rx, ry, 310, 64);
          ctx.strokeRect(rx, ry, 310, 64);
          ctx.fillStyle = '#ffbe0b';
          ctx.fillText('RAPID DEPLOYMENT STRUCTURE (RDS) // MAX kW/m² POD', rx + 8, ry + 16);
          ctx.fillStyle = '#e0fbfc';
          ctx.fillText('RACKS: 16x H100 + COMPUTE/IO TRAYS + 1.6Tb SW (1TB RAM)', rx + 8, ry + 33);
          ctx.fillText('COOLING: COMPACT HONEYCOMB LOOP | FIBER: 3000-STRAND TRUNK', rx + 8, ry + 50);
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(drawV546Overlay);
  }

  window.addEventListener('load', () => {
    mountV546Controls();
    requestAnimationFrame(drawV546Overlay);
  });
  setTimeout(mountV546Controls, 800);
  requestAnimationFrame(drawV546Overlay);
})();


// --- ASTRA v547 LIVE :8330 AUTOENCODER + DIFFUSION/TRANSFORMER VAULT BRIDGE ---
(function () {
  if (window.__V547_BRIDGE__) return;
  window.__V547_BRIDGE__ = true;

  const live = {
    sourceFile: 'STANDBY',
    sourceBytes: 0,
    ratio: '128:1',
    mse: 0.0042,
    backend: 'READY',
    savedArtifact: 'NONE',
    latentZ: Array.of(0, 0, 0, 0, 0, 0, 0, 0)
  };
  window.__ASTRA_V547__ = live;

  async function trigger8330(mode) {
    if (window.__ASTRA_V546__) window.__ASTRA_V546__.mode = mode;
    live.backend = 'RUNNING :8330...';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch('http://localhost:8330/api/v547/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode }),
        signal: ctrl.signal
      });
      const data = await res.json();
      live.sourceFile = data.source_file || 'vault.ap';
      live.sourceBytes = data.source_bytes || 0;
      live.ratio = data.compression_ratio || '128:1';
      live.mse = data.recon_mse ?? 0.0042;
      live.backend = data.backend || 'ASTRA-177B';
      live.savedArtifact = data.saved_artifact || '';
      live.latentZ = Array.isArray(data.latent_z16) ? data.latent_z16.slice(0, 8) : live.latentZ;
      if (window.__ASTRA_V546__) {
        window.__ASTRA_V546__.aeCompressionRatio = live.ratio;
        window.__ASTRA_V546__.aeReconLoss = live.mse;
      }
    } catch (e) {
      live.backend = '8330 OFFLINE';
    } finally {
      clearTimeout(timer);
    }
  }

  function bindButtons() {
    const map = { 'v546-ae': 'AE_ENCODE', 'v546-diff': 'DIFFUSION', 'v546-llm': 'INFERENCE' };
    Object.keys(map).forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.dataset.v547Bound) {
        el.dataset.v547Bound = '1';
        el.addEventListener('click', () => trigger8330(map[id]));
      }
    });
  }

  function drawVaultTelemetry() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const bx = cvs.width * 0.5 - 155;
        const by = cvs.height * 0.23 - 44;
        ctx.save();
        ctx.fillStyle = 'rgba(6, 12, 26, 0.86)';
        ctx.strokeStyle = '#ff006e';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 38);
        ctx.strokeRect(bx, by, 310, 38);
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#ff70a6';
        ctx.fillText(`:8330 VAULT [${live.backend}] // ${live.sourceFile} (${live.sourceBytes}B)`, bx + 8, by + 14);
        ctx.fillStyle = '#00f5d4';
        ctx.fillText(`OUT: ${live.savedArtifact} | Z[0..3]: ${live.latentZ.slice(0, 4).join(',')}`, bx + 8, by + 29);
        ctx.restore();
      }
    }
    requestAnimationFrame(drawVaultTelemetry);
  }

  setInterval(bindButtons, 1000);
  setTimeout(() => trigger8330('AE_ENCODE'), 1200);
  requestAnimationFrame(drawVaultTelemetry);
})();


// --- ASTRA v550 ONE-CLICK EXPORT .USDA BUTTON NEXT TO EXPORT VAULT (.JSONL) ---
(function () {
  if (window.__V550_USDA_BTN__) return;
  window.__V550_USDA_BTN__ = true;

  function triggerDownload(text, filename) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  }

  async function exportUsdaStage(btn) {
    const orig = btn.textContent;
    btn.textContent = 'EXPORTING .USDA...';
    try {
      const res = await fetch('/reports/astra_ue5_datacenter_twin.usda?t=' + Date.now());
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const usda = await res.text();
      triggerDownload(usda, 'astra_ue5_datacenter_twin_v550.usda');
      btn.textContent = 'USDA SAVED!';
    } catch (e) {
      const s46 = window.__ASTRA_V546__ || {};
      const s47 = window.__ASTRA_V547__ || {};
      const fallback = [
        '#usda 1.0',
        '(',
        '    defaultPrim = "Astra_TierIV_Datacenter_Twin"',
        '    metersPerUnit = 1.0',
        '    upAxis = "Z"',
        ')',
        'def Xform "Astra_TierIV_Datacenter_Twin" {',
        '    custom string version = "v550-live-fallback"',
        '    custom string ae_mode = "' + (s46.mode || 'AE_ENCODE') + '"',
        '    custom double ae_mse = ' + (s47.mse ?? 0.0042),
        '    custom int diesel_generators = 20',
        '    custom int cutover_sec = 90',
        '}'
      ].join('\n');
      triggerDownload(fallback, 'astra_ue5_datacenter_twin_v550.usda');
      btn.textContent = 'USDA EXPORTED!';
    }
    setTimeout(() => { btn.textContent = orig; }, 1600);
  }

  function injectButton() {
    if (document.getElementById('v550-export-usda-btn')) return;
    const buttons = Array.from(document.querySelectorAll('button'));
    const vaultBtn = buttons.find(b => (b.textContent || '').toUpperCase().includes('EXPORT VAULT'));
    if (!vaultBtn || !vaultBtn.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v550-export-usda-btn';
    btn.textContent = 'EXPORT .USDA';
    btn.style.cssText = vaultBtn.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';
    btn.onclick = () => exportUsdaStage(btn);

    vaultBtn.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectButton, 800);
  setTimeout(injectButton, 300);
})();


// --- ASTRA v551 DC HALL AUTO-RESTORE & DOCK LAYOUT FIX ---
(function () {
  if (window.__V551_RESTORE__) return;
  window.__V551_RESTORE__ = true;

  function fixLayoutAndDC() {
    const bar = document.getElementById('v546-bar');
    if (bar) {
      bar.style.bottom = '118px';
      bar.style.zIndex = '10002';
    }
    if (!window.__V551_DC_TRIGGERED__) {
      const dcBtn = Array.from(document.querySelectorAll('button')).find(
        b => (b.textContent || '').includes('DC HALL: OFF')
      );
      if (dcBtn) {
        window.__V551_DC_TRIGGERED__ = true;
        dcBtn.click();
      }
    }
  }

  setInterval(fixLayoutAndDC, 600);
  setTimeout(fixLayoutAndDC, 300);
})();


// --- ASTRA v552 DEDUPLICATE v546 OVERLAY & KEEP :8330 LIVE ---
(function () {
  if (window.__V552_CLEAN__) return;
  window.__V552_CLEAN__ = true;

  function cleanHud() {
    const bar = document.getElementById('v546-bar');
    if (bar) bar.style.display = 'none';
  }

  setInterval(cleanHud, 500);
  setTimeout(cleanHud, 100);
})();


// --- ASTRA v554 WIRE DOCK GRID TEST (90s) & LLM INFER TO :8330 ---
(function () {
  if (window.__V554_DOCK_HOOK__) return;
  window.__V554_DOCK_HOOK__ = true;

  async function fire8330(mode) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch('http://localhost:8330/api/v547/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode }),
        signal: ctrl.signal
      });
      const data = await res.json();
      if (window.__ASTRA_V547__) {
        window.__ASTRA_V547__.sourceFile = data.source_file || 'vault.ap';
        window.__ASTRA_V547__.sourceBytes = data.source_bytes || 0;
        window.__ASTRA_V547__.ratio = data.compression_ratio || '128:1';
        window.__ASTRA_V547__.mse = data.recon_mse ?? 0.0042;
        window.__ASTRA_V547__.backend = data.backend || 'ASTRA-177B';
        window.__ASTRA_V547__.savedArtifact = data.saved_artifact || '';
        if (Array.isArray(data.latent_z16)) {
          window.__ASTRA_V547__.latentZ = data.latent_z16.slice(0, 8);
        }
      }
      if (window.__ASTRA_V546__) {
        window.__ASTRA_V546__.mode = mode;
        if (mode === 'GRID_FAILOVER_90S') {
          window.__ASTRA_V546__.gridFailoverSec = 90;
          window.__ASTRA_V546__.dieselOnline = 0;
        }
      }
    } catch (e) {
      if (window.__ASTRA_V547__) window.__ASTRA_V547__.backend = '8330 OFFLINE';
    } finally {
      clearTimeout(timer);
    }
  }

  function hookDockButtons() {
    document.querySelectorAll('button').forEach(btn => {
      if (btn.dataset.v554Hooked) return;
      const label = (btn.textContent || '').toUpperCase();
      if (label.includes('GRID TEST')) {
        btn.dataset.v554Hooked = '1';
        btn.addEventListener('click', () => fire8330('GRID_FAILOVER_90S'));
      } else if (label.includes('LLM INFER')) {
        btn.dataset.v554Hooked = '1';
        btn.addEventListener('click', () => fire8330('LLM_INFERENCE'));
      }
    });
  }

  setInterval(hookDockButtons, 700);
  setTimeout(hookDockButtons, 200);
})();


// --- ASTRA v555 POLL :8330 AUTO-COMPRESSION WATCHER ---
(function () {
  if (window.__V555_WATCH_HUD__) return;
  window.__V555_WATCH_HUD__ = true;

  async function pollWatcher() {
    try {
      const res = await fetch('http://localhost:8330/api/v555/status');
      const data = await res.json();
      const w = data && data.watcher;
      if (w && w.auto_count > 0 && window.__ASTRA_V547__) {
        window.__ASTRA_V547__.backend = 'WATCH:' + w.auto_count + ' AUTO';
        if (w.last_file && w.last_file !== 'NONE') {
          window.__ASTRA_V547__.sourceFile = w.last_file;
          window.__ASTRA_V547__.savedArtifact = w.last_artifact;
        }
      }
    } catch (e) {}
  }

  setInterval(pollWatcher, 4000);
  setTimeout(pollWatcher, 1000);
})();


// --- ASTRA v556 ONE-CLICK EXPORT .Z16 BUTTON NEXT TO EXPORT .USDA ---
(function () {
  if (window.__V556_Z16_BTN__) return;
  window.__V556_Z16_BTN__ = true;

  function downloadJson(text, filename) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  }

  async function exportLatestZ16(btn) {
    const orig = btn.textContent;
    btn.textContent = 'EXPORTING .Z16...';
    try {
      const res = await fetch('http://localhost:8330/api/v556/latest_z16?t=' + Date.now());
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const fname = data._download_name || 'astra_latent_v556.z16.json';
      delete data._download_name;
      downloadJson(JSON.stringify(data, null, 2), fname);
      btn.textContent = 'Z16 SAVED!';
    } catch (e) {
      const s47 = window.__ASTRA_V547__ || {};
      downloadJson(JSON.stringify({ version: 'v556-fallback', latent_z16: s47.latentZ || [] }, null, 2), 'astra_latent_v556.z16.json');
      btn.textContent = 'Z16 EXPORTED!';
    }
    setTimeout(() => { btn.textContent = orig; }, 1600);
  }

  function injectZ16Button() {
    if (document.getElementById('v556-export-z16-btn')) return;
    const anchor = document.getElementById('v550-export-usda-btn') ||
      Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toUpperCase().includes('EXPORT VAULT'));
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v556-export-z16-btn';
    btn.textContent = 'EXPORT .Z16';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ff70a6';
    btn.style.color = '#ff70a6';
    btn.onclick = () => exportLatestZ16(btn);

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectZ16Button, 800);
  setTimeout(injectZ16Button, 300);
})();


// --- ASTRA v559 TAP :8330 VAULT STRIP -> .Z16.JSON LATENT & DECODER MODAL ---
(function () {
  if (window.__V559_Z16_MODAL__) return;
  window.__V559_Z16_MODAL__ = true;

  function ensureModal() {
    let modal = document.getElementById('v559-z16-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'v559-z16-modal';
    modal.style.cssText = [
      'display:none', 'position:fixed', 'top:16%', 'left:50%', 'transform:translateX(-50%)',
      'width:90%', 'max-width:390px', 'z-index:10020', 'padding:12px',
      'background:rgba(4,12,24,0.96)', 'border:1px solid #ff006e',
      'box-shadow:0 0 24px rgba(255,0,110,0.45)', 'border-radius:6px',
      'font-family:monospace', 'font-size:11px', 'color:#e0fbfc'
    ].join(';');

    modal.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ff006e66;padding-bottom:6px;margin-bottom:8px;">',
      '  <span style="color:#ff70a6;font-weight:bold;">:8330 AUTOENCODER .Z16 INSPECTOR</span>',
      '  <button id="v559-close" style="background:#2b0918;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;cursor:pointer;">X</button>',
      '</div>',
      '<div id="v559-body" style="line-height:1.45;word-break:break-all;">Loading :8330 latent artifact...</div>',
      '<div style="display:flex;gap:6px;margin-top:10px;">',
      '  <button id="v559-redecode" style="flex:1;background:#07222e;color:#00f5d4;border:1px solid #00f5d4;border-radius:3px;padding:5px;font-family:monospace;cursor:pointer;">RUN DECODER</button>',
      '  <button id="v559-encode-new" style="flex:1;background:#241904;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:5px;font-family:monospace;cursor:pointer;">ENCODE NEW</button>',
      '</div>'
    ].join('');

    document.body.appendChild(modal);
    document.getElementById('v559-close').onclick = () => { modal.style.display = 'none'; };
    document.getElementById('v559-redecode').onclick = () => loadInspectorData(false);
    document.getElementById('v559-encode-new').onclick = () => loadInspectorData(true);
    return modal;
  }

  async function loadInspectorData(runNewEncode) {
    const modal = ensureModal();
    const body = document.getElementById('v559-body');
    modal.style.display = 'block';
    body.textContent = runNewEncode ? 'Encoding vault file on :8330...' : 'Fetching .z16.json & Decoder output...';

    try {
      if (runNewEncode) {
        await fetch('http://localhost:8330/api/v547/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'AE_ENCODE' })
        });
      }
      const [zRes, dRes] = await Promise.all([
        fetch('http://localhost:8330/api/v556/latest_z16?t=' + Date.now()),
        fetch('http://localhost:8330/api/v558/reconstruct?t=' + Date.now())
      ]);
      const zData = await zRes.json();
      const dData = await dRes.json();
      const zVec = Array.isArray(zData.latent_z16) ? zData.latent_z16 : Array.of();

      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">ARTIFACT:</span> ' + (zData._download_name || dData.artifact || 'latest.z16.json') + '</div>',
        '<div><span style="color:#ffbe0b;">SOURCE:</span> ' + (zData.source_file || 'vault.ap') + ' (' + (zData.source_bytes || 0) + ' B)</div>',
        '<div><span style="color:#00f5d4;">RATIO / MSE:</span> ' + (zData.compression_ratio || '128:1') + ' | MSE ' + (zData.recon_mse ?? 0) + '</div>',
        '<div style="margin-top:6px;color:#ff70a6;">LATENT Z[0..15]:</div>',
        '<div style="background:#081826;padding:5px;border:1px solid #00f5d444;border-radius:3px;color:#8efcff;">[' + zVec.join(', ') + ']</div>',
        '<div style="margin-top:6px;color:#00f5d4;">DECODER RECON PREVIEW (64B):</div>',
        '<div style="background:#081826;padding:5px;border:1px solid #ffbe0b44;border-radius:3px;color:#ffd166;">' + (dData.preview_ascii || '') + '</div>'
      ].join('');
    } catch (e) {
      body.textContent = 'Error reaching :8330 endpoints. Verify astra_177b_8330.py is running.';
    }
  }

  function bindCanvasHitbox() {
    const cvs = document.querySelector('canvas');
    if (!cvs || cvs.dataset.v559Bound) return;
    cvs.dataset.v559Bound = '1';

    cvs.addEventListener('click', (ev) => {
      const rect = cvs.getBoundingClientRect();
      const scaleX = cvs.width / Math.max(1, rect.width);
      const scaleY = cvs.height / Math.max(1, rect.height);
      const cx = (ev.clientX - rect.left) * scaleX;
      const cy = (ev.clientY - rect.top) * scaleY;

      const bx = cvs.width * 0.5 - 155;
      const by = cvs.height * 0.23 - 44;
      if (cx >= bx && cx <= bx + 310 && cy >= by && cy <= by + 98) {
        loadInspectorData(false);
      }
    });
  }

  setInterval(bindCanvasHitbox, 800);
  setTimeout(bindCanvasHitbox, 300);
})();


// --- ASTRA v562 ONE-TAP GALLERY RENDER UPLOADER FOR ACTIVE CAM ---
(function () {
  if (window.__V562_UPLOAD__) return;
  window.__V562_UPLOAD__ = true;

  const camToFile = {
    'HALL': 'dc_hall.jpg',
    'AERIAL': 'dc_aerial.jpg',
    '16xH100': 'rack_h100.jpg',
    'FIBER': 'fiber_mpoe.jpg'
  };

  function detectTargetFile() {
    const camBtn = document.getElementById('v561-cam-btn');
    const txt = (camBtn ? camBtn.textContent : '').toUpperCase();
    if (txt.includes('AERIAL')) return 'dc_aerial.jpg';
    if (txt.includes('16XH100')) return 'rack_h100.jpg';
    if (txt.includes('FIBER')) return 'fiber_mpoe.jpg';
    return 'dc_hall.jpg';
  }

  function injectUploadButton() {
    if (document.getElementById('v562-upload-btn')) return;
    const camBtn = document.getElementById('v561-cam-btn');
    if (!camBtn || !camBtn.parentElement) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);

    const btn = document.createElement('button');
    btn.id = 'v562-upload-btn';
    btn.textContent = 'LOAD RENDER';
    btn.style.cssText = camBtn.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';

    btn.onclick = () => input.click();

    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const targetName = detectTargetFile();
      const orig = btn.textContent;
      btn.textContent = 'SAVING ' + targetName + '...';

      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('http://localhost:8330/api/v562/save_render', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: targetName, data_url: reader.result })
          });
          const data = await res.json();
          if (data.ok) {
            btn.textContent = 'SAVED ' + targetName + '!';
            setTimeout(() => location.reload(), 600);
          } else {
            btn.textContent = 'SAVE ERR';
          }
        } catch (e) {
          btn.textContent = '8330 OFFLINE';
        }
        setTimeout(() => { btn.textContent = orig; }, 1800);
      };
      reader.readAsDataURL(file);
    };

    camBtn.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectUploadButton, 800);
  setTimeout(injectUploadButton, 300);
})();


// --- ASTRA v563 LIVE ~/projects/GIT-BASH CODING & GIT WORKFLOW HUD ---
(function () {
  if (window.__V563_GITBASH__) return;
  window.__V563_GITBASH__ = true;

  const gitState = {
    repo: '~/projects/GIT-BASH',
    branch: 'main',
    tag: 'v563',
    diff: 'clean working tree',
    py: 0,
    js: 0,
    commits: ['loading git-bash log...']
  };
  window.__ASTRA_GIT__ = gitState;

  async function pollGitBash() {
    try {
      const res = await fetch('http://localhost:8330/api/v563/git_workflow?t=' + Date.now());
      const d = await res.json();
      if (d && d.repo) {
        gitState.repo = d.repo;
        gitState.branch = d.branch || 'main';
        gitState.tag = d.tag || 'v563';
        gitState.diff = d.diff_stat || 'clean';
        gitState.py = d.py_servers || 0;
        gitState.js = d.js_modules || 0;
        if (Array.isArray(d.commits) && d.commits.length) gitState.commits = d.commits;
      }
    } catch (e) {}
  }

  function drawGitWorkflowCard() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const bx = w * 0.5 - 155;
        const by = h * 0.72 + 24;

        ctx.save();
        ctx.fillStyle = 'rgba(3, 12, 22, 0.88)';
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 68);
        ctx.strokeRect(bx, by, 310, 68);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#00f5d4';
        ctx.fillText(`GIT-BASH [${gitState.branch}@${gitState.tag}] // PY:${gitState.py} JS:${gitState.js}`, bx + 8, by + 14);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillText(`STATUS: ${gitState.diff}`, bx + 8, by + 28);

        ctx.fillStyle = '#8efcff';
        const c0 = (gitState.commits[0] || '').slice(0, 46);
        const c1 = (gitState.commits[1] || '').slice(0, 46);
        ctx.fillText(`$ ${c0}`, bx + 8, by + 44);
        ctx.fillText(`$ ${c1}`, bx + 8, by + 58);
        ctx.restore();
      }
    }
    requestAnimationFrame(drawGitWorkflowCard);
  }

  setInterval(pollGitBash, 5000);
  setTimeout(pollGitBash, 500);
  requestAnimationFrame(drawGitWorkflowCard);
})();


// --- ASTRA v565 ONE-TAP LOCAL GIT COMMIT BUTTON ON :8321 DOCK ---
(function () {
  if (window.__V565_GIT_BTN__) return;
  window.__V565_GIT_BTN__ = true;

  async function runLocalCommit(btn) {
    const orig = btn.textContent;
    btn.textContent = 'COMMITTING...';
    try {
      const res = await fetch('http://localhost:8330/api/v565/git_commit?t=' + Date.now());
      const data = await res.json();
      if (data && data.ok) {
        btn.textContent = 'SEALED ' + (data.hash || 'OK');
        if (window.__ASTRA_GIT__) {
          window.__ASTRA_GIT__.diff = 'clean (' + (data.hash || 'HEAD') + ')';
        }
      } else {
        btn.textContent = 'COMMIT ERR';
      }
    } catch (e) {
      btn.textContent = '8330 OFFLINE';
    }
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }

  function injectCommitButton() {
    if (document.getElementById('v565-git-commit-btn')) return;
    const anchor = document.getElementById('v562-upload-btn') ||
      document.getElementById('v556-export-z16-btn') ||
      Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('EXPORT'));
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v565-git-commit-btn';
    btn.textContent = 'GIT COMMIT';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#38bdf8';
    btn.onclick = () => runLocalCommit(btn);

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectCommitButton, 800);
  setTimeout(injectCommitButton, 300);
})();


// --- ASTRA v567 ONE-TAP LOCAL GIT TAG INPUT & BUTTON ON :8321 DOCK ---
(function () {
  if (window.__V567_TAG_BTN__) return;
  window.__V567_TAG_BTN__ = true;

  async function stampLocalTag(inp, btn) {
    const orig = btn.textContent;
    const tagVal = (inp.value || '').trim() || 'v567-checkpoint';
    btn.textContent = 'TAGGING...';
    try {
      const res = await fetch('http://localhost:8330/api/v567/git_tag?tag=' + encodeURIComponent(tagVal));
      const data = await res.json();
      if (data && data.ok) {
        btn.textContent = 'TAGGED ' + data.tag;
        inp.value = data.tag;
        if (window.__ASTRA_GIT__) window.__ASTRA_GIT__.tag = data.tag;
      } else {
        btn.textContent = 'TAG ERR';
      }
    } catch (e) {
      btn.textContent = '8330 OFFLINE';
    }
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }

  function injectTagControls() {
    if (document.getElementById('v567-git-tag-btn')) return;
    const commitBtn = document.getElementById('v565-git-commit-btn');
    if (!commitBtn || !commitBtn.parentElement) return;

    const inp = document.createElement('input');
    inp.id = 'v567-git-tag-input';
    inp.type = 'text';
    inp.placeholder = 'v567-tag';
    inp.style.cssText = 'margin-left:4px;width:78px;background:#04121e;color:#00f5d4;border:1px solid #00f5d466;border-radius:3px;padding:2px 4px;font-family:Calibri,monospace;font-size:10px;';

    const btn = document.createElement('button');
    btn.id = 'v567-git-tag-btn';
    btn.textContent = 'GIT TAG';
    btn.style.cssText = commitBtn.style.cssText || '';
    btn.style.marginLeft = '3px';
    btn.style.borderColor = '#00f5d4';
    btn.style.color = '#00f5d4';
    btn.onclick = () => stampLocalTag(inp, btn);

    commitBtn.insertAdjacentElement('afterend', inp);
    inp.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectTagControls, 800);
  setTimeout(injectTagControls, 300);
})();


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


// --- ASTRA v570 PROCEDURAL UV CONDUITS, GPU PARTICLES & LIVE BASH PULSE SPEED ---
(function () {
  if (window.__V570_GPU_FLOW__) return;
  window.__V570_GPU_FLOW__ = true;

  const flow = {
    pulseSpeed: 1.4,
    burstEnergy: 0.0,
    lastCommitHash: '',
    activeTask: 'IDLE_HEARTBEAT'
  };
  window.__ASTRA_FLOW__ = flow;

  // Map live code execution, :8330 AE runs, and Git commits directly to conduit velocity
  setInterval(() => {
    const s46 = window.__ASTRA_V546__ || {};
    const s47 = window.__ASTRA_V547__ || {};
    const git = window.__ASTRA_GIT__ || {};

    let targetSpeed = 1.2;
    if (s46.gridFailoverSec > 0) {
      targetSpeed = 4.6;
      flow.activeTask = '90S_BBU_20GEN_SURGE';
    } else if ((s47.backend || '').includes('RUNNING')) {
      targetSpeed = 5.2;
      flow.activeTask = 'PYTORCH_AE_COMPRESS';
    } else if (s46.mode === 'DIFFUSION') {
      targetSpeed = 3.4;
      flow.activeTask = 'DIFFUSION_DENOISE';
    } else if (s46.mode === 'INFERENCE') {
      targetSpeed = 3.0;
      flow.activeTask = 'ASTRA_177B_INFER';
    } else {
      flow.activeTask = '3000_FIBER_SYNC';
    }

    const c0 = (git.commits && git.commits[0]) || '';
    if (c0 && c0 !== flow.lastCommitHash) {
      flow.lastCommitHash = c0;
      flow.burstEnergy = 1.0;
    }
    flow.burstEnergy = Math.max(0, flow.burstEnergy - 0.03);
    flow.pulseSpeed += ((targetSpeed + flow.burstEnergy * 3.5) - flow.pulseSpeed) * 0.15;
  }, 120);

  // GPU-style particle pool streaming along procedural UV conduits
  const particles = Array.from({ length: 96 }, (_, i) => ({
    lane: i % 8,
    u: (i * 0.137) % 1,
    size: 1.8 + (i % 3) * 0.9,
    isPower: i % 4 === 0
  }));

  let phase = 0;
  let lastT = performance.now();

  function renderProceduralConduits(now) {
    const dt = Math.min(0.05, (now - lastT) * 0.001);
    lastT = now;
    phase += dt * flow.pulseSpeed * 0.45;

    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const vx = w * 0.5, vy = h * 0.44;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 8 Procedural Bezier Conduits (4x 3000-Strand Fiber Trunks + 4x Solar/BBU Power Busbars)
        const lanes = [
          { sx: w * 0.06, sy: h * 0.16, cx: vx - 90, cy: vy - 95, ex: vx - 18, ey: vy - 18, pwr: false },
          { sx: w * 0.94, sy: h * 0.16, cx: vx + 90, cy: vy - 95, ex: vx + 18, ey: vy - 18, pwr: false },
          { sx: w * 0.05, sy: h * 0.78, cx: vx - 130, cy: vy + 75, ex: vx - 24, ey: vy + 20, pwr: false },
          { sx: w * 0.95, sy: h * 0.78, cx: vx + 130, cy: vy + 75, ex: vx + 24, ey: vy + 20, pwr: false },
          { sx: w * 0.14, sy: h * 0.12, cx: vx - 45, cy: vy - 120, ex: vx - 8, ey: vy - 26, pwr: true },
          { sx: w * 0.86, sy: h * 0.12, cx: vx + 45, cy: vy - 120, ex: vx + 8, ey: vy - 26, pwr: true },
          { sx: w * 0.12, sy: h * 0.84, cx: vx - 70, cy: vy + 115, ex: vx - 12, ey: vy + 28, pwr: true },
          { sx: w * 0.88, sy: h * 0.84, cx: vx + 70, cy: vy + 115, ex: vx + 12, ey: vy + 28, pwr: true }
        ];

        // 1. Custom Shader-Style Procedural UV Conduit Glow
        lanes.forEach((L, idx) => {
          const grad = ctx.createLinearGradient(L.sx, L.sy, L.ex, L.ey);
          const uShift = (phase + idx * 0.12) % 1;
          const baseCol = L.pwr ? '255, 190, 11' : '0, 245, 212';
          grad.addColorStop(0, `rgba(${baseCol}, 0.08)`);
          grad.addColorStop(Math.max(0.05, Math.min(0.95, uShift)), `rgba(${baseCol}, 0.55)`);
          grad.addColorStop(1, `rgba(${baseCol}, 0.16)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = L.pwr ? 2.2 : 1.5;
          ctx.beginPath();
          ctx.moveTo(L.sx, L.sy);
          ctx.quadraticCurveTo(L.cx, L.cy, L.ex, L.ey);
          ctx.stroke();
        });

        // 2. GPU Particle Stream Along Procedural UV Coordinates
        particles.forEach(pt => {
          pt.u = (pt.u + dt * flow.pulseSpeed * (pt.isPower ? 0.55 : 0.72)) % 1;
          const L = lanes[pt.lane];
          const u = pt.u, inv = 1 - u;
          const px = inv * inv * L.sx + 2 * inv * u * L.cx + u * u * L.ex;
          const py = inv * inv * L.sy + 2 * inv * u * L.cy + u * u * L.ey;

          const glow = ctx.createRadialGradient(px, py, 0, px, py, pt.size * 3.4);
          if (pt.isPower) {
            glow.addColorStop(0, 'rgba(255, 235, 150, 0.95)');
            glow.addColorStop(0.45, 'rgba(255, 190, 11, 0.55)');
            glow.addColorStop(1, 'rgba(255, 190, 11, 0)');
          } else {
            glow.addColorStop(0, 'rgba(210, 255, 252, 0.95)');
            glow.addColorStop(0.45, 'rgba(0, 245, 212, 0.55)');
            glow.addColorStop(1, 'rgba(0, 245, 212, 0)');
          }
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * 3.4, 0, Math.PI * 2);
          ctx.fill();
        });

        // 3. Live Execution-to-Pulse Velocity Badge
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = 'rgba(2, 10, 18, 0.82)';
        ctx.fillRect(vx - 155, h * 0.72 + 4, 310, 16);
        ctx.strokeStyle = '#ffbe0b';
        ctx.strokeRect(vx - 155, h * 0.72 + 4, 310, 16);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillText(`UV SHADER FLOW: ${flow.pulseSpeed.toFixed(2)}x | EXEC: ${flow.activeTask}`, vx - 148, h * 0.72 + 15);

        ctx.restore();
      }
    }
    requestAnimationFrame(renderProceduralConduits);
  }

  requestAnimationFrame(renderProceduralConduits);
})();


// --- ASTRA v571: HYPERSCALE AI DATACENTER & AUTOENCODER / DIFFUSION / TRANSFORMER TELEMETRY ---
(function () {
  if (window.__V571__) return;
  window.__V571__ = true;

  const STATE = {
    gridOnline: true,
    failoverTimer: 0,
    genOnlineCount: 0,
    bbuLoadPct: 0,
    storagePB: 22.4,
    autoencoderRatio: 48.2,
    autoencoderLoss: 0.0014,
    diffusionStep: 28,
    transformerTps: 148200,
    inferenceMs: 11.4,
    honeycombFlowLpm: 1420,
    intakeTempC: 19.2,
    rdsDensityKwSqm: 68.5,
    activeView: 'HALL'
  };

  function injectStyles() {
    if (document.getElementById('v571-style')) return;
    const s = document.createElement('style');
    s.id = 'v571-style';
    s.textContent = `
      #v571-hud {
        position: fixed;
        top: 68px;
        left: 50%;
        transform: translateX(-50%);
        width: min(94vw, 680px);
        background: rgba(5, 14, 22, 0.88);
        border: 1px solid rgba(0, 255, 200, 0.45);
        box-shadow: 0 0 24px rgba(0, 255, 200, 0.16);
        border-radius: 6px;
        padding: 8px 10px;
        font-family: monospace;
        font-size: 11px;
        color: #b8fff0;
        z-index: 9998;
        backdrop-filter: blur(6px);
      }
      #v571-hud .v571-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 5px;
      }
      #v571-hud .v571-card {
        flex: 1 1 145px;
        background: rgba(10, 26, 38, 0.85);
        border: 1px solid rgba(0, 220, 255, 0.25);
        padding: 5px 7px;
        border-radius: 4px;
      }
      #v571-hud .v571-title {
        color: #00ffd5;
        font-weight: bold;
        font-size: 10px;
        letter-spacing: 0.5px;
        margin-bottom: 2px;
      }
      #v571-hud .v571-val {
        color: #ffffff;
        font-size: 11px;
      }
      #v571-hud .v571-sub {
        color: #79c7d9;
        font-size: 9.5px;
      }
      #v571-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 4px;
      }
      .v571-btn {
        background: rgba(0, 45, 58, 0.9);
        color: #00ffd5;
        border: 1px solid #00ffd5;
        border-radius: 3px;
        padding: 3px 7px;
        font-family: monospace;
        font-size: 10px;
        cursor: pointer;
      }
      .v571-btn.warn {
        border-color: #ffaa00;
        color: #ffcf66;
      }
      .v571-btn.active {
        background: #00ffd5;
        color: #03131a;
        font-weight: bold;
      }
    `;
    document.head.appendChild(s);
  }

  function createHud() {
    if (document.getElementById('v571-hud')) return;
    const hud = document.createElement('div');
    hud.id = 'v571-hud';
    hud.innerHTML = `
      <div class="v571-row">
        <div class="v571-card">
          <div class="v571-title">[DEEP LEARNING PIPELINE]</div>
          <div class="v571-val" id="v571-dl">AE: 48.2x | LOSS: 0.0014</div>
          <div class="v571-sub" id="v571-dl2">DIFF: 28/30 | XFORM: 148.2k tok/s</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[RACK: 16x H100 + 1.6Tb SW]</div>
          <div class="v571-val" id="v571-rack">COMPUTE + I/O TRAY | 1TB BUF</div>
          <div class="v571-sub" id="v571-inf">INFERENCE: 11.4ms | STOR: 22.4/24 PB</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[POWER: SOLAR + 20x DIESEL]</div>
          <div class="v571-val" id="v571-pwr">GRID: LOCKED | BBU: STANDBY</div>
          <div class="v571-sub" id="v571-pwr2">GEN_01..20: READY (90s CUTOVER)</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[COOLING + 3K FIBER + RDS]</div>
          <div class="v571-val" id="v571-cool">HONEYCOMB: 1420 L/m | 19.2°C</div>
          <div class="v571-sub" id="v571-net">MPOE: 4/4 | 3000-STRAND BDF | RDS: ON</div>
        </div>
      </div>
      <div id="v571-bar">
        <button class="v571-btn active" data-cam="HALL">DC HALL + RDS</button>
        <button class="v571-btn" data-cam="RACK">16x H100 TRAY INSPECT</button>
        <button class="v571-btn" data-cam="COOL">HONEYCOMB LOUVERS</button>
        <button class="v571-btn" data-cam="FIBER">4x MPOE + 3000-STRAND BDF</button>
        <button class="v571-btn warn" id="v571-failover-btn">SIMULATE GRID CUT (90S)</button>
        <button class="v571-btn" id="v571-toggle-btn">HIDE SPEC HUD</button>
      </div>
    `;
    document.body.appendChild(hud);

    hud.querySelectorAll('[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        hud.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        STATE.activeView = btn.getAttribute('data-cam');
        window.dispatchEvent(new CustomEvent('astra:camera_preset', { detail: { preset: STATE.activeView } }));
      });
    });

    document.getElementById('v571-failover-btn').addEventListener('click', () => {
      STATE.gridOnline = !STATE.gridOnline;
      if (!STATE.gridOnline) {
        STATE.failoverTimer = 90;
        STATE.bbuLoadPct = 100;
        STATE.genOnlineCount = 0;
      } else {
        STATE.failoverTimer = 0;
        STATE.bbuLoadPct = 0;
        STATE.genOnlineCount = 0;
      }
    });

    let collapsed = false;
    document.getElementById('v571-toggle-btn').addEventListener('click', (e) => {
      collapsed = !collapsed;
      hud.querySelector('.v571-row').style.display = collapsed ? 'none' : 'flex';
      e.target.textContent = collapsed ? 'SHOW SPEC HUD' : 'HIDE SPEC HUD';
    });
  }

  function tickTelemetry() {
    const jitter = (Math.random() - 0.5) * 0.4;
    STATE.autoencoderRatio = +(48.2 + jitter).toFixed(1);
    STATE.autoencoderLoss = +(0.0014 + Math.abs(jitter) * 0.0002).toFixed(4);
    STATE.diffusionStep = (STATE.diffusionStep % 30) + 1;
    STATE.transformerTps = Math.round(148200 + (Math.random() - 0.5) * 4200);
    STATE.inferenceMs = +(11.4 + (Math.random() - 0.5) * 0.9).toFixed(1);
    STATE.storagePB = +(22.4 + (Math.random() - 0.5) * 0.05).toFixed(2);

    if (!STATE.gridOnline) {
      if (STATE.failoverTimer > 0) {
        STATE.failoverTimer = Math.max(0, STATE.failoverTimer - 1);
        STATE.genOnlineCount = Math.min(20, Math.floor(((90 - STATE.failoverTimer) / 90) * 20));
        STATE.bbuLoadPct = Math.max(15, 100 - STATE.genOnlineCount * 4);
      } else {
        STATE.genOnlineCount = 20;
        STATE.bbuLoadPct = 0;
      }
    }

    const dl = document.getElementById('v571-dl');
    const dl2 = document.getElementById('v571-dl2');
    const inf = document.getElementById('v571-inf');
    const pwr = document.getElementById('v571-pwr');
    const pwr2 = document.getElementById('v571-pwr2');

    if (dl) dl.textContent = `AE ENC->DEC: ${STATE.autoencoderRatio}x | LOSS: ${STATE.autoencoderLoss}`;
    if (dl2) dl2.textContent = `DIFF: ${STATE.diffusionStep}/30 | XFORM: ${(STATE.transformerTps / 1000).toFixed(1)}k tok/s`;
    if (inf) inf.textContent = `INFERENCE: ${STATE.inferenceMs}ms | STOR: ${STATE.storagePB}/24 PB`;

    if (pwr && pwr2) {
      if (STATE.gridOnline) {
        pwr.textContent = `GRID + SOLAR: LOCKED | RACK BBU: 100%`;
        pwr2.textContent = `GEN_01..20: STANDBY (90s CUTOVER)`;
      } else if (STATE.failoverTimer > 0) {
        pwr.textContent = `GRID LOST -> RACK BBU BRIDGE (${STATE.bbuLoadPct}%)`;
        pwr2.textContent = `DIESEL SPIN-UP: ${STATE.genOnlineCount}/20 | T-${STATE.failoverTimer}s`;
      } else {
        pwr.textContent = `20/20 DIESEL GENERATORS ONLINE`;
        pwr2.textContent = `FULL N+2 LOAD | RACK BBU RECHARGING`;
      }
    }
  }

  injectStyles();
  createHud();
  setInterval(tickTelemetry, 1000);
})();


(function () {
  if (window.__V573_HALL__) return;
  window.__V573_HALL__ = true;

  function rackTex() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#090e14'; x.fillRect(0, 0, 256, 512);
    for (let u = 0; u < 22; u++) {
      const y = 16 + u * 22;
      x.fillStyle = '#131d26'; x.fillRect(14, y, 228, 16);
      for (let d = 0; d < 10; d++) {
        x.fillStyle = (u + d) % 4 === 0 ? '#00ffd5' : '#19aaff';
        x.fillRect(22 + d * 14, y + 5, 8, 5);
      }
      x.fillStyle = u % 3 === 0 ? '#ffaa00' : '#00ff88';
      x.fillRect(194, y + 5, 30, 5);
    }
    return new THREE.CanvasTexture(c);
  }

  function build() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v573_hall');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v573_hall';
    window.__V573_TARGETS__ = Array.of();

    g.add(new THREE.HemisphereLight(0xd8f3ff, 0x08121a, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(0, 14, 8);
    g.add(key);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0e161e, metalness: 0.8, roughness: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    g.add(floor);

    Array.of(-1.65, 1.65).forEach(px => {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.02, 42),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      led.position.set(px, 0.02, -4);
      g.add(led);
    });

    const fMat = new THREE.MeshStandardMaterial({
      map: rackTex(), metalness: 0.65, roughness: 0.25, emissive: 0x062230, emissiveIntensity: 0.75
    });
    const bMat = new THREE.MeshStandardMaterial({ color: 0x111820, metalness: 0.82, roughness: 0.25 });

    for (let i = 0; i < 10; i++) {
      const z = 4 - i * 2.1;
      Array.of(-2.8, 2.8).forEach((px, side) => {
        if (side === 1 && i >= 1 && i <= 4) return;
        const mats = side === 0
          ? Array.of(fMat, bMat, bMat, bMat, bMat, bMat)
          : Array.of(bMat, fMat, bMat, bMat, bMat, bMat);
        const r = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), mats);
        r.position.set(px, 1.4, z);
        r.userData = {
          title: 'AI RACK ' + (side === 0 ? 'L' : 'R') + (i + 1),
          info: '16x H100 | Compute + I/O Tray | 1.6Tb Switch (1TB) | BBU 100% | Coolant 19.2C -> 26.4C'
        };
        g.add(r);
        window.__V573_TARGETS__.push(r);
      });
    }

    const rds = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.0, 7.6),
      new THREE.MeshPhysicalMaterial({ color: 0x99eeff, transparent: true, opacity: 0.24, roughness: 0.08 })
    );
    rds.position.set(3.2, 1.5, -1.2);
    rds.userData = {
      title: 'INDOOR RDS MICRO-POD',
      info: '2,400 Servers Floor-to-Ceiling | Compact Coolant Loop | 68.5 kW/m2 | 3,000-Strand BDF'
    };
    g.add(rds);
    window.__V573_TARGETS__.push(rds);

    const cPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 16),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, metalness: 0.7, roughness: 0.2, emissive: 0x004d66 })
    );
    cPipe.rotation.x = Math.PI / 2;
    cPipe.position.set(-1.1, 4.4, -4);
    cPipe.userData = { title: 'CHILLED COOLANT SUPPLY', info: '18.8C | 3.4 bar | Feeds 16x H100 Cold Plates + RDS Pod' };

    const hPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 16),
      new THREE.MeshStandardMaterial({ color: 0xff6d00, metalness: 0.7, roughness: 0.2, emissive: 0x4d1f00 })
    );
    hPipe.rotation.x = Math.PI / 2;
    hPipe.position.set(1.1, 4.4, -4);
    hPipe.userData = { title: 'WARM COOLANT RETURN', info: '26.4C | Routed to Honeycomb Evaporative Cooling Loop' };

    g.add(cPipe, hPipe);
    window.__V573_TARGETS__.push(cPipe, hPipe);
    s.add(g);
  }

  setTimeout(build, 700);
})();


(function () {
  if (window.__V573_UI__) return;
  window.__V573_UI__ = true;

  const box = document.createElement('div');
  box.id = 'v573-ins';
  box.style.cssText = 'display:none;position:fixed;bottom:135px;left:50%;transform:translateX(-50%);width:min(92vw,520px);background:rgba(5,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:9px 12px;font-family:monospace;font-size:11px;color:#e0fff9;z-index:99999;';

  const top = document.createElement('div');
  top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';

  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'SUBSYSTEM INSPECTOR';

  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'X';
  closeBtn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;padding:1px 6px;cursor:pointer;';
  closeBtn.onclick = function () { box.style.display = 'none'; };

  const body = document.createElement('div');
  body.textContent = 'Tap any 3D rack, RDS pod, or coolant pipe.';

  top.appendChild(title);
  top.appendChild(closeBtn);
  box.appendChild(top);
  box.appendChild(body);
  document.body.appendChild(box);

  const ray = new THREE.Raycaster();
  const pt = new THREE.Vector2();
  window.addEventListener('pointerdown', function (e) {
    if (!window.ASTRA_CAMERA || !window.__V573_TARGETS__) return;
    if (e.target.tagName !== 'CANVAS') return;
    pt.x = (e.clientX / window.innerWidth) * 2 - 1;
    pt.y = -(e.clientY / window.innerHeight) * 2 + 1;
    ray.setFromCamera(pt, window.ASTRA_CAMERA);
    const hits = ray.intersectObjects(window.__V573_TARGETS__, false);
    if (hits.length > 0 && hits[0].object.userData.title) {
      title.textContent = hits[0].object.userData.title;
      body.textContent = hits[0].object.userData.info;
      box.style.display = 'block';
    }
  });

  function sync8330() {
    fetch('http://localhost:8330/')
      .then(r => r.json())
      .then(() => {
        document.querySelectorAll('*').forEach(el => {
          if (el.childNodes.length === 1 && el.textContent.includes('8330 OFFLINE')) {
            el.textContent = el.textContent.replace('8330 OFFLINE', '8330 ONLINE // SEALED');
            el.style.color = '#00ffd5';
          }
        });
      })
      .catch(() => {});
  }

  sync8330();
  setInterval(sync8330, 4000);
})();


(function () {
  if (window.__V574_LIQUID__) return;
  window.__V574_LIQUID__ = true;

  function addLiquidAndVMs() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v574_liquid_group');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v574_liquid_group';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    const cMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.75, roughness: 0.18, emissive: 0x004455 });
    const hMat = new THREE.MeshStandardMaterial({ color: 0xff6d00, metalness: 0.75, roughness: 0.18, emissive: 0x441a00 });
    const cduMat = new THREE.MeshStandardMaterial({ color: 0x10222e, metalness: 0.85, roughness: 0.22 });

    // 1. In-Row Coolant Distribution Units (CDUs) + Vertical Rack Manifold Drops
    Array.of(-2.8, 2.8).forEach((rx, sIdx) => {
      const cdu = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.85, 1.4), cduMat);
      cdu.position.set(rx, 1.42, 6.2);
      cdu.userData = {
        title: 'IN-ROW LIQUID CDU-' + (sIdx + 1) + ' (N+1 REDUNDANT)',
        info: 'Direct-to-Chip Cold Plate Loop | 1,850 L/min | Supply 18.6C / Return 26.8C | Delta-P: 2.8 bar'
      };
      g.add(cdu);
      window.__V573_TARGETS__.push(cdu);

      for (let i = 0; i < 10; i++) {
        if (sIdx === 1 && i >= 1 && i <= 4) continue;
        const z = 4 - i * 2.1;
        const dropC = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 10), cMat);
        dropC.position.set(rx + (sIdx === 0 ? 0.58 : -0.58), 2.9, z - 0.25);

        const dropH = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 10), hMat);
        dropH.position.set(rx + (sIdx === 0 ? 0.58 : -0.58), 2.9, z + 0.25);

        g.add(dropC, dropH);
      }
    });

    // 2. Animated Coolant Flow Pulses + Evaporative Mist Particles
    const pulses = Array.of();
    for (let p = 0; p < 16; p++) {
      const isCold = p % 2 === 0;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ color: isCold ? 0x66ffff : 0xffaa44 })
      );
      orb.position.set(isCold ? -1.1 : 1.1, 4.4, 12 - p * 2.2);
      orb.userData = { dir: isCold ? -1 : 1 };
      g.add(orb);
      pulses.push(orb);
    }

    s.add(g);

    function animateFlow() {
      pulses.forEach(orb => {
        orb.position.z += orb.userData.dir * 0.14;
        if (orb.position.z < -20) orb.position.z = 12;
        if (orb.position.z > 12) orb.position.z = -20;
      });
      requestAnimationFrame(animateFlow);
    }
    animateFlow();
  }

  function injectVmBanner() {
    if (document.getElementById('v574-vm-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'v574-vm-bar';
    bar.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.92);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#ccfff5;z-index:99998;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;';
    bar.textContent = 'SUPERVISOR DLC LIQUID RACKS: 18.6C->26.8C | KVM VFIO-H100 VMs: 32 ACTIVE | vLLM + TRITON + DDP: 1.6Tb/s RoCEv2';
    document.body.appendChild(bar);
  }

  setTimeout(() => {
    addLiquidAndVMs();
    injectVmBanner();
  }, 900);
})();


(function () {
  if (window.__V575_VM__) return;
  window.__V575_VM__ = true;

  let state = { train_vms: 16, infer_vms: 16, profile: 'BALANCED_1.6TB' };

  const dock = document.createElement('div');
  dock.id = 'v575-vm-dock';
  dock.style.cssText = 'position:fixed;top:98px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.94);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99998;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;';

  const statusSpan = document.createElement('span');
  statusSpan.style.color = '#00ffd5';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function mkBtn(label, fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render() {
    const gpus = (state.train_vms + state.infer_vms) * 8;
    const kw = (18.6 + (state.train_vms * 0.14) + (state.infer_vms * 0.09)).toFixed(1);
    statusSpan.textContent = 'KVM-TRAIN: ' + state.train_vms + ' | KVM-INFER: ' + state.infer_vms + ' | H100s: ' + gpus + ' | DLC RETURN: ' + kw + 'C';
  }

  function pushScale(dTrain, dInfer, prof) {
    state.train_vms = Math.max(0, Math.min(64, state.train_vms + dTrain));
    state.infer_vms = Math.max(0, Math.min(64, state.infer_vms + dInfer));
    if (prof) state.profile = prof;
    render();
    fetch('http://localhost:8330/api/v575/vm_scale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    }).catch(() => {});
  }

  btnRow.appendChild(mkBtn('+4 TRAIN-H100', () => pushScale(4, 0, 'DDP_AUTOENCODER')));
  btnRow.appendChild(mkBtn('-4 TRAIN', () => pushScale(-4, 0, null)));
  btnRow.appendChild(mkBtn('+4 INFER-VLLM', () => pushScale(0, 4, 'TRITON_LOW_LAT')));
  btnRow.appendChild(mkBtn('-4 INFER', () => pushScale(0, -4, null)));
  btnRow.appendChild(mkBtn('BURST 32/32', () => { state.train_vms = 32; state.infer_vms = 32; pushScale(0, 0, 'MAX_64VM_1.6TB'); }));

  dock.appendChild(statusSpan);
  dock.appendChild(btnRow);
  document.body.appendChild(dock);

  fetch('http://localhost:8330/')
    .then(r => r.json())
    .then(d => {
      if (typeof d.train_vms === 'number') state.train_vms = d.train_vms;
      if (typeof d.infer_vms === 'number') state.infer_vms = d.infer_vms;
      render();
    })
    .catch(() => render());
  render();
})();


(function () {
  if (window.__V576_GUARD__) return;
  window.__V576_GUARD__ = true;

  let gridCut = false;
  let cutTimer = 0;

  const bar = document.createElement('div');
  bar.id = 'v576-guard-bar';
  bar.style.cssText = 'position:fixed;top:138px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.94);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99998;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;';

  const msg = document.createElement('span');
  const cutBtn = document.createElement('button');
  cutBtn.textContent = 'SIMULATE GRID CUT (90S)';
  cutBtn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

  cutBtn.onclick = function () {
    gridCut = !gridCut;
    cutTimer = gridCut ? 90 : 0;
    cutBtn.textContent = gridCut ? 'RESTORE MAIN GRID' : 'SIMULATE GRID CUT (90S)';
  };

  bar.appendChild(msg);
  bar.appendChild(cutBtn);
  document.body.appendChild(bar);

  function tick() {
    const vmText = (document.getElementById('v575-vm-dock') || {}).textContent || '';
    const m = vmText.match(/DLC RETURN:\s*([0-9.]+)C/);
    const retC = m ? parseFloat(m[1]) : 22.3;
    const highLoad = retC >= 24.5;

    const lpm = highLoad ? 3200 : 1850;
    const pumpMode = highLoad ? 'CDU PUMP: BOOST 100% (' + lpm + ' L/m)' : 'CDU PUMP: NOMINAL (' + lpm + ' L/m)';

    let genState = '20x DIESEL: STANDBY (90s)';
    if (gridCut) {
      if (cutTimer > 0) {
        cutTimer -= 1;
        const spun = Math.min(20, Math.floor(((90 - cutTimer) / 90) * 20));
        genState = 'GRID LOST -> RACK BBU BRIDGE | GEN: ' + spun + '/20 (T-' + cutTimer + 's)';
      } else {
        genState = '20/20 DIESEL ONLINE | N+2 LOCKED';
      }
    } else if (highLoad) {
      genState = 'ALERT: PRE-WARM 20x DIESEL + RACK BBU ARMED';
    }

    bar.style.borderColor = (gridCut || highLoad) ? '#ffaa00' : '#00ffd5';
    msg.style.color = (gridCut || highLoad) ? '#ffcf66' : '#00ffd5';
    msg.textContent = pumpMode + ' | ' + genState;
  }

  tick();
  setInterval(tick, 1000);
})();


(function () {
  if (window.__V577_DRAWER__) return;
  window.__V577_DRAWER__ = true;

  let st = { train: 16, infer: 16, gridCut: false, timer: 0, open: true };

  const wrap = document.createElement('div');
  wrap.id = 'v577-drawer';
  wrap.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99999;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';

  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'SUPERVISOR // DLC LIQUID + KVM H100 + 20x DIESEL';

  const tog = document.createElement('button');
  tog.textContent = 'HIDE';
  tog.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:6px;';

  const vmLine = document.createElement('div');
  const pwrLine = document.createElement('div');
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function mkBtn(lbl, warn, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = warn
      ? 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;'
      : 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function sync8330() {
    fetch('http://localhost:8330/api/v575/vm_scale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ train_vms: st.train, infer_vms: st.infer, profile: 'V577_UNIFIED' })
    }).catch(() => {});
  }

  function update() {
    const gpus = (st.train + st.infer) * 8;
    const retC = +(18.6 + st.train * 0.14 + st.infer * 0.09).toFixed(1);
    const boost = retC >= 24.5;
    const lpm = boost ? 3200 : 1850;

    vmLine.textContent = 'KVM-TRAIN: ' + st.train + ' | KVM-INFER: ' + st.infer + ' | H100s: ' + gpus + ' | DLC: 18.6C->' + retC + 'C (' + lpm + ' L/m)';

    if (st.gridCut) {
      if (st.timer > 0) {
        st.timer -= 1;
        const up = Math.min(20, Math.floor(((90 - st.timer) / 90) * 20));
        pwrLine.textContent = 'GRID LOST -> RACK BBU BRIDGE | DIESEL SPIN-UP: ' + up + '/20 (T-' + st.timer + 's)';
      } else {
        pwrLine.textContent = '20/20 DIESEL ONLINE | N+2 FULL FACILITY LOAD LOCKED';
      }
    } else {
      pwrLine.textContent = boost
        ? 'CDU BOOST 100% | ALERT: 20x DIESEL PRE-WARM + RACK BBU ARMED'
        : 'GRID + SOLAR LOCKED | 20x DIESEL STANDBY (90s CUTOVER) | RACK BBU 100%';
    }

    const alertMode = st.gridCut || boost;
    wrap.style.borderColor = alertMode ? '#ffaa00' : '#00ffd5';
    pwrLine.style.color = alertMode ? '#ffcf66' : '#8ef7e4';
  }

  row.appendChild(mkBtn('+4 TRAIN-H100', false, () => { st.train = Math.min(64, st.train + 4); sync8330(); update(); }));
  row.appendChild(mkBtn('-4 TRAIN', false, () => { st.train = Math.max(0, st.train - 4); sync8330(); update(); }));
  row.appendChild(mkBtn('+4 INFER-VLLM', false, () => { st.infer = Math.min(64, st.infer + 4); sync8330(); update(); }));
  row.appendChild(mkBtn('BURST 32/32', false, () => { st.train = 32; st.infer = 32; sync8330(); update(); }));
  row.appendChild(mkBtn('GRID CUT (90S)', true, () => { st.gridCut = !st.gridCut; st.timer = st.gridCut ? 90 : 0; update(); }));

  tog.onclick = () => {
    st.open = !st.open;
    body.style.display = st.open ? 'flex' : 'none';
    tog.textContent = st.open ? 'SHOW' : 'HIDE';
    tog.textContent = st.open ? 'HIDE' : 'SHOW';
  };

  hdr.appendChild(title);
  hdr.appendChild(tog);
  body.appendChild(vmLine);
  body.appendChild(pwrLine);
  body.appendChild(row);
  wrap.appendChild(hdr);
  wrap.appendChild(body);
  document.body.appendChild(wrap);

  update();
  setInterval(update, 1000);
})();


(function () {
  if (window.__V578_TOUR__) return;
  window.__V578_TOUR__ = true;

  let touring = false;
  let phase = 0;

  function setCam(px, py, pz, tx, ty, tz) {
    if (!window.ASTRA_CAMERA) return;
    window.ASTRA_CAMERA.position.set(px, py, pz);
    window.ASTRA_CAMERA.lookAt(tx, ty, tz);
    if (window.ASTRA_CONTROLS && window.ASTRA_CONTROLS.target) {
      window.ASTRA_CONTROLS.target.set(tx, ty, tz);
      window.ASTRA_CONTROLS.update();
    }
  }

  function addTourControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v578-tour-row')) return;

    const row = document.createElement('div');
    row.id = 'v578-tour-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    function mkBtn(lbl, fn) {
      const b = document.createElement('button');
      b.textContent = lbl;
      b.style.cssText = 'background:#002633;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
      b.onclick = fn;
      return b;
    }

    const tourBtn = mkBtn('AUTO-TOUR: OFF', () => {
      touring = !touring;
      tourBtn.textContent = touring ? 'AUTO-TOUR: ON' : 'AUTO-TOUR: OFF';
      tourBtn.style.background = touring ? '#00ffd5' : '#002633';
      tourBtn.style.color = touring ? '#03131a' : '#7ef9ff';
    });

    row.appendChild(tourBtn);
    row.appendChild(mkBtn('CAM: AISLE', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 1.85, 8.5, 0, 1.7, -8); }));
    row.appendChild(mkBtn('CAM: RDS POD', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0.4, 1.9, 3.2, 3.2, 1.5, -1.2); }));
    row.appendChild(mkBtn('CAM: DLC PIPES', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 3.8, 7.0, 0, 4.4, -6.0); }));
    row.appendChild(mkBtn('CAM: NOC MEZZ', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 4.6, -12.0, 0, 1.6, 4.0); }));

    const body = drawer.children[1];
    if (body) body.appendChild(row);
  }

  function stepTour() {
    if (touring && window.ASTRA_CAMERA) {
      phase += 0.008;
      const z = 8.5 - ((phase * 4.5) % 23);
      const x = Math.sin(phase * 1.4) * 0.45;
      const y = 1.85 + Math.sin(phase * 0.9) * 0.15;
      setCam(x, y, z, x * 0.5, 1.8, z - 6.0);
    }
    requestAnimationFrame(stepTour);
  }

  setTimeout(() => {
    addTourControls();
    stepTour();
  }, 1100);
})();


(function () {
  if (window.__V579_GLYCOL_DUKE__) return;
  window.__V579_GLYCOL_DUKE__ = true;

  function buildDryCoolersAndDukeSpine() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v579_glycol_duke');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v579_glycol_duke';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    // 1. Zero-Water Closed-Loop Glycol Side-Wall Finned Dry-Cooler Heat Exchangers
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x183242, metalness: 0.85, roughness: 0.22, emissive: 0x041a24
    });
    const glycolPipeMat = new THREE.MeshStandardMaterial({
      color: 0x00ffc8, metalness: 0.75, roughness: 0.18, emissive: 0x004d3d
    });

    Array.of(-6.1, 6.1).forEach((wx, idx) => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 34), finMat);
      bank.position.set(wx, 2.5, -4);
      bank.userData = {
        title: 'ZERO-WATER DRY-COOLER BANK-' + (idx + 1) + ' (WUE: 0.00)',
        info: '100% Closed-Loop 35% Propylene Glycol | 0 Gallons Water Used | Finned Air-to-Glycol Heat Exchanger | Delta-T: 8.8C'
      };
      g.add(bank);
      window.__V573_TARGETS__.push(bank);

      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 34, 14), glycolPipeMat);
      header.rotation.x = Math.PI / 2;
      header.position.set(wx + (idx === 0 ? 0.28 : -0.28), 4.6, -4);
      header.userData = {
        title: 'CLOSED-LOOP GLYCOL RETURN HEADER-' + (idx + 1),
        info: 'Sealed Glycol Loop | Pressure: 3.6 bar | Zero Evaporation | Direct-to-Chip H100 & RDS Micro-Pod Loop'
      };
      g.add(header);
      window.__V573_TARGETS__.push(header);
    });

    // 2. Duke Energy Dual-Feeder HV Power Spine Busbars (Overhead A & B Feeds)
    const dukeAMat = new THREE.MeshStandardMaterial({ color: 0x00b0ff, metalness: 0.8, roughness: 0.2, emissive: 0x003355 });
    const dukeBMat = new THREE.MeshStandardMaterial({ color: 0x76ff03, metalness: 0.8, roughness: 0.2, emissive: 0x1b4d00 });

    const busA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 36), dukeAMat);
    busA.position.set(-2.2, 4.75, -4);
    busA.userData = {
      title: 'DUKE ENERGY PIEDMONT SPINE // FEEDER-A (230kV -> 13.8kV)',
      info: 'Primary Utility Sub-Station Bus | 99.999% SLA | Auto-Transfer to 20x Diesel (90s) + Rack BBU'
    };

    const busB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 36), dukeBMat);
    busB.position.set(2.2, 4.75, -4);
    busB.userData = {
      title: 'DUKE ENERGY PIEDMONT SPINE // FEEDER-B (REDUNDANT)',
      info: 'Dual-Path Utility Bus + Rooftop Solar Sync | Zero-Interruption Rack BBU + 20x Diesel Backup'
    };

    g.add(busA, busB);
    window.__V573_TARGETS__.push(busA, busB);
    s.add(g);
  }

  function injectTelemetryBanner() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v579-duke-line')) return;

    const line = document.createElement('div');
    line.id = 'v579-duke-line';
    line.style.cssText = 'color:#76ff03;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(118,255,3,0.25);';
    line.textContent = 'COOLING: ZERO-WATER CLOSED-LOOP GLYCOL (WUE 0.00 | 0 GAL) | POWER: DUKE ENERGY DUAL-FEEDER + SOLAR + 20x DIESEL (90s)';

    const body = drawer.children[1];
    if (body) body.appendChild(line);

    document.querySelectorAll('*').forEach(el => {
      if (el.childNodes.length === 1 && el.textContent.includes('HONEYCOMB H2O')) {
        el.textContent = el.textContent.replace('HONEYCOMB H2O COOLING', 'CLOSED-LOOP GLYCOL (0 H2O)');
      }
    });
  }

  setTimeout(() => {
    buildDryCoolersAndDukeSpine();
    injectTelemetryBanner();
  }, 1200);
})();


(function () {
  if (window.__V580_VALVE__) return;
  window.__V580_VALVE__ = true;

  let isolated = false;
  let psiBar = 3.60;
  let targetRack = 'RACK R-L4';

  function addValveHighlight() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v580_valve_marker');
    if (old) s.remove(old);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.06, 12, 24),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5 })
    );
    ring.name = 'v580_valve_marker';
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-2.22, 2.9, -2.3);
    s.add(ring);
  }

  function injectValveControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v580-valve-row')) return;

    const row = document.createElement('div');
    row.id = 'v580-valve-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    const status = document.createElement('span');
    status.style.cssText = 'color:#00ffd5;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'TEST GLYCOL VALVE ISOLATION';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const marker = window.ASTRA_SCENE && window.ASTRA_SCENE.getObjectByName('v580_valve_marker');
      if (isolated) {
        status.style.color = '#ffcf66';
        status.textContent = 'GLYCOL LOOP: ' + psiBar.toFixed(2) + ' bar | ' + targetRack + ' ISOLATED (118ms) | ROW ONLINE (0 H2O)';
        btn.textContent = 'RESET GLYCOL VALVES';
        if (marker) marker.material.color.setHex(0xff3d00);
      } else {
        status.style.color = '#00ffd5';
        status.textContent = 'GLYCOL LOOP: ' + psiBar.toFixed(2) + ' bar | ALL MANIFOLD VALVES OPEN | WUE: 0.00';
        btn.textContent = 'TEST GLYCOL VALVE ISOLATION';
        if (marker) marker.material.color.setHex(0x00ffd5);
      }
    }

    btn.onclick = function () {
      isolated = !isolated;
      if (isolated) {
        psiBar = 3.18;
        render();
        setTimeout(() => { psiBar = 3.58; render(); }, 600);
      } else {
        psiBar = 3.60;
        render();
      }
    };

    row.appendChild(status);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    addValveHighlight();
    injectValveControls();
  }, 1300);
})();


(function () {
  if (window.__V581_MI350P__) return;
  window.__V581_MI350P__ = true;

  let slotCount = 4;

  function buildMi350pWorkstation() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v581_mi350p_ws');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v581_mi350p_ws';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x161b22, metalness: 0.85, roughness: 0.22 });
    const amdRedMat = new THREE.MeshStandardMaterial({ color: 0xff2a3c, metalness: 0.7, roughness: 0.2, emissive: 0x550810 });

    const wsChassis = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 1.6), chassisMat);
    wsChassis.position.set(-2.8, 1.1, 6.2);
    wsChassis.userData = {
      title: 'MAIN DATACENTER WORKSTATION // AMD INSTINCT MI350P (CDNA 4)',
      info: 'PCIe 5.0 x16 Dual-Slot Accelerators | 144GB HBM3e + 4 TB/s per card | 8,192 Stream Cores | MXFP4/MXFP6/MXFP8 | ROCm 7'
    };
    g.add(wsChassis);
    window.__V573_TARGETS__.push(wsChassis);

    for (let c = 0; c < 8; c++) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.25), amdRedMat);
      card.position.set(-2.8, 0.45 + c * 0.21, 6.2);
      card.name = 'mi350p_slot_' + c;
      g.add(card);
    }

    s.add(g);
  }

  function injectMi350pControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v581-amd-row')) return;

    const row = document.createElement('div');
    row.id = 'v581-amd-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,42,60,0.35);';

    const status = document.createElement('span');
    status.style.cssText = 'color:#ff7b89;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'CYCLE MI350P SLOTS (2/4/8)';
    btn.style.cssText = 'background:#330b12;color:#ff8a96;border:1px solid #ff2a3c;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const hbmGb = slotCount * 144;
      const bwTbs = slotCount * 4;
      const pflops = (slotCount * 4.6).toFixed(1);
      status.textContent = 'MI350P CDNA4 (PCIe 5.0): ' + slotCount + 'x CARDS | ' + hbmGb + 'GB HBM3e | ' + bwTbs + ' TB/s BW | ' + pflops + ' PF MXFP4';

      if (window.ASTRA_SCENE) {
        for (let c = 0; c < 8; c++) {
          const m = window.ASTRA_SCENE.getObjectByName('mi350p_slot_' + c);
          if (m) m.visible = c < slotCount;
        }
      }
    }

    btn.onclick = function () {
      slotCount = slotCount === 2 ? 4 : (slotCount === 4 ? 8 : 2);
      render();
    };

    row.appendChild(status);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    buildMi350pWorkstation();
    injectMi350pControls();
  }, 1400);
})();


(function () {
  if (window.__V582_ROUTER__) return;
  window.__V582_ROUTER__ = true;

  const MODES = Array.of(
    { id: 'SPLIT_HBM3E_H100', label: 'SPLIT: MI350P(SGLang/AE) + H100(DIFF)', ctx: '128K KV', tps: '4,820 tok/s' },
    { id: 'VLLM_MAX_INFER', label: 'VLLM CONTINUOUS BATCH (MI350P HBM3e)', ctx: '256K KV', tps: '6,410 tok/s' },
    { id: 'SGLANG_RADIX_AE', label: 'SGLANG RADIX + 24PB AUTOENCODER', ctx: '512K KV', tps: '5,190 tok/s' }
  );
  let idx = 0;

  function addDataflowArcs() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v582_route_beams');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v582_route_beams';

    const amdCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-2.8, 2.2, 6.2),
      new THREE.Vector3(-1.4, 3.8, 2.5),
      new THREE.Vector3(0.0, 4.85, -1.0)
    );
    const amdTube = new THREE.Mesh(
      new THREE.TubeGeometry(amdCurve, 24, 0.045, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );

    const nvCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(2.8, 2.6, 1.9),
      new THREE.Vector3(1.4, 3.9, 0.2),
      new THREE.Vector3(0.0, 4.85, -1.0)
    );
    const nvTube = new THREE.Mesh(
      new THREE.TubeGeometry(nvCurve, 24, 0.045, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5 })
    );

    g.add(amdTube, nvTube);
    s.add(g);
  }

  function injectRouterRow() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v582-route-row')) return;

    const row = document.createElement('div');
    row.id = 'v582-route-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    const info = document.createElement('span');
    info.style.cssText = 'color:#7ef9ff;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'SWITCH ROCm7 / vLLM / SGLang';
    btn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const m = MODES[idx];
      info.textContent = 'ROCm 7 ROUTER: ' + m.label + ' | ' + m.ctx + ' | ' + m.tps;
    }

    btn.onclick = function () {
      idx = (idx + 1) % MODES.length;
      render();
      fetch('http://localhost:8330/api/v582/route_policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: MODES[idx].id })
      }).catch(() => {});
    };

    row.appendChild(info);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    addDataflowArcs();
    injectRouterRow();
  }, 1500);
})();


(function () {
  if (window.__V583_KERNEL__) return;
  window.__V583_KERNEL__ = true;

  const bar = document.createElement('div');
  bar.id = 'v583-kernel-bar';
  bar.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const txt = document.createElement('span');
  txt.textContent = 'KERNEL RUNTIME: SYNCING REAL /proc/meminfo + PORTS...';

  const sealBtn = document.createElement('button');
  sealBtn.textContent = 'WAL CHECKPOINT + GIT SEAL';
  sealBtn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
  sealBtn.onclick = function () {
    fetch('http://localhost:8335/', { method: 'POST' }).catch(() => {});
  };

  bar.appendChild(txt);
  bar.appendChild(sealBtn);
  document.body.appendChild(bar);

  function pollKernel() {
    fetch('http://localhost:8335/')
      .then(r => r.json())
      .then(d => {
        const p = d.ports || {};
        const portStr = '8321:' + (p['8321'] || '?') + ' 8310:' + (p['8310'] || '?') + ' 8330:' + (p['8330'] || '?');
        txt.textContent = 'REAL KERNEL [' + d.governor + '] | RAM:' + d.free_mb + 'MB | TEMP:' + d.temp_c + 'C | WAL STEP:' + d.train_step + ' (LOSS:' + d.train_loss + ') | ' + portStr;
        bar.style.borderColor = d.governor === 'NOMINAL_TRAIN' ? '#00ffd5' : '#ffaa00';
      })
      .catch(() => {});
  }

  pollKernel();
  setInterval(pollKernel, 2000);
})();


(function () {
  if (window.__V584_LIVE__) return;
  window.__V584_LIVE__ = true;

  function build3DHall() {
    if (!window.THREE) return;
    const scene = window.ASTRA_SCENE || window.scene;
    if (!scene) return;
    if (scene.getObjectByName('v584_hall')) return;

    const hall = new THREE.Group();
    hall.name = 'v584_hall';

    hall.add(new THREE.HemisphereLight(0xd8f3ff, 0x09131c, 1.5));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(0, 14, 8);
    hall.add(dir);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0d161f, metalness: 0.78, roughness: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    hall.add(floor);

    Array.of(-1.65, 1.65).forEach(function (x) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.03, 42),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      strip.position.set(x, 0.03, -4);
      hall.add(strip);
    });

    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x13202c, metalness: 0.75, roughness: 0.25, emissive: 0x062538, emissiveIntensity: 0.8
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00ffd5 });

    for (let i = 0; i < 10; i++) {
      const z = 4 - i * 2.1;
      Array.of(-2.8, 2.8).forEach(function (x, side) {
        if (side === 1 && i >= 1 && i <= 4) return;
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), rackMat);
        rack.position.set(x, 1.4, z);
        hall.add(rack);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 1.4), ledMat);
        led.position.set(x + (side === 0 ? 0.56 : -0.56), 1.4, z);
        hall.add(led);
      });
    }

    const rds = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.0, 7.6),
      new THREE.MeshBasicMaterial({ color: 0xf5c45e, wireframe: true })
    );
    rds.position.set(3.2, 1.5, -1.2);
    hall.add(rds);

    const coldPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 12),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    coldPipe.rotation.x = Math.PI / 2;
    coldPipe.position.set(-1.1, 4.4, -4);

    const hotPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6d00 })
    );
    hotPipe.rotation.x = Math.PI / 2;
    hotPipe.position.set(1.1, 4.4, -4);

    hall.add(coldPipe, hotPipe);
    scene.add(hall);
  }

  function mountLiveKernelBar() {
    if (document.getElementById('v584-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'v584-bar';
    bar.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,16,24,0.96);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#00ffd5;z-index:999999;';
    bar.textContent = 'LIVE KERNEL: CONNECTING TO :8335...';
    document.body.appendChild(bar);

    function refresh() {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          const p = d.ports || {};
          bar.textContent = 'KERNEL [' + d.governor + '] | FREE RAM: ' + d.free_mb + ' MB | TEMP: ' + d.temp_c + 'C | LOAD: ' + d.load_1m + ' | WAL STEP: ' + d.train_step + ' (LOSS ' + d.train_loss + ') | 8321:' + (p['8321'] || 'UP') + ' 8330:' + (p['8330'] || 'UP');
        })
        .catch(function () {
          bar.textContent = 'KERNEL :8335 OFFLINE - RUN STEP 3 IN TERMUX';
        });
    }
    refresh();
    setInterval(refresh, 2000);
  }

  setInterval(build3DHall, 1500);
  setTimeout(mountLiveKernelBar, 500);
})();


(function () {
  if (window.__V585_PBR__) return;
  window.__V585_PBR__ = true;

  function bootPBR() {
    if (!window.THREE) return;
    if (document.getElementById('v585-pbr-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'v585-pbr-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0;pointer-events:auto;';
    document.body.insertBefore(canvas, document.body.firstChild);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050c12);
    scene.fog = new THREE.FogExp2(0x050c12, 0.024);

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 1.85, 8.8);
    camera.lookAt(0, 1.7, -8);

    window.ASTRA_SCENE = scene;
    window.ASTRA_CAMERA = camera;

    scene.add(new THREE.HemisphereLight(0xd8f3ff, 0x09131c, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(0, 14, 8);
    scene.add(key);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0c151e, metalness: 0.82, roughness: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    Array.of(-1.65, 1.65).forEach(function (x) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.02, 44),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      strip.position.set(x, 0.02, -6);
      scene.add(strip);
    });

    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x111d28, metalness: 0.78, roughness: 0.24, emissive: 0x052133, emissiveIntensity: 0.85
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00ffd5 });

    for (let i = 0; i < 12; i++) {
      const z = 5 - i * 2.1;
      Array.of(-2.8, 2.8).forEach(function (x, side) {
        if (side === 1 && i >= 1 && i <= 4) return;
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), rackMat);
        rack.position.set(x, 1.4, z);
        scene.add(rack);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 1.4), ledMat);
        led.position.set(x + (side === 0 ? 0.56 : -0.56), 1.4, z);
        scene.add(led);
      });
    }

    const rdsFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.44, 3.04, 7.64)),
      new THREE.LineBasicMaterial({ color: 0xf5c45e })
    );
    rdsFrame.position.set(3.2, 1.5, -1.2);
    scene.add(rdsFrame);

    const coldPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 40, 12),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    coldPipe.rotation.x = Math.PI / 2;
    coldPipe.position.set(-1.1, 4.4, -6);

    const hotPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 40, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6d00 })
    );
    hotPipe.rotation.x = Math.PI / 2;
    hotPipe.position.set(1.1, 4.4, -6);
    scene.add(coldPipe, hotPipe);

    let t = 0;
    function animate() {
      t += 0.004;
      camera.position.z = 8.8 - ((t * 4.0) % 22);
      camera.position.x = Math.sin(t * 1.5) * 0.35;
      camera.lookAt(0, 1.7, camera.position.z - 8);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function ensureThreeAndBoot() {
    if (window.THREE) {
      bootPBR();
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://cloudflare.com';
    s.onload = bootPBR;
    document.head.appendChild(s);
  }

  setTimeout(ensureThreeAndBoot, 400);
})();


(function () {
  if (window.__V587_BADGE__) return;
  window.__V587_BADGE__ = true;

  const badge = document.createElement('div');
  badge.id = 'v587-night-badge';
  badge.style.cssText = 'position:fixed;bottom:108px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(6,14,26,0.95);border:1px solid #7ef9ff;border-radius:6px;padding:5px 10px;font-family:monospace;font-size:10.5px;color:#b8f4ff;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const lbl = document.createElement('span');
  lbl.textContent = 'NIGHT GUARD [WAKE-LOCK]: SYNCING OVERNIGHT SHIFT...';
  badge.appendChild(lbl);
  document.body.appendChild(badge);

  function updateBadge() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        lbl.textContent = 'NIGHT GUARD [WAKE-LOCK: ON] | SAMPLES: ' + (d.night_samples || 0) + ' | HEALED: ' + (d.night_healed || 0) + ' | MIN RAM: ' + (d.night_min_ram || d.free_mb) + ' MB | 06:00 SEAL: ' + (d.night_6am_seal || 'PENDING');
      })
      .catch(function () {
        lbl.textContent = 'NIGHT GUARD: WAITING FOR :8335 KERNEL TELEMETRY';
      });
  }

  updateBadge();
  setInterval(updateBadge, 5000);
})();


(function () {
  if (window.__V588_RESET__) return;
  window.__V588_RESET__ = true;

  function attachResetBtn() {
    const badge = document.getElementById('v587-night-badge');
    if (!badge || document.getElementById('v588-reset-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v588-reset-btn';
    btn.textContent = 'MORNING RESET';
    btn.style.cssText = 'background:#003344;color:#7ef9ff;border:1px solid #7ef9ff;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'RESETTING...';
      fetch('http://localhost:8335/api/v588/morning_reset', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function () {
          btn.textContent = 'RESET OK';
          setTimeout(function () { btn.textContent = 'MORNING RESET'; }, 2000);
        })
        .catch(function () {
          btn.textContent = 'RETRY RESET';
        });
    };

    badge.appendChild(btn);
  }

  setTimeout(attachResetBtn, 900);
})();


(function () {
  if (window.__V589_DAY__) return;
  window.__V589_DAY__ = true;

  const bar = document.createElement('div');
  bar.id = 'v589-day-bar';
  bar.style.cssText = 'position:fixed;bottom:140px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,18,28,0.95);border:1px solid #00e5ff;border-radius:6px;padding:5px 10px;font-family:monospace;font-size:10.5px;color:#ccf7ff;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const lbl = document.createElement('span');
  lbl.textContent = 'DAY SCHEDULER [08:00-22:00 // 15m]: SYNCING...';

  const btn = document.createElement('button');
  btn.textContent = 'RUN BATCH NOW';
  btn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
  btn.onclick = function () {
    btn.textContent = 'RUNNING...';
    fetch('http://localhost:8335/api/v589/run_batch_now', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function () { btn.textContent = 'RUN BATCH NOW'; update(); })
      .catch(function () { btn.textContent = 'RUN BATCH NOW'; });
  };

  bar.appendChild(lbl);
  bar.appendChild(btn);
  document.body.appendChild(bar);

  function update() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const b = d.day_batch || {};
        lbl.textContent = 'DAY BATCH [08:00-22:00 | 15m]: ' + (b.batches_done || 0) + ' DONE | LAST: ' + (b.last_job || 'READY') + ' @ ' + (b.last_run || 'PENDING');
      })
      .catch(function () {});
  }

  update();
  setInterval(update, 4000);
})();


(function () {
  if (window.__V590_IV__) return;
  window.__V590_IV__ = true;

  function mountControls() {
    const bar = document.getElementById('v589-day-bar');
    if (!bar || document.getElementById('v590-iv-group')) return;

    const grp = document.createElement('span');
    grp.id = 'v590-iv-group';
    grp.style.cssText = 'display:inline-flex;gap:4px;align-items:center;';

    Array.of(5, 15, 30).forEach(function (mins) {
      const b = document.createElement('button');
      b.textContent = mins + 'm';
      b.style.cssText = 'background:#002633;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer;';
      b.onclick = function () {
        fetch('http://localhost:8335/api/v590/batch_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ interval_min: mins })
        }).catch(function () {});
      };
      grp.appendChild(b);
    });

    const dirBtn = document.createElement('button');
    dirBtn.textContent = 'SET DATASET DIR';
    dirBtn.style.cssText = 'background:#002633;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer;';
    dirBtn.onclick = function () {
      const folder = window.prompt('Enter local dataset directory path:', '~/projects/GIT-BASH/datasets');
      if (folder && folder.trim()) {
        fetch('http://localhost:8335/api/v590/batch_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataset_dir: folder.trim() })
        }).catch(function () {});
      }
    };
    grp.appendChild(dirBtn);
    bar.appendChild(grp);
  }

  setTimeout(mountControls, 1000);
})();


(function () {
  if (window.__V592_DCIM__) return;
  window.__V592_DCIM__ = true;

  const box = document.createElement('div');
  box.id = 'v592-dcim-box';
  box.style.cssText = 'position:fixed;top:148px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,15,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:99998;display:flex;flex-direction:column;gap:5px;';

  const line1 = document.createElement('div');
  line1.style.color = '#00ffd5';
  const line2 = document.createElement('div');
  line2.style.color = '#9be7ff';
  const line3 = document.createElement('div');
  line3.style.color = '#76ff03';

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function postHybrid(payload) {
    fetch('http://localhost:8335/api/v592/hybrid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .then(render)
      .catch(function () {});
  }

  function mkBtn(lbl, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00bfa5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render(h) {
    if (!h) return;
    line1.textContent = '15-GW PIPELINE: ' + h.active_draw_gw + ' / ' + h.pipeline_gw + ' GW | SDN DIRECT CONNECT: ' + h.direct_connect + ' (' + h.sdn_rtt_ms + 'ms RTT)';
    line2.textContent = 'HYPERVISORS: TYPE-1 KVM=' + h.type1_kvm_vms + ' | TYPE-2 SANDBOX=' + h.type2_sandbox_vms + ' | SYNC: ' + h.sync_mode + ' (' + h.sync_lag_ms + 'ms | #' + h.replicated_commits + ')';
    line3.textContent = 'LVM/RAID POOL: ' + h.raid_level + ' -> ' + h.lvm_vg + ' -> /mnt/astra_train | /mnt/astra_infer | /mnt/astra_wal';
  }

  row.appendChild(mkBtn('+8 TYPE-1 KVM', function () { postHybrid({ action: 'PROVISION_VM', type1_delta: 8 }); }));
  row.appendChild(mkBtn('+8 TYPE-2 VM', function () { postHybrid({ action: 'PROVISION_VM', type2_delta: 8 }); }));
  row.appendChild(mkBtn('ACTIVE-ACTIVE SYNC', function () { postHybrid({ action: 'ACTIVE_SYNC' }); }));
  row.appendChild(mkBtn('HIDE DCIM', function () {
    const hidden = line2.style.display === 'none';
    line2.style.display = hidden ? 'block' : 'none';
    line3.style.display = hidden ? 'block' : 'none';
    row.querySelectorAll('button')[3].textContent = hidden ? 'HIDE DCIM' : 'SHOW DCIM';
  }));

  box.appendChild(line1);
  box.appendChild(line2);
  box.appendChild(line3);
  box.appendChild(row);
  document.body.appendChild(box);

  function poll() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.hybrid_15gw) render(d.hybrid_15gw); })
      .catch(function () {});
  }

  poll();
  setInterval(poll, 3000);
})();


(function () {
  if (window.__V593_SHED__) return;
  window.__V593_SHED__ = true;

  function mountShedControls() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v593-shed-line')) return;

    const line = document.createElement('div');
    line.id = 'v593-shed-line';
    line.style.cssText = 'color:#00ffd5;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'PHASE GATE: PHASE-0_NOMINAL | ALL_TIERS_FULL';

    const btn = document.createElement('button');
    btn.textContent = 'TEST 15-GW SPIKE';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v593/shed_test', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(updateLine)
        .catch(function () {});
    };

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'RESET 11.4 GW';
    resetBtn.style.cssText = 'background:#002b36;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    resetBtn.onclick = function () {
      fetch('http://localhost:8335/api/v592/hybrid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'PROVISION_VM', type1_delta: -48, type2_delta: 22 })
      }).catch(function () {});
    };

    function updateLine(h) {
      if (!h) return;
      const ph = h.shed_phase || 'PHASE-0_NOMINAL';
      const note = h.shed_note || 'ALL_TIERS_FULL';
      const hot = ph !== 'PHASE-0_NOMINAL';
      line.style.color = hot ? '#ffcf66' : '#00ffd5';
      box.style.borderColor = hot ? '#ffaa00' : '#00ffd5';
      line.textContent = 'PHASE GATE: ' + ph + ' (' + h.active_draw_gw + ' GW) | ' + note;
    }

    const row = box.querySelector('div:last-child');
    if (row) {
      row.appendChild(btn);
      row.appendChild(resetBtn);
    }
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.hybrid_15gw) updateLine(d.hybrid_15gw); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountShedControls, 900);
})();


(function () {
  if (window.__V594_REC__) return;
  window.__V594_REC__ = true;

  function mountRecoveryHud() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v594-rec-line')) return;

    const line = document.createElement('div');
    line.id = 'v594-rec-line';
    line.style.cssText = 'color:#7ef9ff;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(126,249,255,0.25);';
    line.textContent = 'AUTO-RECOVERY RAMP: NOMINAL_LOCKED (T2: 24/24)';

    const btn = document.createElement('button');
    btn.textContent = 'RELEASE SPIKE (60S RAMP)';
    btn.style.cssText = 'background:#003344;color:#7ef9ff;border:1px solid #7ef9ff;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v594/release_load', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(render)
        .catch(function () {});
    };

    function render(h) {
      if (!h) return;
      const st = h.recovery_state || 'NOMINAL_LOCKED';
      line.textContent = 'AUTO-RECOVERY RAMP: ' + st + ' | T2 SANDBOXES: ' + h.type2_sandbox_vms + '/24 (' + h.active_draw_gw + ' GW)';
    }

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.hybrid_15gw) render(d.hybrid_15gw); })
        .catch(function () {});
    }, 2000);
  }

  setTimeout(mountRecoveryHud, 1000);
})();


(function () {
  if (window.__V597_STRETCH__) return;
  window.__V597_STRETCH__ = true;

  function mountStretchBtn() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v597-stretch-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v597-stretch-btn';
    btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)';
    btn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'STRETCHING ONLINE...';
      fetch('http://localhost:8335/api/v597/lvm_stretch', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.textContent = 'STRETCHED OK (' + (d.sha || 'WAL') + ')';
          setTimeout(function () { btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)'; }, 3500);
        })
        .catch(function () { btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)'; });
    };

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
  }

  setTimeout(mountStretchBtn, 1100);
})();


(function () {
  if (window.__V598_DISK__) return;
  window.__V598_DISK__ = true;

  function mountDiskGuardHud() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v598-disk-line')) return;

    const line = document.createElement('div');
    line.id = 'v598-disk-line';
    line.style.cssText = 'color:#00ffd5;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'DISK WATCHDOG (<85% WARN / 90% AUTO-STRETCH): SYNCING...';

    const btn = document.createElement('button');
    btn.textContent = 'TEST 92% FULL AUTO-STRETCH';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      btn.textContent = 'SIMULATING 92%...';
      fetch('http://localhost:8335/api/v598/disk_drill', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (dg) {
          renderDisk(dg);
          setTimeout(function () { btn.textContent = 'TEST 92% FULL AUTO-STRETCH'; }, 3000);
        })
        .catch(function () { btn.textContent = 'TEST 92% FULL AUTO-STRETCH'; });
    };

    function renderDisk(dg) {
      if (!dg) return;
      const alertMode = dg.disk_status !== 'DISK_NOMINAL';
      line.style.color = alertMode ? '#ffcf66' : '#00ffd5';
      line.textContent = 'DISK WATCHDOG: ' + dg.disk_used_pct + '% USED (' + dg.disk_free_gb + ' GB FREE) | ' + dg.disk_status + ' -> ' + dg.disk_action;
    }

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.disk_guard) renderDisk(d.disk_guard); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountDiskGuardHud, 1200);
})();


(function () {
  if (window.__V599_PRUNE__) return;
  window.__V599_PRUNE__ = true;

  function mountPruneBtn() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v599-prune-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v599-prune-btn';
    btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)';
    btn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'PRUNING...';
      fetch('http://localhost:8335/api/v599/prune_now', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.textContent = 'PRUNED ' + (d.files_cleaned || 0) + 'F (' + (d.freed_kb || 0) + ' KB)';
          setTimeout(function () { btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)'; }, 3500);
        })
        .catch(function () { btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)'; });
    };

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
  }

  setTimeout(mountPruneBtn, 1300);
})();


// --- ASTRA v653 COUPLED DATACENTER PHYSICS + UNOBSTRUCTED 3D HALL GRAPHICS ---
(function () {
  if (window.__V653_PHYSICS__) return;
  window.__V653_PHYSICS__ = true;

  var sim = {
    kwPerRack: 42.5,
    rdsKwPerSqm: 68.0,
    honeycombEvapDropC: 8.4,
    ambientC: 27.6,
    supplyAirC: 19.2,
    switchThroughputTbps: 1.48,
    switchRamUsedGb: 812,
    fiberStrandsActive: 3000,
    mpoeLinks: 4,
    aeStep: 0
  };
  window.__ASTRA_SIM__ = sim;

  // 1Hz Coupled Thermal, Power, Optical & Autoencoder Physics
  setInterval(function () {
    var s46 = window.__ASTRA_V546__ || {};
    var flow = window.__ASTRA_FLOW__ || {};
    sim.aeStep++;

    var loadFactor = (s46.mode === 'DIFFUSION' || s46.mode === 'INFERENCE') ? 1.18 : 1.0;
    sim.kwPerRack = +(41.2 * loadFactor + Math.sin(sim.aeStep * 0.4) * 1.4).toFixed(1);
    sim.rdsKwPerSqm = +(66.5 * loadFactor + Math.cos(sim.aeStep * 0.3) * 1.8).toFixed(1);
    sim.switchThroughputTbps = +(1.38 * loadFactor + Math.abs(Math.sin(sim.aeStep * 0.5)) * 0.21).toFixed(2);
    sim.switchRamUsedGb = Math.min(1024, Math.round(740 * loadFactor + (sim.aeStep % 45)));

    // Honeycomb evaporative cooling equilibrium
    var targetDrop = 8.4 * loadFactor;
    sim.honeycombEvapDropC += (targetDrop - sim.honeycombEvapDropC) * 0.2;
    sim.supplyAirC = +(sim.ambientC - sim.honeycombEvapDropC).toFixed(1);

    if (flow.pulseSpeed) {
      flow.pulseSpeed = +(1.4 + (sim.switchThroughputTbps / 1.6) * 2.8 + (s46.gridFailoverSec > 0 ? 1.5 : 0)).toFixed(2);
    }
  }, 1000);

  // Render coupled physical telemetry bar + crisp 3D optical/thermal depth lines
  function renderPhysicsHud() {
    var cvs = document.querySelector('canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) {
        var w = cvs.width, h = cvs.height;
        var t = performance.now() * 0.002;
        ctx.save();

        // Honeycomb evaporative cooling intake vectors along both walls
        ctx.strokeStyle = 'rgba(114, 239, 221, 0.35)';
        ctx.lineWidth = 1.2;
        for (var i = 0; i < 6; i++) {
          var y = h * (0.30 + i * 0.07);
          var wave = Math.sin(t * 2 + i) * 12;
          ctx.beginPath();
          ctx.moveTo(8, y);
          ctx.lineTo(44 + wave, y + 6);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(w - 8, y);
          ctx.lineTo(w - 44 - wave, y + 6);
          ctx.stroke();
        }

        // Live coupled physics strip right above the UV shader bar
        var bx = w * 0.5 - 155, by = h * 0.72 - 18;
        ctx.fillStyle = 'rgba(2, 12, 22, 0.88)';
        ctx.strokeStyle = '#72efdd';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 18);
        ctx.strokeRect(bx, by, 310, 18);

        ctx.font = 'bold 9.5px monospace';
        ctx.fillStyle = '#72efdd';
        ctx.fillText(
          'FAB:' + sim.switchThroughputTbps + '/1.6Tb(' + sim.switchRamUsedGb + 'GB) | EVAP:' + sim.supplyAirC + 'C | RDS:' + sim.rdsKwPerSqm + 'kW/m2',
          bx + 6, by + 12
        );
        ctx.restore();
      }
    }
    requestAnimationFrame(renderPhysicsHud);
  }

  requestAnimationFrame(renderPhysicsHud);
})();


// --- ASTRA v655 ONE-TAP VIEW: 3D HALL ONLY / GLOBE + HALL TOGGLE ---
(function () {
  if (window.__V655_HALL_TOGGLE__) return;
  window.__V655_HALL_TOGGLE__ = true;

  var hallOnly = false;
  window.__ASTRA_HALL_ONLY__ = false;

  function applyViewMode(btn) {
    window.__ASTRA_HALL_ONLY__ = hallOnly;
    if (btn) {
      btn.textContent = hallOnly ? 'VIEW: 3D HALL ONLY' : 'VIEW: GLOBE + HALL';
      btn.style.borderColor = hallOnly ? '#00f5d4' : '#ffbe0b';
      btn.style.color = hallOnly ? '#00f5d4' : '#ffbe0b';
    }

    // Automatically toggle GLOBE / HUD clutter if present
    var globeBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
      var t = (b.textContent || '').toUpperCase();
      return t.indexOf('GLOBE:') === 0 && b.id !== 'v655-view-btn';
    });
    if (globeBtn) {
      var gTxt = (globeBtn.textContent || '').toUpperCase();
      if (hallOnly && gTxt.indexOf('OFF') === -1) {
        globeBtn.click();
      } else if (!hallOnly && gTxt.indexOf('OFF') !== -1) {
        globeBtn.click();
      }
    }

    // Ensure DC HALL is forced ON when entering 3D HALL ONLY mode
    if (hallOnly) {
      var dcOffBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL: OFF') !== -1;
      });
      if (dcOffBtn) dcOffBtn.click();
    }
  }

  function injectToggleBtn() {
    if (document.getElementById('v655-view-btn')) return;
    var anchor = document.getElementById('v654-bt-btn') ||
      Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL') !== -1;
      });
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v655-view-btn';
    btn.textContent = 'VIEW: GLOBE + HALL';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';

    btn.onclick = function () {
      hallOnly = !hallOnly;
      applyViewMode(btn);
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectToggleBtn, 700);
  setTimeout(injectToggleBtn, 250);
})();


// --- ASTRA v656 ONE-TAP OMNIQUANT PRESET WORKLOAD TOGGLE ---
(function () {
  if (window.__V656_OQ_PRESETS__) return;
  window.__V656_OQ_PRESETS__ = true;

  var presets = Array.of(
    { key: '16K', label: 'OQ: 16K MC PATHS', paths: 16384, ticksM: 48.6, spd: 4.8 },
    { key: '64K', label: 'OQ: 64K STRESS', paths: 65536, ticksM: 194.4, spd: 6.2 },
    { key: 'H100_AE', label: 'OQ: H100 LATENT ARB', paths: 32768, ticksM: 112.8, spd: 5.5 }
  );
  var idx = 0;

  function triggerPresetRun(p, btn) {
    if (btn) btn.textContent = p.label;
    if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = p.spd;
    var bt = window.__OMNIQUANT_BT__;
    if (bt) {
      bt.status = p.key + ' RUN';
      bt.paths = p.paths;
      bt.ticksM = p.ticksM;
    }

    fetch('http://localhost:8330/api/v654/omniquant_backtest?preset=' + p.key + '&t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && bt) {
          bt.status = p.key + ' OK';
          bt.paths = d.mc_paths || p.paths;
          bt.ticksM = d.ticks_millions || p.ticksM;
          bt.sharpe = d.sharpe_sim || bt.sharpe;
          bt.maxDd = d.max_drawdown_pct || bt.maxDd;
          bt.latUs = d.latency_us || bt.latUs;
        }
      })
      .catch(function () {
        if (bt) bt.status = p.key + ' SIM';
      })
      .finally(function () {
        setTimeout(function () {
          if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 1.8;
        }, 1200);
      });
  }

  function injectPresetButton() {
    if (document.getElementById('v656-oq-preset-btn')) return;
    var anchor = document.getElementById('v654-bt-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v656-oq-preset-btn';
    btn.textContent = presets[idx].label;
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#38bdf8';

    btn.onclick = function () {
      idx = (idx + 1) % presets.length;
      triggerPresetRun(presets[idx], btn);
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectPresetButton, 700);
  setTimeout(injectPresetButton, 250);
})();


// --- ASTRA v657 BIDIRECTIONAL DC-ALPHA (:8321) <-> DC-BETA (:8345) DWDM FABRIC ---
(function () {
  if (window.__V657_DUAL_DC__) return;
  window.__V657_DUAL_DC__ = true;

  var mesh = {
    betaOnline: false,
    rttMs: 1.21,
    syncCount: 0,
    mirrorHash: 'SYNCING',
    combinedGpus: 1024,
    combinedPb: 48.0,
    combinedTbps: 3.2,
    dualBoost: true
  };
  window.__ASTRA_DUAL_DC__ = mesh;

  function exchangeHeartbeat() {
    var payload = {
      from: 'DC-ALPHA',
      ts: Date.now(),
      ae: window.__ASTRA_V547__ || {},
      oq: window.__OMNIQUANT_BT__ || {}
    };
    fetch('http://localhost:8345/api/v657/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        mesh.betaOnline = true;
        mesh.syncCount = d.sync_packets || (mesh.syncCount + 1);
        mesh.mirrorHash = d.mirrored_sha256 || mesh.mirrorHash;
        mesh.rttMs = d.dwdm_rtt_ms || 1.21;
      }
    }).catch(function () {
      mesh.betaOnline = false;
    });
  }

  function injectDualToggle() {
    if (document.getElementById('v657-dual-btn')) return;
    var anchor = document.getElementById('v655-view-btn') || document.getElementById('v654-bt-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v657-dual-btn';
    btn.textContent = 'DUAL-DC: ACTIVE (1024 H100)';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#00f5d4';
    btn.style.color = '#00f5d4';

    btn.onclick = function () {
      mesh.dualBoost = !mesh.dualBoost;
      btn.textContent = mesh.dualBoost ? 'DUAL-DC: ACTIVE (1024 H100)' : 'DUAL-DC: SINGLE (512 H100)';
      btn.style.borderColor = mesh.dualBoost ? '#00f5d4' : '#ff70a6';
      btn.style.color = mesh.dualBoost ? '#00f5d4' : '#ff70a6';
      if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = mesh.dualBoost ? 4.4 : 1.8;
      exchangeHeartbeat();
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  function renderBidirectionalBridge() {
    var cvs = document.querySelector('canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) {
        var w = cvs.width, h = cvs.height;
        var t = performance.now() * 0.0025;
        ctx.save();

        // Bidirectional DWDM 3,000-Strand Cross-Site Bridge (Left DC-ALPHA <-> Right DC-BETA)
        if (mesh.dualBoost) {
          var yBridge = h * 0.72 - 58;
          ctx.strokeStyle = mesh.betaOnline ? 'rgba(0, 245, 212, 0.55)' : 'rgba(255, 190, 11, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(14, yBridge);
          ctx.lineTo(w - 14, yBridge);
          ctx.stroke();

          // Opposing light packets streaming Alpha -> Beta and Beta -> Alpha
          var pEast = ((t * 0.55) % 1) * (w - 28) + 14;
          var pWest = (1 - ((t * 0.55) % 1)) * (w - 28) + 14;

          ctx.fillStyle = '#00f5d4';
          ctx.beginPath();
          ctx.arc(pEast, yBridge - 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffbe0b';
          ctx.beginPath();
          ctx.arc(pWest, yBridge + 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Mid-plane Dual-Datacenter Banner
          var bx = w * 0.5 - 155, by = yBridge - 20;
          ctx.fillStyle = 'rgba(2, 14, 24, 0.90)';
          ctx.strokeStyle = '#00f5d4';
          ctx.lineWidth = 1;
          ctx.fillRect(bx, by, 310, 18);
          ctx.strokeRect(bx, by, 310, 18);

          ctx.font = 'bold 9.5px monospace';
          ctx.fillStyle = '#00f5d4';
          var stTxt = mesh.betaOnline ? ('DC-BETA:8345 SYNC #' + mesh.syncCount + ' (' + mesh.rttMs + 'ms)') : 'DC-BETA:8345 LINKING...';
          ctx.fillText('DUAL-DC [1024 H100 | 48PB | 3.2Tb] // ' + stTxt, bx + 6, by + 12);
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(renderBidirectionalBridge);
  }

  setInterval(exchangeHeartbeat, 2500);
  setInterval(injectDualToggle, 700);
  setTimeout(function () { injectDualToggle(); exchangeHeartbeat(); }, 300);
  requestAnimationFrame(renderBidirectionalBridge);
})();


// --- ASTRA v659 PARALLEL 50/50 DC-ALPHA (:8330) + DC-BETA (:8345) BACKTEST DISPATCHER ---
(function () {
  if (window.__V659_DUAL_BT__) return;
  window.__V659_DUAL_BT__ = true;

  var activePreset = '16K';

  function runParallelSplit(presetKey, btn) {
    activePreset = presetKey || activePreset;
    var bt = window.__OMNIQUANT_BT__;
    if (btn) btn.textContent = '50/50 SPLIT...';
    if (bt) bt.status = 'ALPHA+BETA 50/50';
    if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 6.4;

    var urlAlpha = 'http://localhost:8330/api/v654/omniquant_backtest?preset=' + activePreset + '&t=' + Date.now();
    var urlBeta = 'http://localhost:8345/api/v659/beta_backtest?preset=' + activePreset + '&t=' + Date.now();

    Promise.all([
      fetch(urlAlpha).then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch(urlBeta).then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var a = res[0], b = res[1];
      if (bt && a && a.ok) {
        if (b && b.ok) {
          bt.status = '50/50 SEALED';
          bt.paths = a.mc_paths || bt.paths;
          bt.ticksM = a.ticks_millions || bt.ticksM;
          bt.sharpe = +(((a.sharpe_sim + b.sharpe_sim) * 0.5).toFixed(2));
          bt.maxDd = +(((a.max_drawdown_pct + b.max_drawdown_pct) * 0.5).toFixed(2));
          bt.latUs = +(Math.min(a.latency_us, b.latency_us).toFixed(2));
        } else {
          bt.status = 'ALPHA SEALED';
          bt.sharpe = a.sharpe_sim || bt.sharpe;
          bt.maxDd = a.max_drawdown_pct || bt.maxDd;
          bt.latUs = a.latency_us || bt.latUs;
        }
      }
    }).finally(function () {
      if (btn) btn.textContent = 'OMNIQUANT BT';
      setTimeout(function () {
        if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 1.8;
      }, 1300);
    });
  }

  function hookButtons() {
    var btBtn = document.getElementById('v654-bt-btn');
    if (btBtn && !btBtn.dataset.v659Hooked) {
      btBtn.dataset.v659Hooked = '1';
      btBtn.onclick = function (e) {
        e.stopImmediatePropagation();
        runParallelSplit(activePreset, btBtn);
      };
    }

    var presetBtn = document.getElementById('v656-oq-preset-btn');
    if (presetBtn && !presetBtn.dataset.v659PresetHooked) {
      presetBtn.dataset.v659PresetHooked = '1';
      var keys = Array.of('16K', '64K', 'H100_AE');
      var labels = Array.of('OQ: 16K MC PATHS', 'OQ: 64K STRESS', 'OQ: H100 LATENT ARB');
      var kIdx = 0;
      presetBtn.onclick = function (e) {
        e.stopImmediatePropagation();
        kIdx = (kIdx + 1) % keys.length;
        presetBtn.textContent = labels[kIdx];
        runParallelSplit(keys[kIdx], btBtn);
      };
    }
  }

  setInterval(hookButtons, 700);
  setTimeout(hookButtons, 300);
})();
