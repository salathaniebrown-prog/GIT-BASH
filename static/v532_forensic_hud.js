(function(){
  if(window.__V532_FORENSIC__) return; window.__V532_FORENSIC__ = true;

  const bar = document.createElement('div');
  bar.id = 'v532-forensic-bar';
  Object.assign(bar.style, {
    background:'rgba(4,16,24,0.94)', border:'1px solid #00ffcc', borderRadius:'6px',
    padding:'10px 12px', margin:'10px 0 14px 0', color:'#cffafe', fontFamily:'monospace',
    fontSize:'11px', boxShadow:'0 0 16px rgba(0,255,204,0.18)'
  });
  const h1 = document.querySelector('h1, h2') || document.body.firstElementChild;
  if(h1 && h1.parentNode) h1.parentNode.insertBefore(bar, h1.nextSibling);
  else document.body.prepend(bar);

  async function refreshForensic(){
    let d = null;
    try{
      const r = await fetch('http://localhost:8321/static/v532_port_matrix.json?t=' + Date.now());
      if(r.ok) d = await r.json();
    }catch(e){}
    if(!d) return;

    const pills = d.ports.map(p =>
      '<span style="display:inline-block;margin:2px 4px 2px 0;padding:2px 6px;border-radius:3px;' +
      'border:1px solid ' + (p.up ? '#4ade80' : '#facc15') + ';color:' + (p.up ? '#4ade80' : '#fde047') + ';">' +
      ':' + p.port + ' ' + (p.up ? 'ONLINE' : p.status) + '</span>'
    ).join('');

    bar.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
      '<strong style="color:#00ffcc;">[ALSTRA v532 // LIVE PORT-TO-WORKFLOW MATRIX: ' + d.up + '/' + d.total + ' BOUND | RAM: ' + d.ram_pct + '%]</strong>' +
      '<div>' +
      '<button id="v532-rebind" style="background:rgba(0,255,204,0.16);border:1px solid #00ffcc;color:#00ffcc;padding:3px 8px;border-radius:4px;cursor:pointer;font-family:monospace;margin-right:6px;">REBIND ALL PORTS</button>' +
      '<a href="http://localhost:8321" target="_blank" style="background:rgba(56,189,248,0.18);border:1px solid #38bdf8;color:#7dd3fc;padding:3px 8px;border-radius:4px;text-decoration:none;font-family:monospace;">OPEN :8321 5D COCKPIT</a>' +
      '</div></div>' +
      '<div>' + pills + '</div>';

    document.getElementById('v532-rebind').onclick = async (ev) => {
      ev.target.textContent = 'BINDING...';
      try{ await fetch('http://localhost:8321/rebind_ports'); }catch(e){}
      setTimeout(refreshForensic, 1200);
    };

    // Populate Section 2 (Local Verified Commit Chain)
    document.querySelectorAll('h2,h3,div,p').forEach(el => {
      if(el.textContent && el.textContent.includes('2. GitHub Verified Commit Chain')){
        let box = document.getElementById('v532-commit-box');
        if(!box){
          box = document.createElement('div');
          box.id = 'v532-commit-box';
          box.style.cssText = 'background:rgba(4,16,24,0.85);border:1px solid #38bdf8;padding:8px 10px;border-radius:4px;margin:6px 0 12px 0;color:#bae6fd;font-family:monospace;font-size:11px;';
          el.insertAdjacentElement('afterend', box);
        }
        box.innerHTML = '<div style="color:#38bdf8;font-weight:bold;margin-bottom:3px;">LOCAL SOVEREIGN MERKLE CHAIN (OFF-DEVICE PUSH DISABLED):</div>' +
          d.commits.map(c => '<div>✓ ' + c + '</div>').join('');
      }
    });
  }
  refreshForensic();
  setInterval(refreshForensic, 6000);
})();
