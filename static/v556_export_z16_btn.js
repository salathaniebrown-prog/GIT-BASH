// --- ASTRA v556 ONE-CLICK EXPORT .Z16 BUTTON NEXT TO EXPORT .USDA ---
(function () {
  if (window.__V556_Z16_BTN__) return;
  window.__V556_Z16_BTN__ = true;

  function downloadJson(text, filename) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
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

  async function exportLatestZ16(btn) {
    const orig = btn.textContent;
    btn.textContent = 'EXPORTING .Z16...';
    try {
      const res = await fetch('http://localhost:8330/api/v556/latest_z16?t=' + Date.now());
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const fname = data._download_name || 'astra_latent_v556.z16.json';
      delete data._download_name;
      downloadJson(JSON.stringify(data, null, 2), fname);
      btn.textContent = 'Z16 SAVED!';
    } catch (e) {
      const s47 = window.__ASTRA_V547__ || {};
      downloadJson(JSON.stringify({ version: 'v556-fallback', latent_z16: s47.latentZ || [] }, null, 2), 'astra_latent_v556.z16.json');
      btn.textContent = 'Z16 EXPORTED!';
    }
    setTimeout(() => { btn.textContent = orig; }, 1600);
  }

  function injectZ16Button() {
    if (document.getElementById('v556-export-z16-btn')) return;
    const anchor = document.getElementById('v550-export-usda-btn') ||
      Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toUpperCase().includes('EXPORT VAULT'));
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v556-export-z16-btn';
    btn.textContent = 'EXPORT .Z16';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ff70a6';
    btn.style.color = '#ff70a6';
    btn.onclick = () => exportLatestZ16(btn);

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectZ16Button, 800);
  setTimeout(injectZ16Button, 300);
})();
