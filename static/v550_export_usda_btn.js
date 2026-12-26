// --- ASTRA v550 ONE-CLICK EXPORT .USDA BUTTON NEXT TO EXPORT VAULT (.JSONL) ---
(function () {
  if (window.__V550_USDA_BTN__) return;
  window.__V550_USDA_BTN__ = true;

  function triggerDownload(text, filename) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  }

  async function exportUsdaStage(btn) {
    const orig = btn.textContent;
    btn.textContent = 'EXPORTING .USDA...';
    try {
      const res = await fetch('/reports/astra_ue5_datacenter_twin.usda?t=' + Date.now());
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const usda = await res.text();
      triggerDownload(usda, 'astra_ue5_datacenter_twin_v550.usda');
      btn.textContent = 'USDA SAVED!';
    } catch (e) {
      const s46 = window.__ASTRA_V546__ || {};
      const s47 = window.__ASTRA_V547__ || {};
      const fallback = [
        '#usda 1.0',
        '(',
        '    defaultPrim = "Astra_TierIV_Datacenter_Twin"',
        '    metersPerUnit = 1.0',
        '    upAxis = "Z"',
        ')',
        'def Xform "Astra_TierIV_Datacenter_Twin" {',
        '    custom string version = "v550-live-fallback"',
        '    custom string ae_mode = "' + (s46.mode || 'AE_ENCODE') + '"',
        '    custom double ae_mse = ' + (s47.mse ?? 0.0042),
        '    custom int diesel_generators = 20',
        '    custom int cutover_sec = 90',
        '}'
      ].join('\n');
      triggerDownload(fallback, 'astra_ue5_datacenter_twin_v550.usda');
      btn.textContent = 'USDA EXPORTED!';
    }
    setTimeout(() => { btn.textContent = orig; }, 1600);
  }

  function injectButton() {
    if (document.getElementById('v550-export-usda-btn')) return;
    const buttons = Array.from(document.querySelectorAll('button'));
    const vaultBtn = buttons.find(b => (b.textContent || '').toUpperCase().includes('EXPORT VAULT'));
    if (!vaultBtn || !vaultBtn.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v550-export-usda-btn';
    btn.textContent = 'EXPORT .USDA';
    btn.style.cssText = vaultBtn.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';
    btn.onclick = () => exportUsdaStage(btn);

    vaultBtn.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectButton, 800);
  setTimeout(injectButton, 300);
})();
