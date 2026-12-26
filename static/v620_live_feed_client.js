(function () {
  if (window.__V620_FEED__) return;
  window.__V620_FEED__ = true;

  let es = null;
  let ticks = 0;

  const pill = document.createElement('div');
  pill.id = 'v620-feed-pill';
  pill.style.cssText = 'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);width:min(95vw,720px);background:rgba(4,16,24,0.96);border:1px solid #76ff03;border-radius:6px;padding:5px 10px;font-family:monospace;font-size:10.5px;color:#76ff03;z-index:999999;display:flex;justify-content:space-between;align-items:center;gap:6px;';
  pill.textContent = 'LIVE FEED [SSE :8335]: OPENING PERSISTENT STREAM...';
  document.body.appendChild(pill);

  function holdScreenWake() {
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').catch(function () {});
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      holdScreenWake();
      if (!es || es.readyState === 2) connectFeed();
    }
  });

  function connectFeed() {
    if (es) { try { es.close(); } catch (e) {} }
    es = new EventSource('http://localhost:8335/api/v620/stream');
    es.onmessage = function (ev) {
      ticks += 1;
      try {
        const d = JSON.parse(ev.data);
        const gw = (d.hybrid_15gw || {}).active_draw_gw || 11.4;
        const disk = (d.disk_guard || {}).disk_used_pct || 0;
        pill.style.borderColor = '#76ff03';
        pill.style.color = '#76ff03';
        pill.textContent = 'LIVE FEED [OPEN // TICK #' + ticks + '] | RAM:' + d.free_mb + 'MB | TEMP:' + d.temp_c + 'C | 15GW:' + gw + 'GW | DISK:' + disk + '% | WAL:' + d.train_step;
      } catch (e) {}
    };
    es.onerror = function () {
      pill.style.borderColor = '#ffaa00';
      pill.style.color = '#ffcf66';
      pill.textContent = 'LIVE FEED: RECONNECTING TO :8335 + PUSHING PORTS...';
      fetch('http://localhost:8335/api/v619/push_ports', { method: 'POST' }).catch(function () {});
      setTimeout(connectFeed, 3000);
    };
  }

  holdScreenWake();
  connectFeed();
})();
