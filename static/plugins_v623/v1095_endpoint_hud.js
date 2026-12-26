(function () {
  if (window.__V1095_SHIELD__) return;
  window.__V1095_SHIELD__ = true;

  function mountEndpointBar() {
    const dock = document.getElementById('v623-4pillar-dock') || document.body;
    if (document.getElementById('v1095-shield-row')) return;

    const row = document.createElement('div');
    row.id = 'v1095-shield-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.3);font-family:monospace;font-size:10px;color:#76ff03;';

    const info = document.createElement('span');
    info.textContent = 'v1095 ENDPOINT SHIELD: PROBING ALL PORTS + v1094 MERKLE...';

    const btn = document.createElement('button');
    btn.textContent = 'VERIFY ENDPOINTS';
    btn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(s) {
      if (!s) return;
      const ep = s.endpoints || {};
      const list = Object.entries(ep).map(function (kv) {
        return kv[0].split('_')[1] + ':' + (kv[1].status === 'SOLID_200' ? kv[1].ms + 'ms' : 'STBY');
      }).join(' | ');
      info.style.color = s.verdict === 'READY_FOR_ADDONS' ? '#76ff03' : '#ffcf66';
      info.textContent = 'v1095 [' + s.verdict + ' ' + s.healthy_count + '/' + s.total_endpoints + '] ' + list;
    }

    btn.onclick = function () {
      btn.textContent = 'AUDITING...';
      fetch('http://localhost:8335/api/v1095/verify_endpoints', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.endpoint_shield_v1095) render(d.endpoint_shield_v1095);
          btn.textContent = 'ENDPOINTS SOLID';
          setTimeout(function () { btn.textContent = 'VERIFY ENDPOINTS'; }, 2500);
        })
        .catch(function () { btn.textContent = 'VERIFY ENDPOINTS'; });
    };

    row.appendChild(info);
    row.appendChild(btn);
    dock.appendChild(row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.endpoint_shield_v1095) render(d.endpoint_shield_v1095); })
        .catch(function () {});
    }, 3000);
  }

  setTimeout(mountEndpointBar, 900);
})();
