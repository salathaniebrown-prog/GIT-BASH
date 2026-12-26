(function(){
  if (window.__ASTRA_V371__) return;
  window.__ASTRA_V371__ = true;

  // 1. Downscale oversized overlay 2D canvases to 0.75x resolution to slash mobile GPU RAM by ~45%
  function slimCanvases() {
    document.querySelectorAll('canvas').forEach(c => {
      if (c.style.pointerEvents === 'none' && c.width > 500) {
        c.width = Math.round(window.innerWidth * 0.75);
        c.height = Math.round(window.innerHeight * 0.75);
      }
    });
  }
  setTimeout(slimCanvases, 600);
  window.addEventListener('resize', slimCanvases);

  // 2. Persistent keepalive ping to prevent connection drops
  async function keepAlive() {
    const d = await fetch('/api/v371/heartbeat', { keepalive: true }).then(r => r.json()).catch(() => null);
    const pEl = document.getElementById('v370-ports');
    if (pEl && d && d.ok) {
      pEl.style.color = '#50fa7b';
      pEl.textContent = 'LINK: STRONG LOCK // 8310+8321+8325';
    }
  }
  keepAlive();
  setInterval(keepAlive, 4000);
})();