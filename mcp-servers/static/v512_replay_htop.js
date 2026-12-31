(function(){
  if(window.__V512__) return; window.__V512__ = true;
  const old = document.getElementById('astra-v510-htop'); if(old) old.remove();
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',top:'148px',left:'10px',width:'222px',height:'136px',pointerEvents:'none',zIndex:'9998',borderRadius:'6px',background:'rgba(4,14,22,0.82)',border:'1px solid rgba(0,255,204,0.4)'});
  document.body.appendChild(cv);
  const cx = cv.getContext('2d');
  let mods = Array.of({name:'ASTRA-177B',rss_mb:48,pct:0.54,col:'#00ffcc'});
  async function syncProc(){
    try{ const r=await fetch('/static/live_proc_htop_v511.json?t='+Date.now()); if(r.ok){ const d=await r.json(); if(Array.isArray(d.models)) mods=d.models; } }catch(e){}
  }
  syncProc(); setInterval(syncProc, 5000);
  function draw(){
    cv.width=222; cv.height=136; cx.clearRect(0,0,222,136);
    cx.font='bold 9px monospace'; cx.fillStyle='#00ffcc'; cx.fillText('7-MODEL LIVE /PROC RSS HTOP',7,12);
    mods.forEach((m,i)=>{
      const y=25+i*15, p=Math.min(0.98,Math.max(0.1,m.pct||0.2));
      cx.font='8.5px monospace'; cx.fillStyle='#cffafe'; cx.fillText(m.name,7,y);
      cx.fillStyle='rgba(255,255,255,0.1)'; cx.fillRect(78,y-6.5,76,6.5);
      cx.fillStyle=m.col||'#00ffcc'; cx.fillRect(78,y-6.5,Math.round(76*p),6.5);
      cx.fillStyle='#fde68a'; cx.fillText(Math.round(m.rss_mb||0)+'M',159,y);
      cx.fillStyle='#7dd3fc'; cx.fillText(Math.round(p*100)+'%',193,y);
    });
    requestAnimationFrame(draw);
  }
  draw();
  const dock = document.getElementById('astra-v509-dock');
  if(dock && dock.firstElementChild && !document.getElementById('dk-replay')){
    const rb = document.createElement('button');
    rb.id='dk-replay'; rb.className='astra-btn'; rb.textContent='REPLAY PATH';
    rb.style.borderColor='#a78bfa'; rb.style.color='#ddd6fe';
    let rtm=null;
    rb.onclick=()=>{
      if(rtm){ clearInterval(rtm); rtm=null; rb.textContent='REPLAY PATH'; return; }
      const btns=Array.from(document.querySelectorAll('#astra-v510-dpad button'));
      const seq=Array.of(0,2,0,1,0); let step=0;
      rb.textContent='REPLAYING...';
      rtm=setInterval(()=>{
        if(step>=seq.length){ clearInterval(rtm); rtm=null; rb.textContent='REPLAY PATH'; if(btns[2]) btns[2].dispatchEvent(new PointerEvent('pointerdown')); return; }
        const b=btns[seq[step++]]; if(b){ b.dispatchEvent(new PointerEvent('pointerdown')); setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup')),180); }
      },260);
    };
    dock.firstElementChild.appendChild(rb);
  }
})();
