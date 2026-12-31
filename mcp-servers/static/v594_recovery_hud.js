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
