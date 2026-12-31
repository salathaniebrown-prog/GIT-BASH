// --- ASTRA v554 WIRE DOCK GRID TEST (90s) & LLM INFER TO :8330 ---
(function () {
  if (window.__V554_DOCK_HOOK__) return;
  window.__V554_DOCK_HOOK__ = true;

  async function fire8330(mode) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch('http://localhost:8330/api/v547/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode }),
        signal: ctrl.signal
      });
      const data = await res.json();
      if (window.__ASTRA_V547__) {
        window.__ASTRA_V547__.sourceFile = data.source_file || 'vault.ap';
        window.__ASTRA_V547__.sourceBytes = data.source_bytes || 0;
        window.__ASTRA_V547__.ratio = data.compression_ratio || '128:1';
        window.__ASTRA_V547__.mse = data.recon_mse ?? 0.0042;
        window.__ASTRA_V547__.backend = data.backend || 'ASTRA-177B';
        window.__ASTRA_V547__.savedArtifact = data.saved_artifact || '';
        if (Array.isArray(data.latent_z16)) {
          window.__ASTRA_V547__.latentZ = data.latent_z16.slice(0, 8);
        }
      }
      if (window.__ASTRA_V546__) {
        window.__ASTRA_V546__.mode = mode;
        if (mode === 'GRID_FAILOVER_90S') {
          window.__ASTRA_V546__.gridFailoverSec = 90;
          window.__ASTRA_V546__.dieselOnline = 0;
        }
      }
    } catch (e) {
      if (window.__ASTRA_V547__) window.__ASTRA_V547__.backend = '8330 OFFLINE';
    } finally {
      clearTimeout(timer);
    }
  }

  function hookDockButtons() {
    document.querySelectorAll('button').forEach(btn => {
      if (btn.dataset.v554Hooked) return;
      const label = (btn.textContent || '').toUpperCase();
      if (label.includes('GRID TEST')) {
        btn.dataset.v554Hooked = '1';
        btn.addEventListener('click', () => fire8330('GRID_FAILOVER_90S'));
      } else if (label.includes('LLM INFER')) {
        btn.dataset.v554Hooked = '1';
        btn.addEventListener('click', () => fire8330('LLM_INFERENCE'));
      }
    });
  }

  setInterval(hookDockButtons, 700);
  setTimeout(hookDockButtons, 200);
})();
