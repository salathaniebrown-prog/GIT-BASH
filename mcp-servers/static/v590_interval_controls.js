(function () {
  if (window.__V590_IV__) return;
  window.__V590_IV__ = true;

  function mountControls() {
    const bar = document.getElementById('v589-day-bar');
    if (!bar || document.getElementById('v590-iv-group')) return;

    const grp = document.createElement('span');
    grp.id = 'v590-iv-group';
    grp.style.cssText = 'display:inline-flex;gap:4px;align-items:center;';

    Array.of(5, 15, 30).forEach(function (mins) {
      const b = document.createElement('button');
      b.textContent = mins + 'm';
      b.style.cssText = 'background:#002633;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer;';
      b.onclick = function () {
        fetch('http://localhost:8335/api/v590/batch_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ interval_min: mins })
        }).catch(function () {});
      };
      grp.appendChild(b);
    });

    const dirBtn = document.createElement('button');
    dirBtn.textContent = 'SET DATASET DIR';
    dirBtn.style.cssText = 'background:#002633;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer;';
    dirBtn.onclick = function () {
      const folder = window.prompt('Enter local dataset directory path:', '~/projects/GIT-BASH/datasets');
      if (folder && folder.trim()) {
        fetch('http://localhost:8335/api/v590/batch_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataset_dir: folder.trim() })
        }).catch(function () {});
      }
    };
    grp.appendChild(dirBtn);
    bar.appendChild(grp);
  }

  setTimeout(mountControls, 1000);
})();
