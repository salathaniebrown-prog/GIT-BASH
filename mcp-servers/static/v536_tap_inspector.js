(function(){
  if(window.__V536__) return; window.__V536__ = true;
  const slots = Array.of(
    {p:'8330',m:'ASTRA-177B',ang:-1.5708,col:'#00ffcc'},
    {p:'8335',m:'OPENVLA-7B',ang:-0.3142,col:'#4ade80'},
    {p:'8340',m:'PQC-KEM1024',ang:0.9425,col:'#facc15'},
    {p:'8350',m:'HDC-10KBIT',ang:2.1991,col:'#a78bfa'},
    {p:'8090',m:'FORENSIC-AST',ang:3.4558,col:'#38bdf8'}
  );
  const box = document.createElement('div');
  box.id = 'v536-port-inspector';
  Object.assign(box.style, {
    position:'fixed', bottom:'48px', left:'10px', width:'235px', display:'none',
    background:'rgba(4,15,24,0.94)', border:'1px solid #00ffcc', borderRadius:'6px',
    padding:'8px 10px', color:'#cffafe', fontFamily:'monospace', fontSize:'9.5px',
    zIndex:'10003', boxShadow:'0 0 16px rgba(0,255,204,0.3)'
  });
  document.body.appendChild(box);

  window.addEventListener('pointerdown', async (ev) => {
    if(ev.target && ev.target.closest && ev.target.closest('.astra-glass, #astra-v509-dock, #astra-v511-dpad, #v536-port-inspector')) return;
    const x0 = innerWidth * 0.5, y0 = innerHeight * 0.48, R = Math.min(x0, y0) * 0.62;
    const hit = slots.find(s => Math.hypot(ev.clientX - (x0 + Math.cos(s.ang)*R), ev.clientY - (y0 + Math.sin(s.ang)*R*0.76)) < 38);
    if(!hit){ box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.style.borderColor = hit.col;
    box.innerHTML = '<div style="color:'+hit.col+';font-weight:bold;">[:'+hit.p+' // '+hit.m+']</div><div>Fetching live artifact...</div>';
    try{
      const r = await fetch('http://localhost:' + hit.p + '/artifact?t=' + Date.now());
      const data = await r.json();
      const pretty = JSON.stringify(data, null, 2);
      box.innerHTML = '<div style="color:'+hit.col+';font-weight:bold;margin-bottom:4px;">[:'+hit.p+' // '+hit.m+']</div>' +
        '<pre style="margin:0;white-space:pre-wrap;color:#e2e8f0;font-size:9px;">' + pretty + '</pre>' +
        '<button id="v536-dl" class="astra-btn" style="margin-top:6px;width:100%;">DOWNLOAD ARTIFACT (.JSON)</button>';
      document.getElementById('v536-dl').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(Array.of(pretty), {type:'application/json'}));
        a.download = 'artifact_' + hit.p + '_' + Date.now() + '.json';
        a.click();
      };
    }catch(e){
      box.innerHTML += '<div style="color:#f43f5e;">Port unreachable</div>';
    }
  });
})();
