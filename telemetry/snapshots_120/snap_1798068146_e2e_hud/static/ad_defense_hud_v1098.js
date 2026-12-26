(function () {
  function mountAD() {
    const old = document.getElementById('v1098-ad-row');
    if (old) old.remove();
    const dock = document.getElementById('v1096-orbital-row')?.parentElement || document.body;
    const row = document.createElement('div');
    row.id = 'v1098-ad-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(0,255,170,0.35);font-family:monospace;font-size:10px;color:#00ffaa;';
    const info = document.createElement('span');
    info.textContent = 'v1099 AD + BH SHIELD: SYNCING...';
    const btn = document.createElement('button');
    btn.textContent = 'SEAL AD + BH';
    btn.style.cssText = 'background:#003322;color:#00ffaa;border:1px solid #00ffaa;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';
    function render(ad) {
      if (!ad) return;
      const bh = ad.bloodhound || { tier0_acl_paths: 0, dcsync_non_dc_aces: 0 };
      info.textContent = 'v1099 AD [' + ad.status + ' | gMSA ' + ad.gmsa_rotation_days + 'D | RC4:' + ad.rc4_anomalies + ' | BH-T0:' + bh.tier0_acl_paths + ' | DCSYNC:' + bh.dcsync_non_dc_aces + '] #' + ad.receipt_sha;
    }
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v1099/ad_sync', { method: 'POST' }).then(function (r) { return r.json(); }).then(function (d) { if (d && d.ad_defense_v1097) render(d.ad_defense_v1097); });
    };
    row.appendChild(info); row.appendChild(btn); dock.appendChild(row);
    setInterval(function () { fetch('http://localhost:8335/').then(function (r) { return r.json(); }).then(function (d) { if (d && d.ad_defense_v1097) render(d.ad_defense_v1097); }).catch(function () {}); }, 2500);
  }
  setTimeout(mountAD, 1100);
})();
