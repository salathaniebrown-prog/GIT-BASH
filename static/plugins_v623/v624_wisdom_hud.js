(function () {
  if (window.__V624_WISDOM__) return;
  window.__V624_WISDOM__ = true;

  function mountWisdomRow() {
    const dock = document.getElementById('v623-4pillar-dock');
    if (!dock || document.getElementById('v624-wisdom-line')) return;

    const line = document.createElement('div');
    line.id = 'v624-wisdom-line';
    line.style.cssText = 'color:#7ef9ff;font-size:10px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'WISDOM GOVERNOR [EPISTEMIC RESTRAINT]: CALIBRATING CONF_BOUND...';

    const btn = document.createElement('button');
    btn.textContent = 'RUN PREFLIGHT GATE';
    btn.style.cssText = 'background:#002b36;color:#7ef9ff;border:1px solid #7ef9ff;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(w) {
      if (!w) return;
      const safe = w.verdict === 'PROCEED_VERIFIED';
      line.style.color = safe ? '#76ff03' : '#ffcf66';
      line.textContent = 'WISDOM GOVERNOR [' + w.verdict + '] | CONF:' + w.conf_bound + ' | HORIZON RISK:' + w.horizon_risk + ' | ' + w.restraint;
    }

    btn.onclick = function () {
      btn.textContent = 'EVALUATING...';
      fetch('http://localhost:8335/api/v624/wisdom_gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'PREFLIGHT_BATCH_AND_15GW_CHECK' })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.wisdom_governor) render(d.wisdom_governor);
          btn.textContent = 'GATE SEALED (' + ((d.wisdom_governor || {}).sha || 'WAL') + ')';
          setTimeout(function () { btn.textContent = 'RUN PREFLIGHT GATE'; }, 2500);
        })
        .catch(function () { btn.textContent = 'RUN PREFLIGHT GATE'; });
    };

    const hdr = dock.querySelector('div:first-child');
    if (hdr) hdr.appendChild(btn);
    dock.appendChild(line);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.wisdom_governor) render(d.wisdom_governor); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountWisdomRow, 1000);
})();
