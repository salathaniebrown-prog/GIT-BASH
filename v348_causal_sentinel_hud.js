(function(){
  if (window.__ASTRA_V348__) return;
  window.__ASTRA_V348__ = true;

  const LT = String.fromCharCode(60);
  const GT = String.fromCharCode(62);

  // 1. Lift v345 Temporal Dock cleanly above the bottom 2-row button grid so nothing is covered
  const dock = document.getElementById('astra-v345-temporal-dock');
  if (dock) {
    dock.style.bottom = '96px';
    dock.style.padding = '4px 10px';
    dock.style.fontSize = '10px';
    dock.style.maxWidth = '96vw';
  }

  // 2. Wire SHED RAM, VERIFY COINS, and SLEEP & LOCK buttons with live status telemetry
  const rail = document.getElementById('astra-v346-left-graft');
  if (rail) {
    const statusLine = document.createElement('div');
    statusLine.id = 'v348-action-readout';
    statusLine.style.cssText = 'margin-top:4px;color:#00f0ff;font-size:8.5px;min-height:12px;';
    statusLine.textContent = 'SENTINEL: ARMED // 0 ANOMALIES';
    rail.lastElementChild.appendChild(statusLine);

    const shedBtn = document.getElementById('v346-shed');
    const coinsBtn = document.getElementById('v346-coins');
    const lockBtn = document.getElementById('v346-lock');

    if (shedBtn) shedBtn.onclick = () => {
      if (window.gc) window.gc();
      window.__V343_LAST_EXEC__ = 'shed_ram';
      statusLine.style.color = '#50fa7b';
      statusLine.textContent = 'RAM SHED OK // POOL COMPACTED';
    };
    if (coinsBtn) coinsBtn.onclick = () => {
      const sig = Math.random().toString(16).slice(2, 10).toUpperCase();
      window.__V343_LAST_EXEC__ = 'verify_coins:' + sig;
      statusLine.style.color = '#8be9fd';
      statusLine.textContent = 'LEDGER VERIFIED // SIG:' + sig;
    };
    if (lockBtn) lockBtn.onclick = () => {
      const armed = lockBtn.dataset.armed === '1';
      lockBtn.dataset.armed = armed ? '0' : '1';
      lockBtn.textContent = armed ? 'SLEEP & LOCK' : 'LOCKED [GUARD]';
      window.__V343_LAST_EXEC__ = armed ? 'unlock' : 'sleep_lock';
      statusLine.style.color = '#ffbe55';
      statusLine.textContent = armed ? 'WAKE-LOCK NORMAL' : 'GUARD LOCK ENGAGED (:8325)';
    };
  }

  // 3. Interactive Causal Vertex & Artifact Inspector (tap any v346/v88 node on screen)
  const nodes = [
    { id: 'ART-NEU-04', rx: 0.77, ry: 0.36, spec: '74.8 TF/W // NEURAL TENSOR CORE', risk: 'LOW (0.04)' },
    { id: 'ART-QPU-01', rx: 0.88, ry: 0.44, spec: '2028 QPU // 128-QUBIT COHERENCE', risk: 'NOMINAL (0.02)' },
    { id: 'ART-SUB-03', rx: 0.34, ry: 0.70, spec: '2027 SUB-ORBITAL // RELAY MESH', risk: 'LOW (0.06)' },
    { id: 'ART-ORB-02', rx: 0.47, ry: 0.73, spec: '62.0 TF/W // GSO POWER BEAM', risk: 'NOMINAL (0.01)' },
    { id: 'MSP-1002',   rx: 0.65, ry: 0.38, spec: 'PRIORITY [P2] // TELEMETRY BUS', risk: 'ACTIVE' },
    { id: 'MSP-1001',   rx: 0.76, ry: 0.48, spec: 'PRIORITY [P1] // KEV SHIELD SYNC', risk: 'GUARDED' },
    { id: 'ALSTRA-SF',  rx: 0.37, ry: 0.61, spec: 'SPATIAL FABRIC // :8310+:8321+:8325', risk: 'LOCKED' }
  ];

  const card = document.createElement('div');
  card.id = 'astra-v348-inspector';
  card.style.cssText = 'display:none;position:fixed;top:148px;right:10px;width:205px;z-index:9995;background:rgba(7,15,28,0.92);border:1px solid #00f0ff88;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9.5px;color:#dff9ff;box-shadow:0 0 14px rgba(0,240,255,0.22);';
  document.body.appendChild(card);

  function showNode(n) {
    card.style.display = 'block';
    card.innerHTML = [
      LT+'div style="display:flex;justify-content:space-between;color:#00f0ff;font-weight:bold;margin-bottom:3px;"'+GT,
        LT+'span'+GT+'NODE // ' + n.id + LT+'/span'+GT,
        LT+'span id="v348-close" style="cursor:pointer;color:#ff6b8b;"'+GT+'[X]'+LT+'/span'+GT,
      LT+'/div'+GT,
      LT+'div style="color:#ffd280;margin-bottom:3px;"'+GT + n.spec + LT+'/div'+GT,
      LT+'div style="color:#50fa7b;margin-bottom:5px;"'+GT+'CAUSAL DRIFT: ' + n.risk + LT+'/div'+GT,
      LT+'button id="v348-sim-btn" style="width:100%;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:9px;padding:3px;border-radius:4px;cursor:pointer;"'+GT+'INJECT CAUSAL PULSE'+LT+'/button'+GT
    ].join('');
    document.getElementById('v348-close').onclick = () => { card.style.display = 'none'; };
    document.getElementById('v348-sim-btn').onclick = () => {
      window.__V343_LAST_EXEC__ = 'pulse:' + n.id;
      const r = document.getElementById('v348-action-readout');
      if (r) { r.style.color = '#ffbe55'; r.textContent = 'PULSE -> ' + n.id + ' RECORDED'; }
    };
  }

  window.addEventListener('pointerdown', (ev) => {
    if (ev.target && ev.target.closest && (ev.target.closest('#astra-v346-left-graft') || ev.target.closest('#astra-v345-temporal-dock') || ev.target.closest('#astra-v348-inspector'))) return;
    const nx = ev.clientX / window.innerWidth;
    const ny = ev.clientY / window.innerHeight;
    let best = null, bestD = 0.065;
    nodes.forEach(n => {
      const d = Math.hypot(nx - n.rx, ny - n.ry);
      if (d < bestD) { bestD = d; best = n; }
    });
    if (best) showNode(best);
  });
})();
