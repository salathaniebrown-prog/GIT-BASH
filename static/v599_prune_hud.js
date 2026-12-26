(function () {
  if (window.__V599_PRUNE__) return;
  window.__V599_PRUNE__ = true;

  function mountPruneBtn() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v599-prune-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v599-prune-btn';
    btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)';
    btn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'PRUNING...';
      fetch('http://localhost:8335/api/v599/prune_now', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.textContent = 'PRUNED ' + (d.files_cleaned || 0) + 'F (' + (d.freed_kb || 0) + ' KB)';
          setTimeout(function () { btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)'; }, 3500);
        })
        .catch(function () { btn.textContent = 'PRUNE LOGS/BACKUPS (>88%)'; });
    };

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
  }

  setTimeout(mountPruneBtn, 1300);
})();
