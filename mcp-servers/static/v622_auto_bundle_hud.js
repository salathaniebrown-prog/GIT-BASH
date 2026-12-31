(function () {
  if (window.__V622_SNAP__) return;
  window.__V622_SNAP__ = true;

  function captureAndPush(mode, triggerDownload) {
    const cv = document.querySelector('canvas');
    let webp = '';
    try {
      if (cv) webp = cv.toDataURL('image/webp', 0.65);
    } catch (e) {}

    return fetch('http://localhost:8335/api/v622/snapshot_bundle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webp: webp, mode: mode })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const badge = document.getElementById('v622-auto-stat');
        if (badge && d) {
          badge.textContent = 'AUTO-BUNDLE [5m]: ' + (d.count || 1) + '/10 SAVED (' + (d.comp_kb || 0) + ' KB | SHA:' + (d.sha || 'WAL') + ')';
        }
        if (triggerDownload && d && d.bundle_json) {
          const blob = new Blob([d.bundle_json], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'astra_webp_usda_bundle_' + (d.ts || Date.now()) + '.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
        return d;
      })
      .catch(function () {});
  }

  function mountAutoSnapshotControls() {
    const shell = document.getElementById('v621-cockpit');
    if (!shell || document.getElementById('v622-auto-stat')) return;

    const foot = document.createElement('div');
    foot.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(0,255,213,0.25);';

    const stat = document.createElement('span');
    stat.id = 'v622-auto-stat';
    stat.style.cssText = 'color:#76ff03;font-size:10px;';
    stat.textContent = 'AUTO-BUNDLE [5m]: RUNNING INITIAL WEBP + .USDA SEAL...';

    const dlBtn = document.createElement('button');
    dlBtn.textContent = 'DOWNLOAD WEBP+.USDA BUNDLE';
    dlBtn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';
    dlBtn.onclick = function () {
      dlBtn.textContent = 'BUNDLING...';
      captureAndPush('MANUAL_DOWNLOAD', true).then(function () {
        dlBtn.textContent = 'DOWNLOADED OK';
        setTimeout(function () { dlBtn.textContent = 'DOWNLOAD WEBP+.USDA BUNDLE'; }, 2500);
      });
    };

    foot.appendChild(stat);
    foot.appendChild(dlBtn);
    shell.appendChild(foot);

    // Run immediately on load, then automatically every 5 minutes (300,000 ms)
    setTimeout(function () { captureAndPush('AUTO_BOOT', false); }, 2500);
    setInterval(function () { captureAndPush('AUTO_5M', false); }, 300000);
  }

  setTimeout(mountAutoSnapshotControls, 1100);
})();
