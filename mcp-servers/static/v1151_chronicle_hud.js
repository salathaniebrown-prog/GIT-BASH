(function () {
  if (window.__V1151_CHRON__) return;
  window.__V1151_CHRON__ = true;

  const bar = document.createElement('div');
  bar.id = 'v1151-chronicle-bar';
  bar.style.cssText = 'position:fixed;bottom:10px;right:10px;width:min(94vw,430px);background:rgba(4,16,24,0.96);border:1px solid #00ffd5;border-radius:6px;padding:6px 9px;font-family:monospace;font-size:10px;color:#d6fff7;z-index:9999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:5px;box-shadow:0 0 18px rgba(0,255,213,0.22);';

  const status = document.createElement('span');
  status.style.color = '#00ffd5';
  status.textContent = 'v1151 LIVING MEMORY: AUTO-SYNCED (BUILD_MEMORY.md)';

  const grp = document.createElement('span');
  grp.style.cssText = 'display:inline-flex;gap:4px;';

  function mkBtn(lbl, col, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002b36;color:' + col + ';border:1px solid ' + col + ';border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function dlFile(text, name, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const copyBtn = mkBtn('COPY NEW-FEED CONTEXT', '#76ff03', async function () {
    copyBtn.textContent = 'COPYING...';
    try {
      const r = await fetch('http://localhost:8335/api/v1151/chronicle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ export: false })
      });
      const d = await r.json();
      if (d && d.continuity_prompt && navigator.clipboard) {
        await navigator.clipboard.writeText(d.continuity_prompt);
      }
      status.textContent = 'COPIED SNAPSHOT [' + (d.git_head || 'HEAD') + '] -> READY FOR ANY NEW FEED';
      copyBtn.textContent = 'COPIED OK';
    } catch (e) {
      copyBtn.textContent = 'COPY NEW-FEED CONTEXT';
    }
    setTimeout(function () { copyBtn.textContent = 'COPY NEW-FEED CONTEXT'; }, 2500);
  });

  const expBtn = mkBtn('EXPORT AUDIT (.JSON/.CSV)', '#00ffd5', async function () {
    expBtn.textContent = 'EXPORTING...';
    try {
      const r = await fetch('http://localhost:8335/api/v1151/chronicle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ export: true })
      });
      const d = await r.json();
      if (d && d.audit_json) dlFile(d.audit_json, 'astra_v1151_binary_audit.json', 'application/json');
      if (d && d.audit_csv) setTimeout(function () { dlFile(d.audit_csv, 'astra_v1151_binary_audit.csv', 'text/csv'); }, 250);
      status.textContent = 'EXPORTED JSON+CSV AUDIT -> backups/v1151_binary_system_audit.*';
      expBtn.textContent = 'EXPORTED OK';
    } catch (e) {
      expBtn.textContent = 'EXPORT AUDIT (.JSON/.CSV)';
    }
    setTimeout(function () { expBtn.textContent = 'EXPORT AUDIT (.JSON/.CSV)'; }, 2500);
  });

  grp.appendChild(copyBtn);
  grp.appendChild(expBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  document.body.appendChild(bar);
})();
