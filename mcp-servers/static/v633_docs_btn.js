(function () {
  if (window.__V633_DOCS__) return;
  window.__V633_DOCS__ = true;

  var modal = document.createElement('div');
  modal.id = 'v634-docs-modal';
  modal.style.cssText = 'display:none;position:fixed;top:12%;left:50%;transform:translateX(-50%);width:92%;max-width:460px;max-height:72vh;z-index:60;background:rgba(2,10,18,0.97);border:1px solid #38bdf8;box-shadow:0 0 26px rgba(56,189,248,0.4);border-radius:6px;padding:10px;font-family:monospace;font-size:10.5px;color:#9efeff;pointer-events:auto;display:none;flex-direction:column;';

  modal.innerHTML = [
    '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #38bdf855;padding-bottom:5px;margin-bottom:7px;">',
    '  <b style="color:#38bdf8;">ASTRA v631 // ARCHITECTURE BLUEPRINT</b>',
    '  <div style="display:flex;gap:5px;">',
    '    <button id="v634-raw" style="background:#062230;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;">RAW TAB</button>',
    '    <button id="v634-x" style="background:#062230;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;">X</button>',
    '  </div>',
    '</div>',
    '<div id="v634-content" style="overflow-y:auto;line-height:1.45;padding-right:4px;white-space:pre-wrap;word-break:break-word;">Loading blueprint...</div>'
  ].join('');
  document.body.appendChild(modal);

  document.getElementById('v634-x').onclick = function () { modal.style.display = 'none'; };
  document.getElementById('v634-raw').onclick = function () { window.open('/reports/ASTRA_v631_ARCHITECTURE.md?v=634', '_blank'); };

  function openDocsModal() {
    var content = document.getElementById('v634-content');
    modal.style.display = 'flex';
    content.textContent = 'Loading reports/ASTRA_v631_ARCHITECTURE.md...';

    fetch('/reports/ASTRA_v631_ARCHITECTURE.md?t=' + Date.now())
      .then(function (r) { return r.text(); })
      .then(function (md) {
        var esc = md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        var formatted = esc
          .replace(/^# (.*)$/gm, '<b style="color:#00f5d4;font-size:12px;">$1</b>')
          .replace(/^## (.*)$/gm, '<b style="color:#ffbe0b;font-size:11px;">$1</b>')
          .replace(/\*\*(.*?)\*\*/g, '<b style="color:#e0fbfc;">$1</b>')
          .replace(/`([^`]+)`/g, '<span style="color:#ff70a6;">$1</span>');
        content.innerHTML = formatted;
      })
      .catch(function () {
        content.textContent = 'Could not load reports/ASTRA_v631_ARCHITECTURE.md.';
      });
  }

  function mountDocsBtn() {
    if (document.getElementById('v633-docs-btn')) return;
    var anchor = Array.from(document.querySelectorAll('button')).find(function (b) {
      return (b.textContent || '').indexOf('GIT COMMIT') !== -1;
    });
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v633-docs-btn';
    btn.textContent = 'DOCS';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#38bdf8';
    btn.onclick = openDocsModal;

    anchor.parentElement.appendChild(btn);
  }

  setInterval(mountDocsBtn, 600);
  setTimeout(mountDocsBtn, 200);
})();
