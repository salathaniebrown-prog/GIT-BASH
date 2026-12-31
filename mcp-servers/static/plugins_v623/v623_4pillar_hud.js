(function () {
  if (window.__V623_HUD__) return;
  window.__V623_HUD__ = true;

  const dock = document.createElement('div');
  dock.id = 'v623-4pillar-dock';
  dock.style.cssText = 'position:fixed;bottom:48px;left:50%;transform:translateX(-50%);width:min(96vw,740px);background:rgba(4,14,22,0.95);border:1px solid #00ffd5;border-radius:6px;padding:6px 9px;font-family:monospace;font-size:10px;color:#d6fff7;z-index:999999;display:flex;flex-direction:column;gap:4px;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';
  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'v623 4-PILLAR SUITE // DC + SERVERS + ROBOTICS + CRYPTO/x402';

  const syncBtn = document.createElement('button');
  syncBtn.textContent = 'SYNC ALL 4 PILLARS';
  syncBtn.style.cssText = 'background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

  const stats = document.createElement('div');
  stats.style.cssText = 'color:#9be7ff;line-height:1.3;';
  stats.textContent = 'P1 DC: PUE 1.08 WUE 0.00 | P2 SRV: 4.82M IOPS + MI350P | P3 ROBO: RealSense+GMSL3 | P4 CRYPTO: x402 + PQC';

  function render(p) {
    if (!p) return;
    stats.textContent = 'P1 DC [PUE ' + p.pue + ' | WUE 0.00] | P2 SRV [' + p.nvme_iops_m + 'M IOPS | ' + p.mi350p_bw_tbs + 'TB/s] | P3 ROBO [GMSL3 ' + p.gmsl3_gbps + 'Gbps | WAM #' + p.wam_cycles + '] | P4 CRYPTO [x402:' + p.x402_tx + ' | MERKLE:' + p.merkle_root + ']';
  }

  syncBtn.onclick = function () {
    syncBtn.textContent = 'SYNCING...';
    fetch('http://localhost:8335/api/v623/upgrade_all', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.pillars_v623) render(d.pillars_v623);
        syncBtn.textContent = '4 PILLARS SYNCED';
        setTimeout(function () { syncBtn.textContent = 'SYNC ALL 4 PILLARS'; }, 2000);
      })
      .catch(function () { syncBtn.textContent = 'SYNC ALL 4 PILLARS'; });
  };

  hdr.appendChild(title);
  hdr.appendChild(syncBtn);
  dock.appendChild(hdr);
  dock.appendChild(stats);
  document.body.appendChild(dock);

  setInterval(function () {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.pillars_v623) render(d.pillars_v623); })
      .catch(function () {});
  }, 2500);
})();
