(function(){
  if (window.__ASTRA_SOV_STRIP) return;
  window.__ASTRA_SOV_STRIP = true;
  const bar = document.createElement('div');
  bar.id = 'astra-sovereign-strip';
  bar.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;display:flex;gap:8px;background:rgba(2,10,16,0.92);border:1px solid #55efc4;border-top:none;padding:3px 10px;font-family:monospace;font-size:10px;border-radius:0 0 4px 4px;';
  document.body.appendChild(bar);

  async function refreshStrip(){
    try {
      const r = await fetch('http://localhost:8355/api/ram/heal');
      const d = await r.json();
      const eps = d.endpoints || {};
      const ram = d.ram || {};
      const solid = Object.values(eps).filter(v => v === 'ROCK_SOLID').length;
      const total = Object.keys(eps).length || 8;
      const epHtml = Object.keys(eps).map(k => {
        const ok = eps[k] === 'ROCK_SOLID';
        return '<span style="color:' + (ok ? '#55efc4' : '#ffeaa7') + ';">' + k + ':' + (ok ? '200' : 'HEAL') + '</span>';
      }).join('<span style="color:#164e63;">|</span>');
      bar.innerHTML = '<span style="color:#00f0ff;font-weight:bold;">ENDPOINTS ' + solid + '/' + total + '</span>'
        + '<span style="color:#164e63;">|</span>'
        + '<span style="color:#7ef9a9;">FREE RAM: ' + (ram.free_mb || 0) + 'MB</span>'
        + '<span style="color:#164e63;">|</span>' + epHtml;
    } catch(e) {}
  }
  refreshStrip();
  setInterval(refreshStrip, 3000);
})();
