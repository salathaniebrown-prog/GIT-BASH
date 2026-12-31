(function(){
  if(window.__V513__) return; window.__V513__ = true;
  const traj = Array.of();
  const pad = document.getElementById('astra-v511-dpad') || document.getElementById('astra-v510-dpad');
  if(pad) pad.querySelectorAll('button').forEach(b => {
    const lx = parseFloat(b.dataset.lx||0), az = parseFloat(b.dataset.az||0);
    b.addEventListener('pointerdown', () => {
      if(!lx && !az){ traj.length = 0; return; }
      traj.push({lx:lx, az:az, t:Date.now()});
      if(traj.length > 120) traj.shift();
    });
  });

  const rb = document.getElementById('dk-replay');
  if(rb){
    let rtm = null;
    rb.onclick = () => {
      if(rtm){ clearInterval(rtm); rtm = null; rb.textContent = 'REPLAY PATH (' + traj.length + ')'; return; }
      const plan = traj.length ? traj.slice() : Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0});
      let i = 0;
      rb.textContent = 'REPLAY 0/' + plan.length;
      rtm = setInterval(() => {
        if(i >= plan.length){
          clearInterval(rtm); rtm = null; rb.textContent = 'REPLAY PATH (' + traj.length + ')';
          fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:0,y:0,z:0},angular:{x:0,y:0,z:0}}})}).catch(()=>{});
          return;
        }
        const s = plan[i++];
        rb.textContent = 'REPLAY ' + i + '/' + plan.length;
        fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:s.lx,y:0,z:0},angular:{x:0,y:0,z:s.az}}})}).catch(()=>{});
      }, 160);
    };
  }

  const ramEl = document.getElementById('v508-ram2');
  const guardCard = ramEl ? ramEl.closest('.astra-glass') : null;
  if(guardCard && !document.getElementById('v513-pid-row')){
    const row = document.createElement('div');
    row.id = 'v513-pid-row';
    row.style.color = '#7dd3fc';
    row.textContent = 'WD PID: -- | SWEEPS: 0 | HEALED: 0';
    guardCard.appendChild(row);
    const poll = async () => {
      try{
        const r = await fetch('/static/v513_guard_state.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          row.textContent = 'WD PID: ' + d.pid + ' | SWEEPS: ' + d.sweeps + ' | HEALED: ' + (d.healed ? d.healed.length : 0);
        }
      }catch(e){}
    };
    poll(); setInterval(poll, 5000);
  }
})();
