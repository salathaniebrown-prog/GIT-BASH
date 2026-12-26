(function () {
  if (window.__V626_BASH__) return;
  window.__V626_BASH__ = true;

  var bar = document.createElement('div');
  bar.id = 'v626-bash-bar';
  bar.style.cssText = 'position:fixed;top:34px;left:6px;right:6px;z-index:35;background:rgba(2,10,18,0.92);border:1px solid #ffbe0b88;border-radius:4px;padding:4px 6px;font-family:monospace;font-size:10px;color:#9efeff;pointer-events:auto;';

  bar.innerHTML = [
    '<div style="display:flex;gap:4px;align-items:center;">',
    '  <span style="color:#ffbe0b;font-weight:bold;">GIT-BASH $</span>',
    '  <input id="v626-cmd" type="text" placeholder="git status -s | ls -la | python3 ..." style="flex:1;background:#051624;color:#00f5d4;border:1px solid #00f5d466;border-radius:3px;padding:3px 6px;font-family:monospace;font-size:10px;">',
    '  <button id="v626-run" style="background:#241904;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;">RUN</button>',
    '  <button id="v626-clr" style="background:#062230;color:#8efcff;border:1px solid #00f5d455;border-radius:3px;padding:3px 6px;font-family:monospace;font-size:10px;cursor:pointer;">CLR</button>',
    '</div>',
    '<pre id="v626-out" style="display:none;margin:4px 0 0 0;padding:4px 6px;max-height:84px;overflow:auto;background:#030c14;border:1px solid #00f5d444;border-radius:3px;color:#8efcff;white-space:pre-wrap;word-break:break-all;font-size:9.5px;"></pre>'
  ].join('');
  document.body.appendChild(bar);

  function shiftCardsDown() {
    Array.from(document.querySelectorAll('div')).forEach(function (el) {
      if (el.style && el.style.top === '38px') el.style.top = '72px';
      if (el.style && el.style.top === '114px') el.style.top = '148px';
    });
  }
  setInterval(shiftCardsDown, 500);
  setTimeout(shiftCardsDown, 150);

  var inp = document.getElementById('v626-cmd');
  var out = document.getElementById('v626-out');

  function execBash() {
    var cmd = (inp.value || '').trim();
    if (!cmd) return;
    out.style.display = 'block';
    out.textContent = '$ ' + cmd + '\nRunning on :8330...';

    fetch('http://localhost:8330/api/v626/exec_bash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd: cmd })
    }).then(function (r) {
      return r.json();
    }).then(function (d) {
      out.style.color = d.ok ? '#8efcff' : '#ff70a6';
      out.textContent = '$ ' + cmd + '\n' + (d.output || '');
    }).catch(function () {
      out.style.color = '#ff70a6';
      out.textContent = 'Error: :8330 offline.';
    });
  }

  document.getElementById('v626-run').onclick = execBash;
  document.getElementById('v626-clr').onclick = function () { out.style.display = 'none'; out.textContent = ''; };
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') execBash(); });
})();
