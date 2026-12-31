(function initV615Dock() {
  const dc = window.__ASTRA_V615__;
  const sync8330 = window.__SYNC_8330__ || function () {};
  const root = document.getElementById('hud-layer') || document.body;

  const dock = document.createElement('div');
  dock.style.cssText = 'position:fixed;bottom:8px;left:8px;right:8px;display:flex;flex-wrap:wrap;gap:4px;background:rgba(3,12,20,0.88);border:1px solid #00f5d466;border-radius:4px;padding:6px;';

  const views = Array.of('HALL', 'AERIAL', 'RACK', 'FIBER', 'RDS');
  const actions = Array.of(
    { t: 'CAM: HALL', fn: (b) => { dc.view = views.at((views.indexOf(dc.view) + 1) % views.length); b.textContent = 'CAM: ' + dc.view; } },
    { t: 'AE: ENC->DEC', fn: () => { dc.pipeline = 'AE_ENC_DEC'; sync8330('AE_ENCODE'); } },
    { t: 'DIFFUSION', fn: () => { dc.pipeline = 'DIFFUSION'; sync8330('DIFFUSION'); } },
    { t: 'TRANSFORMER', fn: () => { dc.pipeline = 'TRANSFORMER'; sync8330('TRANSFORMER'); } },
    { t: 'LLM INFER', fn: () => { dc.pipeline = 'LLM_INFER'; sync8330('INFERENCE'); } },
    { t: 'GRID TEST (90s)', fn: () => { dc.gridFailoverSec = 90; dc.dieselOnline = 0; sync8330('GRID_90S'); } },
    { t: 'EXPORT .USDA', fn: () => { window.open('/reports/astra_ue5_datacenter_twin.usda', '_blank'); } },
    { t: 'GIT COMMIT', fn: async (b) => {
      b.textContent = 'SEALING...';
      try {
        const r = await fetch('http://localhost:8330/api/v565/git_commit?t=' + Date.now());
        const d = await r.json();
        b.textContent = 'SEALED ' + (d.hash || 'OK');
      } catch (e) { b.textContent = 'LOCAL OK'; }
      setTimeout(() => { b.textContent = 'GIT COMMIT'; }, 1600);
    }}
  );

  actions.forEach(a => {
    const btn = document.createElement('button');
    btn.textContent = a.t;
    btn.style.cssText = 'background:#062230;color:#00f5d4;border:1px solid #00f5d488;border-radius:3px;padding:4px 6px;font-family:Calibri,monospace;font-size:10px;cursor:pointer;';
    btn.onclick = () => a.fn(btn);
    dock.appendChild(btn);
  });

  root.appendChild(dock);
  sync8330('AE_ENCODE');
})();
