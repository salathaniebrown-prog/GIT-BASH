(function () {
  if (window.__V597_STRETCH__) return;
  window.__V597_STRETCH__ = true;

  function mountStretchBtn() {
    const box = document.getElementById('v592-dcim-box');
    if (!box || document.getElementById('v597-stretch-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v597-stretch-btn';
    btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)';
    btn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'STRETCHING ONLINE...';
      fetch('http://localhost:8335/api/v597/lvm_stretch', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.textContent = 'STRETCHED OK (' + (d.sha || 'WAL') + ')';
          setTimeout(function () { btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)'; }, 3500);
        })
        .catch(function () { btn.textContent = 'LIVE LVM ROOT STRETCH (100%->FREE)'; });
    };

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
  }

  setTimeout(mountStretchBtn, 1100);
})();
