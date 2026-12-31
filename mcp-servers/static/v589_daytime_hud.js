(function () {
  if (window.__V589_DAY__) return;
  window.__V589_DAY__ = true;

  const bar = document.createElement('div');
  bar.id = 'v589-day-bar';
  bar.style.cssText = 'position:fixed;bottom:140px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,18,28,0.95);border:1px solid #00e5ff;border-radius:6px;padding:5px 10px;font-family:monospace;font-size:10.5px;color:#ccf7ff;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const lbl = document.createElement('span');
  lbl.textContent = 'DAY SCHEDULER [08:00-22:00 // 15m]: SYNCING...';

  const btn = document.createElement('button');
  btn.textContent = 'RUN BATCH NOW';
  btn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
  btn.onclick = function () {
    btn.textContent = 'RUNNING...';
    fetch('http://localhost:8335/api/v589/run_batch_now', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function () { btn.textContent = 'RUN BATCH NOW'; update(); })
      .catch(function () { btn.textContent = 'RUN BATCH NOW'; });
  };

  bar.appendChild(lbl);
  bar.appendChild(btn);
  document.body.appendChild(bar);

  function update() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const b = d.day_batch || {};
        lbl.textContent = 'DAY BATCH [08:00-22:00 | 15m]: ' + (b.batches_done || 0) + ' DONE | LAST: ' + (b.last_job || 'READY') + ' @ ' + (b.last_run || 'PENDING');
      })
      .catch(function () {});
  }

  update();
  setInterval(update, 4000);
})();
