(function () {
  if (window.__V607_GMSL__) return;
  window.__V607_GMSL__ = true;

  const box = document.createElement('div');
  box.id = 'v607-gmsl-box';
  box.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);width:min(95vw,710px);background:rgba(4,14,22,0.96);border:1px solid #00ffd5;box-shadow:0 0 20px rgba(0,255,213,0.25);border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:999999;display:flex;flex-direction:column;gap:4px;';

  const l1 = document.createElement('div');
  l1.style.color = '#00ffd5';
  const l2 = document.createElement('div');
  l2.style.color = '#7ef9ff';
  const l3 = document.createElement('div');
  l3.style.color = '#76ff03';

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;';

  function postWam(payload) {
    fetch('http://localhost:8335/api/v607/wam_control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .then(render)
      .catch(function () {});
  }

  function mkBtn(lbl, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00bfa5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render(w) {
    if (!w) return;
    l1.textContent = 'ADI GMSL SERDES: ' + w.gmsl_link + ' (' + w.active_cams + ' CAMS | SYNC JITTER: ' + w.sync_jitter_ns + 'ns) [USB/ETH REPLACED]';
    l2.textContent = 'ADVANTECH EDGE: ' + w.edge_platform + ' [' + w.ai_sdk + '] -> ' + w.dc_uplink;
    l3.textContent = 'WORLD ACTION MODEL (WAM): ' + w.wam_mode + ' | GROUND CONF: ' + w.human_ground_conf + ' | LATENCY: ' + w.wam_latency_ms + 'ms | STEPS: ' + w.wam_steps;
  }

  row.appendChild(mkBtn('SWITCH EDGE (NVIDIA/INTEL/QCOM)', function () { postWam({ cycle: true }); }));
  row.appendChild(mkBtn('EXECUTE WAM AGENT STEP', function () { postWam({ step: true }); }));
  row.appendChild(mkBtn('HIDE GMSL/WAM', function () {
    const hid = l2.style.display === 'none';
    l2.style.display = hid ? 'block' : 'none';
    l3.style.display = hid ? 'block' : 'none';
    row.querySelectorAll('button')[2].textContent = hid ? 'HIDE GMSL/WAM' : 'SHOW GMSL/WAM';
  }));

  box.appendChild(l1);
  box.appendChild(l2);
  box.appendChild(l3);
  box.appendChild(row);
  document.body.appendChild(box);

  function poll() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.gmsl_wam) render(d.gmsl_wam); })
      .catch(function () {});
  }

  poll();
  setInterval(poll, 1500);
})();
