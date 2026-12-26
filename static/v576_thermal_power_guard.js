(function () {
  if (window.__V576_GUARD__) return;
  window.__V576_GUARD__ = true;

  let gridCut = false;
  let cutTimer = 0;

  const bar = document.createElement('div');
  bar.id = 'v576-guard-bar';
  bar.style.cssText = 'position:fixed;top:138px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.94);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99998;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;';

  const msg = document.createElement('span');
  const cutBtn = document.createElement('button');
  cutBtn.textContent = 'SIMULATE GRID CUT (90S)';
  cutBtn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

  cutBtn.onclick = function () {
    gridCut = !gridCut;
    cutTimer = gridCut ? 90 : 0;
    cutBtn.textContent = gridCut ? 'RESTORE MAIN GRID' : 'SIMULATE GRID CUT (90S)';
  };

  bar.appendChild(msg);
  bar.appendChild(cutBtn);
  document.body.appendChild(bar);

  function tick() {
    const vmText = (document.getElementById('v575-vm-dock') || {}).textContent || '';
    const m = vmText.match(/DLC RETURN:\s*([0-9.]+)C/);
    const retC = m ? parseFloat(m[1]) : 22.3;
    const highLoad = retC >= 24.5;

    const lpm = highLoad ? 3200 : 1850;
    const pumpMode = highLoad ? 'CDU PUMP: BOOST 100% (' + lpm + ' L/m)' : 'CDU PUMP: NOMINAL (' + lpm + ' L/m)';

    let genState = '20x DIESEL: STANDBY (90s)';
    if (gridCut) {
      if (cutTimer > 0) {
        cutTimer -= 1;
        const spun = Math.min(20, Math.floor(((90 - cutTimer) / 90) * 20));
        genState = 'GRID LOST -> RACK BBU BRIDGE | GEN: ' + spun + '/20 (T-' + cutTimer + 's)';
      } else {
        genState = '20/20 DIESEL ONLINE | N+2 LOCKED';
      }
    } else if (highLoad) {
      genState = 'ALERT: PRE-WARM 20x DIESEL + RACK BBU ARMED';
    }

    bar.style.borderColor = (gridCut || highLoad) ? '#ffaa00' : '#00ffd5';
    msg.style.color = (gridCut || highLoad) ? '#ffcf66' : '#00ffd5';
    msg.textContent = pumpMode + ' | ' + genState;
  }

  tick();
  setInterval(tick, 1000);
})();
