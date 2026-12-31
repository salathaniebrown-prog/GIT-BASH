(function () {
  if (window.__V601_AR__) return;
  window.__V601_AR__ = true;

  function attachExportBtn() {
    const bar = document.getElementById('v600-ind-bar');
    if (!bar || document.getElementById('v601-export-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v601-export-btn';
    btn.textContent = 'EXPORT AR SCENE (.USDA)';
    btn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'GENERATING .USDA...';
      fetch('http://localhost:8335/api/v601/ar_export')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.usda) {
            const blob = new Blob([d.usda], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'astra_datacenter_twin.usda';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            btn.textContent = 'EXPORTED .USDA (' + d.bytes + ' B)';
          }
          setTimeout(function () { btn.textContent = 'EXPORT AR SCENE (.USDA)'; }, 3500);
        })
        .catch(function () { btn.textContent = 'EXPORT AR SCENE (.USDA)'; });
    };

    const row = bar.querySelector('div:last-child');
    if (row) row.appendChild(btn);
  }

  setTimeout(attachExportBtn, 900);
})();
