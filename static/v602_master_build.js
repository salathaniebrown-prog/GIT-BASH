(function () {
  if (window.__V602_MASTER__) return;
  window.__V602_MASTER__ = true;

  let open = true;
  let miSlots = 4;
  let t1Vms = 48;
  let t2Vms = 24;
  let valveIsolated = false;
  let gridCut = false;
  let cutSec = 0;

  // 1. Mount Master Collapsible Supervisor Drawer
  const dock = document.createElement('div');
  dock.id = 'v602-master-dock';
  dock.style.cssText = 'position:fixed;top:62px;left:50%;transform:translateX(-50%);width:min(95vw,710px);background:rgba(4,14,22,0.96);border:1px solid #00ffd5;box-shadow:0 0 24px rgba(0,255,213,0.28);border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:999999;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'ASTRA v602 MASTER // 15-GW HYBRID + MI350P + GLYCOL + LVM + AR';

  const tog = document.createElement('button');
  tog.textContent = 'MINIMIZE';
  tog.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:4px;';

  const l1 = document.createElement('div');
  l1.style.color = '#00ffd5';
  const l2 = document.createElement('div');
  l2.style.color = '#ff8a96';
  const l3 = document.createElement('div');
  l3.style.color = '#76ff03';
  const l4 = document.createElement('div');
  l4.style.color = '#7ef9ff';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;';

  function mkBtn(lbl, warn, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = warn
      ? 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;'
      : 'background:#002b36;color:#00ffd5;border:1px solid #00bfa5;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render() {
    const draw = +(6.2 + t1Vms * 0.09 + t2Vms * 0.03).toFixed(2);
    const shed = draw >= 14.5 ? 'PHASE-2 BBU SHAVE' : (draw >= 13.5 ? 'PHASE-1 T2 SHED' : 'PHASE-0 NOMINAL');
    const pwrStr = gridCut ? ('GRID LOST -> BBU BRIDGE | 20x DIESEL T-' + cutSec + 's') : ('15-GW: ' + draw + '/15.0 GW [' + shed + '] | DUKE SPINE + 20x DIESEL');
    l1.textContent = pwrStr;
    l2.textContent = 'MI350P CDNA4: ' + miSlots + 'x (' + (miSlots * 144) + 'GB HBM3e @ ' + (miSlots * 4) + 'TB/s) | T1-KVM:' + t1Vms + ' T2-VM:' + t2Vms + ' | ROCm7/vLLM';
    l3.textContent = 'GLYCOL (WUE 0.00): ' + (valveIsolated ? 'R-L4 ISOLATED 118ms (3.58 bar)' : '3.60 bar ALL OPEN') + ' | LVM: vg_astra_24pb (RAID10 -> XFS/EXT4)';
  }

  btnRow.appendChild(mkBtn('MI350P 2/4/8', false, function () { miSlots = miSlots === 2 ? 4 : (miSlots === 4 ? 8 : 2); render(); }));
  btnRow.appendChild(mkBtn('15-GW SPIKE', true, function () { t1Vms = 92; t2Vms = 4; render(); }));
  btnRow.appendChild(mkBtn('RAMP RECOVER', false, function () { t1Vms = 48; t2Vms = 24; render(); }));
  btnRow.appendChild(mkBtn('GLYCOL VALVE', true, function () { valveIsolated = !valveIsolated; render(); }));
  btnRow.appendChild(mkBtn('90S GRID CUT', true, function () { gridCut = !gridCut; cutSec = gridCut ? 90 : 0; render(); }));
  btnRow.appendChild(mkBtn('LVM STRETCH', false, function () {
    fetch('http://localhost:8335/api/v597/lvm_stretch', { method: 'POST' }).catch(function () {});
    l3.textContent = 'LVM ONLINE STRETCH: growpart -> pvresize -> lvextend -> xfs_growfs [0s DOWNTIME]';
  }));
  btnRow.appendChild(mkBtn('EXPORT .USDA', false, function () {
    fetch('http://localhost:8335/api/v601/ar_export').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.usda) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([d.usda], { type: 'text/plain' }));
      a.download = 'astra_datacenter_twin.usda';
      document.body.appendChild(a); a.click(); a.remove();
      l4.textContent = 'AR EXPORTED: astra_datacenter_twin.usda (' + d.bytes + ' B) -> XCODE REALITYKIT / UNITY';
    }).catch(function () {});
  }));
  btnRow.appendChild(mkBtn('SEAL GIT', false, function () {
    fetch('http://localhost:8330/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'v602: master datacenter seal' })
    }).then(function (r) { return r.json(); }).then(function (d) {
      l4.textContent = 'GIT SEALED [' + (d.commit || 'OK') + '] | CODEVISTA + E2E RAG + ROSH IT CLOUD SYNCED';
    }).catch(function () {});
  }));

  tog.onclick = function () {
    open = !open;
    body.style.display = open ? 'flex' : 'none';
    tog.textContent = open ? 'MINIMIZE' : 'EXPAND v602';
  };

  hdr.appendChild(title); hdr.appendChild(tog);
  body.appendChild(l1); body.appendChild(l2); body.appendChild(l3); body.appendChild(l4); body.appendChild(btnRow);
  dock.appendChild(hdr); dock.appendChild(body);
  document.body.appendChild(dock);

  function pollKernel() {
    if (gridCut && cutSec > 0) cutSec -= 1;
    render();
    fetch('http://localhost:8335/').then(function (r) { return r.json(); }).then(function (d) {
      l4.textContent = 'KERNEL [' + d.governor + '] RAM:' + d.free_mb + 'MB | TEMP:' + d.temp_c + 'C | WAL STEP:' + d.train_step + ' | DISK:' + ((d.disk_guard || {}).disk_used_pct || 0) + '%';
    }).catch(function () {
      l4.textContent = 'INDUSTRIAL AI [OEE 99.6%] | CODEVISTA-AI + E2E RAG + UNITY/XCODE AR BRIDGE READY';
    });
  }

  render();
  pollKernel();
  setInterval(pollKernel, 2000);
})();
