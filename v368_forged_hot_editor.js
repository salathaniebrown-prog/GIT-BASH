(function(){
  if (window.__ASTRA_V368__) return;
  window.__ASTRA_V368__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);

  const pre = document.getElementById('v365-code');
  if (pre && pre.parentNode) {
    const ed = document.createElement('textarea');
    ed.id = 'v368-editor';
    ed.style.cssText = 'width:100%;height:78px;box-sizing:border-box;background:#030a14;color:#50fa7b;border:1px solid #ff79c688;border-radius:4px;font-family:monospace;font-size:7.8px;padding:4px;margin-bottom:4px;outline:none;';
    ed.value = pre.textContent;
    pre.style.display = 'none';
    pre.parentNode.insertBefore(ed, pre);

    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;';
    bar.innerHTML = [
      LT+'span id="v368-msg" style="color:#ffd280;font-size:7.6px;"'+GT+'AST-VERIFIED HOT RELOADER READY'+LT+'/span'+GT,
      LT+'button id="v368-save" style="background:#50fa7b33;border:1px solid #50fa7b;color:#50fa7b;font-size:7.6px;padding:2px 8px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'SAVE &amp; HOT-RELOAD'+LT+'/button'+GT
    ].join('');
    pre.parentNode.insertBefore(bar, pre);

    // Sync editor when modal opens
    const audBtn = document.getElementById('v365-aud-btn');
    if (audBtn) {
      const oldClick = audBtn.onclick;
      audBtn.onclick = () => {
        if (oldClick) oldClick();
        setTimeout(() => { if (pre.textContent) ed.value = pre.textContent; }, 350);
      };
    }

    document.getElementById('v368-save').onclick = async () => {
      const msg = document.getElementById('v368-msg');
      const b64 = btoa(unescape(encodeURIComponent(ed.value))).replace(/\+/g, '-').replace(/\//g, '_');
      const d = await fetch('/api/v368/save_forged?code=' + encodeURIComponent(b64)).then(r => r.json()).catch(() => null);
      if (msg && d) {
        msg.style.color = d.ok ? '#50fa7b' : '#ff6b8b';
        msg.textContent = d.ok ? ('HOT-RELOADED ' + d.file + ' [' + d.sig + ']') : ('SYNTAX ERR: ' + d.err);
      }
      if (d && d.ok && document.getElementById('v364-run')) document.getElementById('v364-run').click();
    };
  }
})();