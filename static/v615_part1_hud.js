window.__ASTRA_V615__ = {
  view: 'HALL',
  pipeline: 'AE_ENC_DEC',
  storagePB: 22.8,
  gridFailoverSec: 0,
  dieselOnline: 0,
  bbuPct: 100.0,
  intakeC: 18.8,
  mpoeUp: 4,
  rdsNodes: 2400,
  pulseSpeed: 1.6,
  reconMse: 0.0014,
  ratio: '256:1',
  renders: {}
};

(function initV615Hud() {
  const dc = window.__ASTRA_V615__;
  const renderMap = {
    HALL: '/static/renders/dc_hall.jpg',
    AERIAL: '/static/renders/dc_aerial.jpg',
    RACK: '/static/renders/rack_h100.jpg',
    FIBER: '/static/renders/fiber_mpoe.jpg',
    RDS: '/static/renders/dc_hall.jpg'
  };
  Object.keys(renderMap).forEach(k => {
    const im = new Image();
    im.onload = () => { dc.renders[k] = im; };
    im.src = renderMap[k] + '?v=615';
  });

  async function sync8330(mode) {
    dc.pulseSpeed = 4.8;
    try {
      const r = await fetch('http://localhost:8330/api/v547/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode || dc.pipeline })
      });
      const d = await r.json();
      if (d && d.recon_mse !== undefined) {
        dc.reconMse = d.recon_mse;
        dc.ratio = d.compression_ratio || dc.ratio;
      }
    } catch (e) {}
    setTimeout(() => { dc.pulseSpeed = dc.gridFailoverSec > 0 ? 4.2 : 1.6; }, 1200);
  }
  window.__SYNC_8330__ = sync8330;

  setInterval(() => {
    if (dc.gridFailoverSec > 0) {
      dc.gridFailoverSec--;
      dc.bbuPct = Math.max(84.0, +(dc.bbuPct - 0.16).toFixed(1));
      dc.dieselOnline = Math.min(20, Math.ceil((90 - dc.gridFailoverSec) / 4.5));
      dc.pulseSpeed = 4.2;
    } else {
      dc.bbuPct = Math.min(100.0, +(dc.bbuPct + 0.2).toFixed(1));
      dc.dieselOnline = 0;
    }
  }, 1000);

  const root = document.getElementById('hud-layer') || document.body;
  root.innerHTML = '';
  const box = 'background:rgba(3,12,20,0.86);border:1px solid #00f5d466;border-radius:4px;padding:6px 8px;font-family:Calibri,monospace;font-size:10px;line-height:1.35;color:#9efeff;';

  const tl = document.createElement('div');
  tl.style.cssText = 'position:fixed;top:8px;left:8px;width:47%;' + box;
  const tr = document.createElement('div');
  tr.style.cssText = 'position:fixed;top:8px;right:8px;width:47%;' + box;
  const ml = document.createElement('div');
  ml.style.cssText = 'position:fixed;top:92px;left:8px;width:47%;' + box;
  const mr = document.createElement('div');
  mr.style.cssText = 'position:fixed;top:92px;right:8px;width:47%;' + box;
  root.appendChild(tl);
  root.appendChild(tr);
  root.appendChild(ml);
  root.appendChild(mr);

  setInterval(() => {
    tl.innerHTML = '<b style="color:#00f5d4;">AI PIPELINE // ' + dc.pipeline + '</b><br>ENC(24PB UNLABELED) &rarr; Z(' + dc.ratio + ') &rarr; DEC<br>MSE: <b style="color:#ffbe0b;">' + dc.reconMse + '</b> | DIFFUSION + TRANSFORMER';
    tr.innerHTML = '<b style="color:#00f5d4;">16x H100 RACK + 1.6Tb/1TB SW</b><br>COMPUTE TRAY + I/O TRAY | NVLINK MESH<br>STORAGE: <b style="color:#ffbe0b;">' + dc.storagePB + ' / 24.0 PB</b> REDUNDANT';
    const pwr = dc.gridFailoverSec > 0 ? '<b style="color:#ff70a6;">90s CUTOVER (' + dc.gridFailoverSec + 's) GEN ' + dc.dieselOnline + '/20</b>' : 'SOLAR + GRID | 20x DIESEL STANDBY (90s)';
    ml.innerHTML = '<b style="color:#ffbe0b;">POWER + HONEYCOMB COOLING</b><br>' + pwr + ' | BBU: ' + dc.bbuPct + '%<br>INTAKE LOUVERS &rarr; H2O HONEYCOMB (' + dc.intakeC + '&deg;C)';
    mr.innerHTML = '<b style="color:#38bdf8;">3,000-STRAND FIBER + RDS POD</b><br>MPOE: <b>' + dc.mpoeUp + '/4 REDUNDANT</b> | BDF TRUNK<br>RDS POD: <b>' + dc.rdsNodes + ' NODES</b> (MAX kW/m&sup2;)';
  }, 300);
})();
