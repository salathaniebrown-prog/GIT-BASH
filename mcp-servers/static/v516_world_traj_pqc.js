(function(){
  if(window.__V516__) return; window.__V516__ = true;
  const worlds = Array.of(
    {id:0, lbl:'ALL 5/5', r:0.22, sp:0.55, c:'#00ffcc', z:1.0},
    {id:1, lbl:'W1:EARTH', r:0.22, sp:0.55, c:'#00ffcc', z:2.2},
    {id:2, lbl:'W2:KEPLER', r:0.36, sp:-0.38, c:'#38bdf8', z:1.85},
    {id:3, lbl:'W3:OMNI', r:0.50, sp:0.28, c:'#facc15', z:1.55},
    {id:4, lbl:'W4:5DCORE', r:0.64, sp:-0.21, c:'#a78bfa', z:1.35},
    {id:5, lbl:'W5:PQC', r:0.78, sp:0.15, c:'#4ade80', z:1.18}
  );
  let focus = 0, t = 0, zoom = 1.0;

  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'4'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');

  function drawWorldZoom(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.45;
    const targetZ = worlds[focus].z;
    zoom += (targetZ - zoom) * 0.08;
    const base = Math.min(x0, y0) * 0.86 * zoom;
    cx.clearRect(0, 0, cv.width, cv.height);
    if(focus > 0){
      const w = worlds[focus];
      const rx = base * w.r, ry = rx * 0.44, ang = t * w.sp + focus;
      const px = x0 + Math.cos(ang) * rx, py = y0 + Math.sin(ang) * ry;
      cx.strokeStyle = w.c; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(px, py, 22, 0, 6.283); cx.stroke();
      cx.beginPath(); cx.moveTo(px - 32, py); cx.lineTo(px + 32, py); cx.moveTo(px, py - 32); cx.lineTo(px, py + 32); cx.stroke();
      cx.font = 'bold 11px monospace'; cx.fillStyle = w.c;
      cx.fillText('CAM LOCK // ' + w.lbl + ' [ZOOM ' + zoom.toFixed(2) + 'x]', px + 26, py - 8);
    }
    t += 0.02; requestAnimationFrame(drawWorldZoom);
  }
  drawWorldZoom();

  // 1. Add WORLD JUMP selector + wire LOAD TRAJ -> automatic REPLAY PATH
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-world-jump')){
    const wj = document.createElement('button');
    wj.id = 'dk-world-jump'; wj.className = 'astra-btn';
    wj.style.borderColor = '#facc15'; wj.style.color = '#fde047';
    wj.textContent = 'WORLD JUMP: ALL 5/5';
    wj.onclick = () => {
      focus = (focus + 1) % worlds.length;
      wj.textContent = 'WORLD JUMP: ' + worlds[focus].lbl;
    };
    box.appendChild(wj);
  }

  const ld = document.getElementById('dk-load-traj');
  const rb = document.getElementById('dk-replay');
  if(ld){
    ld.onclick = () => {
      const raw = localStorage.getItem('astra_traj_v514');
      const seq = raw ? JSON.parse(raw) : Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0},{lx:-0.7,az:0});
      window.__ASTRA_TRAJ__ = seq;
      ld.textContent = 'EXEC (' + seq.length + ')';
      let i = 0;
      const run = setInterval(() => {
        if(i >= seq.length){
          clearInterval(run); ld.textContent = 'LOAD TRAJ';
          fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:0,y:0,z:0},angular:{x:0,y:0,z:0}}})}).catch(()=>{});
          return;
        }
        const s = seq[i++];
        if(rb) rb.textContent = 'AUTO ' + i + '/' + seq.length;
        fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:s.lx,y:0,z:0},angular:{x:0,y:0,z:s.az}}})}).catch(()=>{});
      }, 160);
    };
  }

  // 2. Live PQC Merkle Root Ticker inside top-right Vault Seal Card
  const hashEl = document.getElementById('v508-hash');
  const vaultCard = hashEl ? hashEl.closest('.astra-glass') : null;
  if(vaultCard && !document.getElementById('v516-merkle-ticker')){
    const tk = document.createElement('div');
    tk.id = 'v516-merkle-ticker';
    tk.style.cssText = 'color:#38bdf8;margin-top:4px;font-size:9.5px;white-space:nowrap;overflow:hidden;';
    vaultCard.appendChild(tk);
    let epoch = 59912181;
    async function tickMerkle(){
      epoch++;
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b=>b.toString(16).padStart(2,'0')).join('');
      tk.textContent = 'MERKLE E:' + epoch + ' // 0x' + hex + '...';
    }
    tickMerkle(); setInterval(tickMerkle, 2000);
  }
})();
