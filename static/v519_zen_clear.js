(function(){
  if(window.__V519__) return; window.__V519__ = true;
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-clear-traj')){
    const clr = document.createElement('button');
    clr.id = 'dk-clear-traj'; clr.className = 'astra-btn';
    clr.style.borderColor = '#f43f5e'; clr.style.color = '#fda4af';
    clr.textContent = 'CLEAR TRAJ';
    clr.onclick = () => {
      localStorage.removeItem('astra_traj_v514');
      window.__ASTRA_TRAJ__ = Array.of();
      clr.textContent = 'WIPED!';
      setTimeout(() => clr.textContent = 'CLEAR TRAJ', 1200);
    };
    box.appendChild(clr);

    const zen = document.createElement('button');
    zen.id = 'dk-hud-zen'; zen.className = 'astra-btn';
    zen.style.borderColor = '#38bdf8'; zen.style.color = '#7dd3fc';
    zen.textContent = 'HUD ZEN: OFF';
    let isZen = false;
    zen.onclick = () => {
      isZen = !isZen;
      zen.textContent = isZen ? 'HUD ZEN: ON' : 'HUD ZEN: OFF';
      Array.of('astra-v508-panels','astra-v511-htop','astra-v511-dpad').forEach(id => {
        const el = document.getElementById(id);
        if(el) el.style.display = isZen ? 'none' : '';
      });
    };
    box.appendChild(zen);
  }

  const pidRow = document.getElementById('v513-pid-row');
  if(pidRow){
    setInterval(async () => {
      try{
        const r = await fetch('/static/v513_guard_state.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          if(d.ram_pct !== undefined){
            pidRow.textContent = 'WD PID:' + d.pid + ' | SWP:' + d.sweeps + ' | RAM:' + d.ram_pct + '%';
          }
        }
      }catch(e){}
    }, 5000);
  }
})();
