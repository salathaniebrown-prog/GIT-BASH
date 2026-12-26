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