(function() {
  function boot641() {
    if (document.getElementById('astra-glass-btn')) return true;
    const docs = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'DOCS');
    if (!docs || !docs.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-glass-btn';
    btn.textContent = 'GLASS/LED: ON';
    btn.style.cssText = 'background:#082f49;color:#7dd3fc;border:1px solid #38bdf8;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    docs.parentElement.appendChild(btn);

    let on = true;
    btn.onclick = () => {
      on = !on;
      const cv = document.getElementById('astra-glass-canvas');
      if (cv) cv.style.display = on ? 'block' : 'none';
      btn.textContent = on ? 'GLASS/LED: ON' : 'GLASS/LED: OFF';
      btn.style.color = on ? '#7dd3fc' : '#64748b';
      btn.style.borderColor = on ? '#38bdf8' : '#334155';
    };
    return true;
  }
  if (!boot641()) {
    const o = new MutationObserver(() => { if (boot641()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
