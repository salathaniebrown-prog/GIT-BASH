// --- ASTRA v559 TAP :8330 VAULT STRIP -> .Z16.JSON LATENT & DECODER MODAL ---
(function () {
  if (window.__V559_Z16_MODAL__) return;
  window.__V559_Z16_MODAL__ = true;

  function ensureModal() {
    let modal = document.getElementById('v559-z16-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'v559-z16-modal';
    modal.style.cssText = [
      'display:none', 'position:fixed', 'top:16%', 'left:50%', 'transform:translateX(-50%)',
      'width:90%', 'max-width:390px', 'z-index:10020', 'padding:12px',
      'background:rgba(4,12,24,0.96)', 'border:1px solid #ff006e',
      'box-shadow:0 0 24px rgba(255,0,110,0.45)', 'border-radius:6px',
      'font-family:monospace', 'font-size:11px', 'color:#e0fbfc'
    ].join(';');

    modal.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ff006e66;padding-bottom:6px;margin-bottom:8px;">',
      '  <span style="color:#ff70a6;font-weight:bold;">:8330 AUTOENCODER .Z16 INSPECTOR</span>',
      '  <button id="v559-close" style="background:#2b0918;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;cursor:pointer;">X</button>',
      '</div>',
      '<div id="v559-body" style="line-height:1.45;word-break:break-all;">Loading :8330 latent artifact...</div>',
      '<div style="display:flex;gap:6px;margin-top:10px;">',
      '  <button id="v559-redecode" style="flex:1;background:#07222e;color:#00f5d4;border:1px solid #00f5d4;border-radius:3px;padding:5px;font-family:monospace;cursor:pointer;">RUN DECODER</button>',
      '  <button id="v559-encode-new" style="flex:1;background:#241904;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:5px;font-family:monospace;cursor:pointer;">ENCODE NEW</button>',
      '</div>'
    ].join('');

    document.body.appendChild(modal);
    document.getElementById('v559-close').onclick = () => { modal.style.display = 'none'; };
    document.getElementById('v559-redecode').onclick = () => loadInspectorData(false);
    document.getElementById('v559-encode-new').onclick = () => loadInspectorData(true);
    return modal;
  }

  async function loadInspectorData(runNewEncode) {
    const modal = ensureModal();
    const body = document.getElementById('v559-body');
    modal.style.display = 'block';
    body.textContent = runNewEncode ? 'Encoding vault file on :8330...' : 'Fetching .z16.json & Decoder output...';

    try {
      if (runNewEncode) {
        await fetch('http://localhost:8330/api/v547/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'AE_ENCODE' })
        });
      }
      const [zRes, dRes] = await Promise.all([
        fetch('http://localhost:8330/api/v556/latest_z16?t=' + Date.now()),
        fetch('http://localhost:8330/api/v558/reconstruct?t=' + Date.now())
      ]);
      const zData = await zRes.json();
      const dData = await dRes.json();
      const zVec = Array.isArray(zData.latent_z16) ? zData.latent_z16 : Array.of();

      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">ARTIFACT:</span> ' + (zData._download_name || dData.artifact || 'latest.z16.json') + '</div>',
        '<div><span style="color:#ffbe0b;">SOURCE:</span> ' + (zData.source_file || 'vault.ap') + ' (' + (zData.source_bytes || 0) + ' B)</div>',
        '<div><span style="color:#00f5d4;">RATIO / MSE:</span> ' + (zData.compression_ratio || '128:1') + ' | MSE ' + (zData.recon_mse ?? 0) + '</div>',
        '<div style="margin-top:6px;color:#ff70a6;">LATENT Z[0..15]:</div>',
        '<div style="background:#081826;padding:5px;border:1px solid #00f5d444;border-radius:3px;color:#8efcff;">[' + zVec.join(', ') + ']</div>',
        '<div style="margin-top:6px;color:#00f5d4;">DECODER RECON PREVIEW (64B):</div>',
        '<div style="background:#081826;padding:5px;border:1px solid #ffbe0b44;border-radius:3px;color:#ffd166;">' + (dData.preview_ascii || '') + '</div>'
      ].join('');
    } catch (e) {
      body.textContent = 'Error reaching :8330 endpoints. Verify astra_177b_8330.py is running.';
    }
  }

  function bindCanvasHitbox() {
    const cvs = document.querySelector('canvas');
    if (!cvs || cvs.dataset.v559Bound) return;
    cvs.dataset.v559Bound = '1';

    cvs.addEventListener('click', (ev) => {
      const rect = cvs.getBoundingClientRect();
      const scaleX = cvs.width / Math.max(1, rect.width);
      const scaleY = cvs.height / Math.max(1, rect.height);
      const cx = (ev.clientX - rect.left) * scaleX;
      const cy = (ev.clientY - rect.top) * scaleY;

      const bx = cvs.width * 0.5 - 155;
      const by = cvs.height * 0.23 - 44;
      if (cx >= bx && cx <= bx + 310 && cy >= by && cy <= by + 98) {
        loadInspectorData(false);
      }
    });
  }

  setInterval(bindCanvasHitbox, 800);
  setTimeout(bindCanvasHitbox, 300);
})();
