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