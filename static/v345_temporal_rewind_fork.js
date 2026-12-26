(function(){
  if (window.__ASTRA_V345__) return;
  window.__ASTRA_V345__ = true;

  const LT = String.fromCharCode(60);
  const GT = String.fromCharCode(62);
  let ring = [];
  let scrubbing = false;

  const dock = document.createElement('div');
  dock.id = 'astra-v345-temporal-dock';
  dock.style.cssText = 'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(8,14,26,0.92);border:1px solid #00f0ff66;border-radius:8px;padding:6px 14px;display:flex;align-items:center;gap:10px;font-family:monospace;font-size:11px;color:#dff9ff;box-shadow:0 0 18px rgba(0,240,255,0.18);';
  dock.innerHTML = [
    LT+'span style="color:#00f0ff;font-weight:bold;"'+GT+'v345 TEMPORAL'+LT+'/span'+GT,
    LT+'button id="v345-live-btn" style="background:#00f0ff22;border:1px solid #00f0ff;color:#00f0ff;padding:2px 7px;border-radius:4px;cursor:pointer;"'+GT+'LIVE'+LT+'/button'+GT,
    LT+'input id="v345-scrub" type="range" min="0" max="0" value="0" style="width:220px;accent-color:#00f0ff;cursor:pointer;"/'+GT,
    LT+'span id="v345-meta" style="min-width:155px;color:#8be9fd;"'+GT+'T-0.0s | 0 frames'+LT+'/span'+GT,
    LT+'button id="v345-fork-btn" style="background:#ff9f1c22;border:1px solid #ff9f1c;color:#ffbe55;padding:2px 8px;border-radius:4px;cursor:pointer;"'+GT+'FORK WORLD'+LT+'/button'+GT
  ].join('');
  document.body.appendChild(dock);

  const scrub = document.getElementById('v345-scrub');
  const meta = document.getElementById('v345-meta');
  const liveBtn = document.getElementById('v345-live-btn');
  const forkBtn = document.getElementById('v345-fork-btn');

  function captureFrame() {
    if (scrubbing) return;
    const pose = window.__UNITREE_TWIN_STATE__ || { joints: [], mode: 'H1/G1' };
    const snap = {
      ts: Number((Date.now() / 1000).toFixed(2)),
      world_id: window.__ASTRA_ACTIVE_WORLD__ || 'earth-gso',
      unitree_pose: pose,
      world_hash: String(document.querySelectorAll('canvas').length) + ':' + (window.__V343_NODE_COUNT__ || 0),
      sandbox_event: String(window.__V343_LAST_EXEC__ || 'idle').slice(0, 64)
    };
    ring.push(snap);
    if (ring.length > 600) ring.shift();
    scrub.max = Math.max(0, ring.length - 1);
    scrub.value = scrub.max;
    meta.textContent = 'LIVE | ' + ring.length + 'f | ' + snap.world_id;
    fetch('/api/v345/tick?data=' + encodeURIComponent(JSON.stringify(snap))).catch(()=>{});
  }

  scrub.addEventListener('input', () => {
    scrubbing = true;
    liveBtn.style.background = '#ff2a6d33';
    liveBtn.style.borderColor = '#ff2a6d';
    liveBtn.textContent = 'REPLAY';
    const f = ring[parseInt(scrub.value, 10)];
    if (!f) return;
    const dt = (f.ts - (Date.now() / 1000)).toFixed(1);
    meta.textContent = 'T' + dt + 's | ' + f.world_id + ' [' + f.sandbox_event + ']';
    window.dispatchEvent(new CustomEvent('astra:v345:replay', { detail: f }));
  });

  liveBtn.addEventListener('click', () => {
    scrubbing = false;
    liveBtn.style.background = '#00f0ff22';
    liveBtn.style.borderColor = '#00f0ff';
    liveBtn.textContent = 'LIVE';
    scrub.value = scrub.max;
  });

  forkBtn.addEventListener('click', async () => {
    const f = ring[parseInt(scrub.value, 10)];
    if (!f) return;
    const res = await fetch('/api/v345/fork?data=' + encodeURIComponent(JSON.stringify(f)))
      .then(r => r.json()).catch(() => null);
    if (res && res.fork_id) {
      window.__ASTRA_ACTIVE_WORLD__ = res.fork_id;
      meta.textContent = 'FORKED -> ' + res.fork_id;
      scrubbing = false;
      liveBtn.textContent = 'LIVE';
    }
  });

  setInterval(captureFrame, 1000);
})();
