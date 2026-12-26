(function () {
  if (window.__V583_KERNEL__) return;
  window.__V583_KERNEL__ = true;

  const bar = document.createElement('div');
  bar.id = 'v583-kernel-bar';
  bar.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const txt = document.createElement('span');
  txt.textContent = 'KERNEL RUNTIME: SYNCING REAL /proc/meminfo + PORTS...';

  const sealBtn = document.createElement('button');
  sealBtn.textContent = 'WAL CHECKPOINT + GIT SEAL';
  sealBtn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
  sealBtn.onclick = function () {
    fetch('http://localhost:8335/', { method: 'POST' }).catch(() => {});
  };

  bar.appendChild(txt);
  bar.appendChild(sealBtn);
  document.body.appendChild(bar);

  function pollKernel() {
    fetch('http://localhost:8335/')
      .then(r => r.json())
      .then(d => {
        const p = d.ports || {};
        const portStr = '8321:' + (p['8321'] || '?') + ' 8310:' + (p['8310'] || '?') + ' 8330:' + (p['8330'] || '?');
        txt.textContent = 'REAL KERNEL [' + d.governor + '] | RAM:' + d.free_mb + 'MB | TEMP:' + d.temp_c + 'C | WAL STEP:' + d.train_step + ' (LOSS:' + d.train_loss + ') | ' + portStr;
        bar.style.borderColor = d.governor === 'NOMINAL_TRAIN' ? '#00ffd5' : '#ffaa00';
      })
      .catch(() => {});
  }

  pollKernel();
  setInterval(pollKernel, 2000);
})();
