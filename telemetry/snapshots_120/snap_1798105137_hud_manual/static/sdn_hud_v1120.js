(function () {
  function mountSDNRow() {
    const old = document.getElementById('v1120-sdn-row');
    if (old) old.remove();
    const dock = document.getElementById('v1102-dc-row')?.parentElement || document.body;
    const row = document.createElement('div');
    row.id = 'v1120-sdn-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(255,179,0,0.4);font-family:monospace;font-size:10px;color:#ffd54f;';

    const info = document.createElement('span');
    info.textContent = 'v1122 SDN ZERO-TRUST [SHADOW_MODELING]: NSX-DFW + CISCO-ACI SGTs...';

    const btns = document.createElement('span');
    btns.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:5px;align-items:center;';

    const togBtn = document.createElement('button');
    togBtn.textContent = 'TOGGLE SHADOW/ENFORCE';
    togBtn.style.cssText = 'background:#332200;color:#ffd54f;border:1px solid #ffb300;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    const expBtn = document.createElement('button');
    expBtn.textContent = 'EXPORT SDN BUNDLE';
    expBtn.style.cssText = 'background:#002b36;color:#4dd0e1;border:1px solid #4dd0e1;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(sdn) {
      if (!sdn) return;
      info.textContent = 'v1122 SDN [' + sdn.enforcement_mode + ' | NSX-DFW:' + sdn.nsx_dfw_rule_count + ' | ACI-SGT:' + sdn.aci_epg_sgt_count + ' | SHADOW:' + sdn.shadow_would_drop + ' | DROPS:' + sdn.enforced_drops + '] #' + sdn.sdn_policy_sha256;
    }

    togBtn.onclick = function () {
      fetch('http://localhost:8335/api/v1120/sdn_toggle', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.sdn_microseg_v1120) render(d.sdn_microseg_v1120); });
    };

    expBtn.onclick = function () {
      expBtn.textContent = 'EXPORTING...';
      fetch('http://localhost:8335/api/v1122/sdn_bundle')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          const payload = JSON.stringify(d.sdn_bundle_v1122 || {}, null, 2);
          const blob = new Blob(Array.of(payload), { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'astra_sdn_nsx_aci_bundle.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          expBtn.textContent = 'EXPORTED!';
          setTimeout(function () { expBtn.textContent = 'EXPORT SDN BUNDLE'; }, 2200);
        })
        .catch(function () { expBtn.textContent = 'EXPORT SDN BUNDLE'; });
    };

    btns.appendChild(togBtn);
    btns.appendChild(expBtn);
    row.appendChild(info);
    row.appendChild(btns);
    dock.appendChild(row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.sdn_microseg_v1120) render(d.sdn_microseg_v1120); })
        .catch(function () {});
    }, 3000);
  }
  setTimeout(mountSDNRow, 1400);
})();
