// --- ASTRA v547 LIVE :8330 AUTOENCODER + DIFFUSION/TRANSFORMER VAULT BRIDGE ---
(function () {
  if (window.__V547_BRIDGE__) return;
  window.__V547_BRIDGE__ = true;

  const live = {
    sourceFile: 'STANDBY',
    sourceBytes: 0,
    ratio: '128:1',
    mse: 0.0042,
    backend: 'READY',
    savedArtifact: 'NONE',
    latentZ: Array.of(0, 0, 0, 0, 0, 0, 0, 0)
  };
  window.__ASTRA_V547__ = live;

  async function trigger8330(mode) {
    if (window.__ASTRA_V546__) window.__ASTRA_V546__.mode = mode;
    live.backend = 'RUNNING :8330...';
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
      live.sourceFile = data.source_file || 'vault.ap';
      live.sourceBytes = data.source_bytes || 0;
      live.ratio = data.compression_ratio || '128:1';
      live.mse = data.recon_mse ?? 0.0042;
      live.backend = data.backend || 'ASTRA-177B';
      live.savedArtifact = data.saved_artifact || '';
      live.latentZ = Array.isArray(data.latent_z16) ? data.latent_z16.slice(0, 8) : live.latentZ;
      if (window.__ASTRA_V546__) {
        window.__ASTRA_V546__.aeCompressionRatio = live.ratio;
        window.__ASTRA_V546__.aeReconLoss = live.mse;
      }
    } catch (e) {
      live.backend = '8330 OFFLINE';
    } finally {
      clearTimeout(timer);
    }
  }

  function bindButtons() {
    const map = { 'v546-ae': 'AE_ENCODE', 'v546-diff': 'DIFFUSION', 'v546-llm': 'INFERENCE' };
    Object.keys(map).forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.dataset.v547Bound) {
        el.dataset.v547Bound = '1';
        el.addEventListener('click', () => trigger8330(map[id]));
      }
    });
  }

  function drawVaultTelemetry() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const bx = cvs.width * 0.5 - 155;
        const by = cvs.height * 0.23 - 44;
        ctx.save();
        ctx.fillStyle = 'rgba(6, 12, 26, 0.86)';
        ctx.strokeStyle = '#ff006e';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 38);
        ctx.strokeRect(bx, by, 310, 38);
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#ff70a6';
        ctx.fillText(`:8330 VAULT [${live.backend}] // ${live.sourceFile} (${live.sourceBytes}B)`, bx + 8, by + 14);
        ctx.fillStyle = '#00f5d4';
        ctx.fillText(`OUT: ${live.savedArtifact} | Z[0..3]: ${live.latentZ.slice(0, 4).join(',')}`, bx + 8, by + 29);
        ctx.restore();
      }
    }
    requestAnimationFrame(drawVaultTelemetry);
  }

  setInterval(bindButtons, 1000);
  setTimeout(() => trigger8330('AE_ENCODE'), 1200);
  requestAnimationFrame(drawVaultTelemetry);
})();
