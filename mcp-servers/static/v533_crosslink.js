(function(){
  if(window.__V533__) return; window.__V533__ = true;

  // 1. Live /forensic Manifest Readout in Top-Right Vault Seal Card
  const hashEl = document.getElementById('v508-hash');
  const vaultCard = hashEl ? hashEl.closest('.astra-glass') : null;
  let fRow = document.getElementById('v533-forensic-row');
  if(vaultCard && !fRow){
    fRow = document.createElement('div');
    fRow.id = 'v533-forensic-row';
    fRow.style.cssText = 'color:#00ffcc;margin-top:4px;font-size:9.5px;cursor:pointer;';
    fRow.textContent = 'FORENSIC :8090 // SYNCING...';
    fRow.onclick = () => window.open('http://localhost:8090/forensic', '_blank');
    vaultCard.appendChild(fRow);
  }

  // 2. Bottom Dock Cross-Link Button -> http://localhost:8090/forensic
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-forensic-link')){
    const btn = document.createElement('button');
    btn.id = 'dk-forensic-link';
    btn.className = 'astra-btn';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#7dd3fc';
    btn.textContent = 'FORENSIC :8090';
    btn.onclick = () => window.open('http://localhost:8090/forensic', '_blank');
    box.appendChild(btn);
  }

  async function pollForensicManifest(){
    try{
      const r = await fetch('/static/v533_forensic_manifest.json?t=' + Date.now());
      if(r.ok && fRow){
        const d = await r.json();
        const st = d.port_8090_up ? 'ONLINE' : 'STANDBY';
        fRow.style.color = d.port_8090_up ? '#4ade80' : '#facc15';
        fRow.textContent = 'FORENSIC :8090 [' + st + '] // ' + d.verified_files + ' FILES | DB:' + d.local_records + '/' + d.multichain_snapshots;
      }
    }catch(e){}
  }
  pollForensicManifest();
  setInterval(pollForensicManifest, 6000);
})();
