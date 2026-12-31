(function () {
  if (window.__V593_SHED__) return;
  window.__V593_SHED__ = true;

  function mountShedControls() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v593-shed-line')) return;

    const line = document.createElement('div');
    line.id = 'v593-shed-line';
    line.style.cssText = 'color:#00ffd5;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'PHASE GATE: PHASE-0_NOMINAL | ALL_TIERS_FULL';

    const btn = document.createElement('button');
    btn.textContent = 'TEST 15-GW SPIKE';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v593/shed_test', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(updateLine)
        .catch(function () {});
    };

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'RESET 11.4 GW';
    resetBtn.style.cssText = 'background:#002b36;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    resetBtn.onclick = function () {
      fetch('http://localhost:8335/api/v592/hybrid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'PROVISION_VM', type1_delta: -48, type2_delta: 22 })
      }).catch(function () {});
    };

    function updateLine(h) {
      if (!h) return;
      const ph = h.shed_phase || 'PHASE-0_NOMINAL';
      const note = h.shed_note || 'ALL_TIERS_FULL';
      const hot = ph !== 'PHASE-0_NOMINAL';
      line.style.color = hot ? '#ffcf66' : '#00ffd5';
      box.style.borderColor = hot ? '#ffaa00' : '#00ffd5';
      line.textContent = 'PHASE GATE: ' + ph + ' (' + h.active_draw_gw + ' GW) | ' + note;
    }

    const row = box.querySelector('div:last-child');
    if (row) {
      row.appendChild(btn);
      row.appendChild(resetBtn);
    }
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.hybrid_15gw) updateLine(d.hybrid_15gw); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountShedControls, 900);
})();
