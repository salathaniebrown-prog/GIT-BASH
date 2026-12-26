(function(){
  if (window.__ASTRA_V362__) return;
  window.__ASTRA_V362__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let autoLoop = true, cycleCount = 0;

  window.ASTRA_BUS = window.ASTRA_BUS || { version: 'v362', lastAction: 'BOOT', cycles: 0 };

  // Upgrade v361 Choreographer bar into a Closed-Loop Autonomous System Controller
  const bar = document.getElementById('astra-v361-choreo-bar');
  if (bar) {
    const loopBtn = document.createElement('button');
    loopBtn.id = 'v362-loop-btn';
    loopBtn.style.cssText = 'background:#50fa7b33;border:1px solid #50fa7b;color:#50fa7b;font-size:7.5px;padding:1px 5px;border-radius:3px;cursor:pointer;font-weight:bold;';
    loopBtn.textContent = 'LOOP:AUTO';
    loopBtn.onclick = () => {
      autoLoop = !autoLoop;
      loopBtn.textContent = autoLoop ? 'LOOP:AUTO' : 'LOOP:MAN';
      loopBtn.style.borderColor = autoLoop ? '#50fa7b' : '#ffb347';
      loopBtn.style.color = autoLoop ? '#50fa7b' : '#ffb347';
    };
    bar.lastElementChild.appendChild(loopBtn);
  }

  // Hook /sh <command> directly into v360 live command bar for real local execution
  const inp360 = document.getElementById('v360-inp');
  const go360 = document.getElementById('v360-go');
  const res360 = document.getElementById('v360-res');
  if (inp360 && go360) {
    inp360.placeholder = 'CMD, /sh <shell>, ISS, 405B, IK, VCF...';
    const origClick = go360.onclick;
    go360.onclick = async () => {
      const val = inp360.value.trim();
      if (val.startsWith('/sh ')) {
        const shCmd = val.slice(4).trim();
        inp360.value = '';
        if (res360) { res360.style.color = '#ffd280'; res360.textContent = 'EXEC SH -> ' + shCmd; }
        const d = await fetch('/api/v362/system_loop?auto=0&sh=' + encodeURIComponent(shCmd)).then(r => r.json()).catch(() => null);
        if (res360 && d) {
          res360.style.color = '#50fa7b';
          res360.textContent = '[' + d.sig + '] ' + (d.sh_out || 'DONE');
        }
        return;
      }
      if (origClick) origClick();
    };
  }

  // Closed-Loop Sense -> Decide -> Act -> Verify Cycle every 3.5s
  async function runSystemLoop() {
    if (!autoLoop) return;
    cycleCount++;
    const d = await fetch('/api/v362/system_loop?auto=1').then(r => r.json()).catch(() => null);
    if (!d) return;

    // Auto-remediate ROS2 IK drift if unlocked
    const ikBtn = document.getElementById('v354-lck');
    if (ikBtn && ikBtn.textContent.includes('FREE')) {
      ikBtn.click();
      d.actions.push('AUTO-IK_RELOCK');
    }

    window.ASTRA_BUS.cycles = cycleCount;
    window.ASTRA_BUS.lastAction = d.actions.length ? d.actions.join('+') : 'NOMINAL';

    const lbl = document.getElementById('v361-lbl');
    if (lbl) {
      lbl.textContent = 'SYS-LOOP #' + cycleCount + ' [' + d.sig + ']: ' + window.ASTRA_BUS.lastAction;
    }
  }
  setTimeout(runSystemLoop, 1200);
  setInterval(runSystemLoop, 3500);
})();