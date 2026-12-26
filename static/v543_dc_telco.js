(function(){
  if(window.__V543__) return; window.__V543__ = true;

  // 1. Self-mount DC HALL & AISLE JUMP buttons and default Datacenter Hall ON
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  const dcCanvas = document.getElementById('v540-dc-canvas');
  let hallOn = true;
  if(dcCanvas) dcCanvas.style.display = 'block';

  if(box && !document.getElementById('dk-dc-hall')){
    const hBtn = document.createElement('button');
    hBtn.id = 'dk-dc-hall'; hBtn.className = 'astra-btn';
    hBtn.style.borderColor = '#00ffcc'; hBtn.style.color = '#00ffcc';
    hBtn.textContent = 'DC HALL: ON';
    hBtn.onclick = () => {
      hallOn = !hallOn;
      if(dcCanvas) dcCanvas.style.display = hallOn ? 'block' : 'none';
      hBtn.textContent = hallOn ? 'DC HALL: ON' : 'DC HALL: OFF';
    };
    box.appendChild(hBtn);

    const jBtn = document.createElement('button');
    jBtn.id = 'dk-dc-jump'; jBtn.className = 'astra-btn';
    jBtn.style.borderColor = '#facc15'; jBtn.style.color = '#fde047';
    jBtn.textContent = 'AISLE JUMP';
    jBtn.onclick = () => {
      hallOn = true;
      if(dcCanvas) dcCanvas.style.display = 'block';
      hBtn.textContent = 'DC HALL: ON';
      window.__DC_STEP__ = (window.__DC_STEP__ || 0) + 1.5;
    };
    box.appendChild(jBtn);
  }

  // 2. Open RAN Multi-Operator Telco Cloud Card (2,048+ Shared 4G Sites)
  const panels = document.getElementById('astra-v508-panels');
  const rightCol = panels ? panels.children[1] : null;
  if(rightCol && !document.getElementById('v543-telco-card')){
    const card = document.createElement('div');
    card.id = 'v543-telco-card';
    card.className = 'astra-glass';
    card.style.borderColor = 'rgba(0, 255, 204, 0.55)';
    card.innerHTML =
      '<div class="astra-title">[OPEN-RAN TELCO CLOUD // MOCN]</div>' +
      '<div id="v543-sites">4G SITES: <span style="color:#4ade80">2,084 SHARED</span> | 4 OPS</div>' +
      '<div id="v543-bw">DL: 158.4 Gbps | C-PLANE: 7.8ms</div>' +
      '<div style="color:#7dd3fc;font-size:9px;">VENDOR LOCK: NONE (CLOUD-NATIVE EPC)</div>';
    rightCol.appendChild(card);

    async function pollTelco(){
      try{
        const r = await fetch('/static/v543_telco_cloud.json?t=' + Date.now());
        if(r.ok){
          const d = await r.json();
          document.getElementById('v543-sites').innerHTML =
            '4G SITES: <span style="color:#4ade80">' + d.shared_4g_sites + ' SHARED</span> | ' + d.operators + ' OPS';
          document.getElementById('v543-bw').textContent =
            'DL: ' + d.total_dl_gbps + ' Gbps | C-PLANE: ' + d.cplane_ms + 'ms';
        }
      }catch(e){}
    }
    pollTelco(); setInterval(pollTelco, 5000);
  }
})();
