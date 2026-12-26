(function () {
  if (window.__V619_DECK__) return;
  window.__V619_DECK__ = true;

  const bar = document.createElement('div');
  bar.id = 'v619-port-deck';
  bar.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);width:min(95vw,720px);background:rgba(4,14,22,0.95);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:999999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const status = document.createElement('span');
  status.style.color = '#76ff03';
  status.textContent = 'PORTS: 8321:ONLINE | SYNCING 8330/8335/8310/8090...';

  const grp = document.createElement('span');
  grp.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:5px;';

  function mkBtn(lbl, clsColor, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002b36;color:' + clsColor + ';border:1px solid ' + clsColor + ';border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function renderPorts(p) {
    if (!p) return;
    status.textContent = Object.entries(p).map(function (kv) { return kv[0] + ':' + kv[1]; }).join(' | ');
  }

  const pushBtn = mkBtn('PUSH ALL PORTS', '#76ff03', function () {
    pushBtn.textContent = 'PUSHING...';
    fetch('http://localhost:8335/api/v619/push_ports', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ports) renderPorts(d.ports);
        pushBtn.textContent = 'ALL PORTS LIVE';
        setTimeout(function () { pushBtn.textContent = 'PUSH ALL PORTS'; }, 2500);
      })
      .catch(function () { pushBtn.textContent = 'PUSH ALL PORTS'; });
  });

  const wfBtn = mkBtn('RUN FULL WORKFLOW', '#00ffd5', function () {
    wfBtn.textContent = 'EXECUTING...';
    Promise.all([
      fetch('http://localhost:8335/api/v589/run_batch_now', { method: 'POST' }).catch(function () {}),
      fetch('http://localhost:8335/api/v607/wam_control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: true })
      }).catch(function () {}),
      fetch('http://localhost:8330/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'v619: full datacenter workflow & port seal' })
      }).catch(function () {})
    ]).then(function () {
      wfBtn.textContent = 'WORKFLOW SEALED';
      setTimeout(function () { wfBtn.textContent = 'RUN FULL WORKFLOW'; }, 2500);
    });
  });

  grp.appendChild(pushBtn);
  grp.appendChild(wfBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  document.body.appendChild(bar);

  function poll() {
    fetch('http://localhost:8335/api/v619/push_ports', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ports) renderPorts(d.ports); })
      .catch(function () {});
  }

  poll();
  setInterval(poll, 8000);
})();
