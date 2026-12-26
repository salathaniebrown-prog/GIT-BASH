(function () {
  if (window.__V598_DISK__) return;
  window.__V598_DISK__ = true;

  function mountDiskGuardHud() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v598-disk-line')) return;

    const line = document.createElement('div');
    line.id = 'v598-disk-line';
    line.style.cssText = 'color:#00ffd5;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = 'DISK WATCHDOG (<85% WARN / 90% AUTO-STRETCH): SYNCING...';

    const btn = document.createElement('button');
    btn.textContent = 'TEST 92% FULL AUTO-STRETCH';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      btn.textContent = 'SIMULATING 92%...';
      fetch('http://localhost:8335/api/v598/disk_drill', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (dg) {
          renderDisk(dg);
          setTimeout(function () { btn.textContent = 'TEST 92% FULL AUTO-STRETCH'; }, 3000);
        })
        .catch(function () { btn.textContent = 'TEST 92% FULL AUTO-STRETCH'; });
    };

    function renderDisk(dg) {
      if (!dg) return;
      const alertMode = dg.disk_status !== 'DISK_NOMINAL';
      line.style.color = alertMode ? '#ffcf66' : '#00ffd5';
      line.textContent = 'DISK WATCHDOG: ' + dg.disk_used_pct + '% USED (' + dg.disk_free_gb + ' GB FREE) | ' + dg.disk_status + ' -> ' + dg.disk_action;
    }

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.disk_guard) renderDisk(d.disk_guard); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountDiskGuardHud, 1200);
})();
