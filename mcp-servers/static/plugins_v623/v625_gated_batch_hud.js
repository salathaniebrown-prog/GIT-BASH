(function () {
  if (window.__V625_GATED_BATCH__) return;
  window.__V625_GATED_BATCH__ = true;

  function mountGatedBatchRow() {
    const dock = document.getElementById('v623-4pillar-dock');
    if (!dock || document.getElementById('v625-batch-line')) return;

    const line = document.createElement('div');
    line.id = 'v625-batch-line';
    line.style.cssText = 'color:#00ffd5;font-size:10px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'WISDOM-GATED BATCHES: SYNCING PREFLIGHT STATE...';

    const btn = document.createElement('button');
    btn.textContent = 'RUN WISDOM-GATED BATCH';
    btn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(b) {
      if (!b) return;
      const deferred = String(b.last_job || '').includes('DEFERRED');
      line.style.color = deferred ? '#ffcf66' : '#00ffd5';
      line.textContent = 'GATED BATCHES: ' + (b.batches_done || 0) + ' DONE (' + Math.round((b.bytes_trained || 0) / 1024) + ' KB) | ' + (b.last_job || 'READY') + ' @ ' + (b.last_run || 'PENDING');
    }

    btn.onclick = function () {
      btn.textContent = 'CHECKING WISDOM GATE...';
      fetch('http://localhost:8335/api/v625/gated_batch', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.batch_state) render(d.batch_state);
          btn.textContent = (d && d.decision === 'EXECUTED_VERIFIED') ? 'BATCH EXECUTED OK' : 'DEFERRED (LOW CONF)';
          setTimeout(function () { btn.textContent = 'RUN WISDOM-GATED BATCH'; }, 2500);
        })
        .catch(function () { btn.textContent = 'RUN WISDOM-GATED BATCH'; });
    };

    const hdr = dock.querySelector('div:first-child');
    if (hdr) hdr.appendChild(btn);
    dock.appendChild(line);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.wisdom_gated_batch) render(d.wisdom_gated_batch); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountGatedBatchRow, 1100);
})();
