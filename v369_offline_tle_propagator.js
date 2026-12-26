(function(){
  if (window.__ASTRA_V369__) return;
  window.__ASTRA_V369__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let satIdx = 0;

  const nasaCard = document.getElementById('astra-v350-nasa-card');
  if (nasaCard) {
    const tleLine = document.createElement('div');
    tleLine.id = 'v369-tle-line';
    tleLine.style.cssText = 'color:#50fa7b;font-size:8px;margin-top:3px;cursor:pointer;';
    tleLine.textContent = 'TLE: ISS (25544) // EL +42.1° [AOS]';
    tleLine.onclick = () => { satIdx = (satIdx + 1) % 4; syncTle(); };
    nasaCard.appendChild(tleLine);
  }

  async function syncTle() {
    const d = await fetch('/api/v369/tle_offline').then(r => r.json()).catch(() => null);
    if (!d || !d.sats) return;
    const s = d.sats.at(satIdx % d.sats.length);
    const el = document.getElementById('v369-tle-line');
    if (el && s) {
      el.style.color = s.aos ? '#50fa7b' : '#8be9fd';
      el.textContent = 'TLE: ' + s.name + ' (' + s.norad + ') EL ' + s.el + '° ' + (s.aos ? '[AOS]' : '[LOS]');
    }
    if (window.ASTRA_BUS) window.ASTRA_BUS.tle = d.sats;
  }
  setTimeout(syncTle, 1200);
  setInterval(syncTle, 3000);
})();