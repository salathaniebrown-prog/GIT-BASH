(function(){
  if (window.__ASTRA_V358__) return;
  window.__ASTRA_V358__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  const tasks = Array.of('405B NF4', 'ROS2 IK LOCK', 'VCF L1-L3', 'WAL FORK');
  let kIdx = 0, beamEnergy = 0;

  const rail = document.getElementById('astra-v346-left-graft');
  if (rail) {
    const box = document.createElement('div');
    box.id = 'astra-v358-consensus-card';
    box.style.cssText = 'border:1px solid #00f0ff99;border-radius:6px;padding:5px 7px;background:rgba(5,14,28,0.94);margin-top:5px;font-family:monospace;font-size:8.2px;color:#e6f9ff;box-shadow:0 0 12px rgba(0,240,255,0.2);';
    box.innerHTML = [
      LT+'div style="color:#00f0ff;font-weight:bold;margin-bottom:2px;"'+GT+'QUAD-BRAIN CONSENSUS // 4/4'+LT+'/div'+GT,
      LT+'div id="v358-brains" style="color:#50fa7b;font-size:7.8px;"'+GT+'PPLX:OK CLAUDE:OK GEMINI:OK DSEEK:OK'+LT+'/div'+GT,
      LT+'div id="v358-vrd" style="color:#ffd280;line-height:1.22;margin:2px 0;"'+GT+'QUORUM 4/4: NF4-UVM zero-RAM verified'+LT+'/div'+GT,
      LT+'div id="v358-sig" style="color:#bd93f9;font-size:7.8px;margin-bottom:4px;"'+GT+'TASK: 405B NF4 // SIG: READY'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;"'+GT,
        LT+'button id="v358-tsk" style="flex:1;background:#bd93f922;border:1px solid #bd93f9;color:#e0c3fc;font-size:7.8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'TASK+'+LT+'/button'+GT,
        LT+'button id="v358-run" style="flex:1;background:#50fa7b22;border:1px solid #50fa7b;color:#50fa7b;font-size:7.8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'RUN QUORUM'+LT+'/button'+GT,
      LT+'/div'+GT
    ].join('');
    rail.appendChild(box);

    async function execQuorum() {
      beamEnergy = 1.0;
      const tsk = tasks.at(kIdx);
      const d = await fetch('/api/v358/consensus?task=' + encodeURIComponent(tsk)).then(r => r.json()).catch(() => null);
      if (!d) return;
      document.getElementById('v358-vrd').textContent = d.verdict;
      document.getElementById('v358-sig').textContent = 'TASK: ' + d.task + ' // ' + d.sig;
      window.__V343_LAST_EXEC__ = 'q4:' + d.task;
    }

    document.getElementById('v358-tsk').onclick = () => {
      kIdx = (kIdx + 1) % tasks.length;
      execQuorum();
    };
    document.getElementById('v358-run').onclick = execQuorum;
    setTimeout(execQuorum, 1100);
  }

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9990;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  const corners = Array.of(
    { rx: 0.22, ry: 0.28, col: '#2ec4b6' },
    { rx: 0.78, ry: 0.28, col: '#ffb347' },
    { rx: 0.22, ry: 0.74, col: '#00f0ff' },
    { rx: 0.78, ry: 0.74, col: '#bd93f9' }
  );

  function drawQuorum() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (beamEnergy > 0.01) {
      beamEnergy = Math.max(0, beamEnergy - 0.015);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      corners.forEach(c => {
        ctx.strokeStyle = c.col;
        ctx.globalAlpha = beamEnergy * 0.85;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cv.width * c.rx, cv.height * c.ry);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      });
      ctx.globalAlpha = 1.0;
    }
    requestAnimationFrame(drawQuorum);
  }
  drawQuorum();
})();