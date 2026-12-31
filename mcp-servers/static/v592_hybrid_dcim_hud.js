(function () {
  if (window.__V592_DCIM__) return;
  window.__V592_DCIM__ = true;

  const box = document.createElement('div');
  box.id = 'v592-dcim-box';
  box.style.cssText = 'position:fixed;top:148px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,15,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:99998;display:flex;flex-direction:column;gap:5px;';

  const line1 = document.createElement('div');
  line1.style.color = '#00ffd5';
  const line2 = document.createElement('div');
  line2.style.color = '#9be7ff';
  const line3 = document.createElement('div');
  line3.style.color = '#76ff03';

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function postHybrid(payload) {
    fetch('http://localhost:8335/api/v592/hybrid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .then(render)
      .catch(function () {});
  }

  function mkBtn(lbl, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00bfa5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render(h) {
    if (!h) return;
    line1.textContent = '15-GW PIPELINE: ' + h.active_draw_gw + ' / ' + h.pipeline_gw + ' GW | SDN DIRECT CONNECT: ' + h.direct_connect + ' (' + h.sdn_rtt_ms + 'ms RTT)';
    line2.textContent = 'HYPERVISORS: TYPE-1 KVM=' + h.type1_kvm_vms + ' | TYPE-2 SANDBOX=' + h.type2_sandbox_vms + ' | SYNC: ' + h.sync_mode + ' (' + h.sync_lag_ms + 'ms | #' + h.replicated_commits + ')';
    line3.textContent = 'LVM/RAID POOL: ' + h.raid_level + ' -> ' + h.lvm_vg + ' -> /mnt/astra_train | /mnt/astra_infer | /mnt/astra_wal';
  }

  row.appendChild(mkBtn('+8 TYPE-1 KVM', function () { postHybrid({ action: 'PROVISION_VM', type1_delta: 8 }); }));
  row.appendChild(mkBtn('+8 TYPE-2 VM', function () { postHybrid({ action: 'PROVISION_VM', type2_delta: 8 }); }));
  row.appendChild(mkBtn('ACTIVE-ACTIVE SYNC', function () { postHybrid({ action: 'ACTIVE_SYNC' }); }));
  row.appendChild(mkBtn('HIDE DCIM', function () {
    const hidden = line2.style.display === 'none';
    line2.style.display = hidden ? 'block' : 'none';
    line3.style.display = hidden ? 'block' : 'none';
    row.querySelectorAll('button')[3].textContent = hidden ? 'HIDE DCIM' : 'SHOW DCIM';
  }));

  box.appendChild(line1);
  box.appendChild(line2);
  box.appendChild(line3);
  box.appendChild(row);
  document.body.appendChild(box);

  function poll() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.hybrid_15gw) render(d.hybrid_15gw); })
      .catch(function () {});
  }

  poll();
  setInterval(poll, 3000);
})();
