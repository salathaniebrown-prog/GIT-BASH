(function(){
  if (window.__ASTRA_V359__) return;
  window.__ASTRA_V359__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let open = false, mode = 'quorum';

  const wrap = document.createElement('div');
  wrap.id = 'astra-v359-drawer';
  wrap.style.cssText = 'position:fixed;bottom:158px;left:50%;transform:translateX(-50%);z-index:9996;width:92vw;max-width:440px;font-family:monospace;font-size:9.5px;color:#e6f9ff;';
  wrap.innerHTML = [
    LT+'div style="display:flex;justify-content:center;"'+GT,
      LT+'button id="v359-tog" style="background:rgba(6,16,30,0.94);border:1px solid #00f0ffaa;color:#00f0ff;padding:3px 12px;border-radius:12px;font-size:9px;font-weight:bold;cursor:pointer;box-shadow:0 0 12px rgba(0,240,255,0.25);"'+GT+'+ OPEN LIVE PROMPT DRAWER'+LT+'/button'+GT,
    LT+'/div'+GT,
    LT+'div id="v359-panel" style="display:none;margin-top:5px;background:rgba(5,13,26,0.96);border:1px solid #00f0ff99;border-radius:8px;padding:7px 9px;box-shadow:0 0 20px rgba(0,240,255,0.28);"'+GT,
      LT+'div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"'+GT,
        LT+'span style="color:#50fa7b;font-weight:bold;"'+GT+'ASTRA QUAD-BRAIN CONSOLE'+LT+'/span'+GT,
        LT+'button id="v359-mod" style="background:#bd93f928;border:1px solid #bd93f9;color:#e0c3fc;font-size:8px;padding:1px 6px;border-radius:4px;cursor:pointer;"'+GT+'MODE: QUORUM'+LT+'/button'+GT,
      LT+'/div'+GT,
      LT+'div id="v359-out" style="max-height:68px;overflow-y:auto;color:#cbf3f0;background:rgba(0,0,0,0.35);border:1px solid #1e4b6e;border-radius:4px;padding:4px 6px;margin-bottom:5px;line-height:1.28;"'+GT+'Ready. Enter any command or research query...'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:5px;"'+GT,
        LT+'input id="v359-inp" type="text" placeholder="Ask Quad-Brain / Sonar / ROS2..." style="flex:1;background:#071526;border:1px solid #00f0ff88;color:#ffffff;padding:4px 7px;border-radius:4px;font-family:monospace;font-size:9.5px;outline:none;"/'+GT,
        LT+'button id="v359-snd" style="background:#00f0ff33;border:1px solid #00f0ff;color:#7ef9ff;padding:4px 10px;border-radius:4px;font-weight:bold;cursor:pointer;"'+GT+'SEND'+LT+'/button'+GT,
      LT+'/div'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(wrap);

  const tog = document.getElementById('v359-tog');
  const pnl = document.getElementById('v359-panel');
  const modBtn = document.getElementById('v359-mod');
  const inp = document.getElementById('v359-inp');
  const out = document.getElementById('v359-out');

  tog.onclick = () => {
    open = !open;
    pnl.style.display = open ? 'block' : 'none';
    tog.textContent = open ? '- HIDE PROMPT DRAWER' : '+ OPEN LIVE PROMPT DRAWER';
    if (open) inp.focus();
  };

  const modes = Array.of('quorum', 'search', 'turbo');
  let mIdx = 0;
  modBtn.onclick = () => {
    mIdx = (mIdx + 1) % modes.length;
    mode = modes.at(mIdx);
    modBtn.textContent = 'MODE: ' + mode.toUpperCase();
  };

  async function sendPrompt() {
    const q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    out.textContent = 'Routing [' + mode.toUpperCase() + '] -> ' + q + ' ...';
    window.__V343_LAST_EXEC__ = 'prompt:' + q.slice(0, 18);
    const d = await fetch('/api/v359/ask?mode=' + encodeURIComponent(mode) + '&q=' + encodeURIComponent(q))
      .then(r => r.json()).catch(() => null);
    if (d && d.ok) {
      out.textContent = '[' + d.src + ' // ' + d.sig + '] ' + d.ans;
    } else {
      out.textContent = 'Route error — check :8325 bridge.';
    }
  }

  document.getElementById('v359-snd').onclick = sendPrompt;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendPrompt(); });
})();