(function(){
  if (window.__ASTRA_V365__) return;
  window.__ASTRA_V365__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let modalOpen = false;

  // Add AUDIT & CODE button to v363/v364 Forge Card
  const benchBox = document.getElementById('astra-v364-bench-box');
  if (benchBox && benchBox.lastElementChild) {
    const btn = document.createElement('button');
    btn.id = 'v365-aud-btn';
    btn.style.cssText = 'flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:7.6px;padding:2px;border-radius:3px;cursor:pointer;font-weight:bold;';
    btn.textContent = 'AUDIT & CODE';
    btn.onclick = () => toggleModal(true);
    benchBox.lastElementChild.appendChild(btn);
  }

  // Real-Time SQLite WAL Audit & Forged Code Inspector Modal
  const modal = document.createElement('div');
  modal.id = 'astra-v365-audit-modal';
  modal.style.cssText = 'display:none;position:fixed;top:164px;left:50%;transform:translateX(-50%);z-index:9999;width:92vw;max-width:460px;background:rgba(4,11,22,0.97);border:1px solid #00f0ffaa;border-radius:8px;padding:8px 10px;font-family:monospace;font-size:8.4px;color:#e6f9ff;box-shadow:0 0 26px rgba(0,240,255,0.35);';
  modal.innerHTML = [
    LT+'div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e4b6e;padding-bottom:4px;margin-bottom:5px;"'+GT,
      LT+'span style="color:#00f0ff;font-weight:bold;"'+GT+'REAL-TIME SQLITE WAL AUDIT // FORGED CODE'+LT+'/span'+GT,
      LT+'button id="v365-cls" style="background:#ff557733;border:1px solid #ff5577;color:#ff8da1;font-size:8px;padding:1px 6px;border-radius:3px;cursor:pointer;"'+GT+'CLOSE [X]'+LT+'/button'+GT,
    LT+'/div'+GT,
    LT+'div style="color:#ffd280;font-weight:bold;margin-bottom:2px;"'+GT+'LIVE BENCHMARKS &amp; FORGED MODULES:'+LT+'/div'+GT,
    LT+'div id="v365-bnch" style="color:#50fa7b;background:rgba(0,0,0,0.4);padding:4px;border-radius:4px;margin-bottom:5px;white-space:pre-wrap;"'+GT+'Streaming SQLite telemetry...'+LT+'/div'+GT,
    LT+'div style="color:#ff79c6;font-weight:bold;margin-bottom:2px;"'+GT+'LATEST FORGED PYTHON SOURCE:'+LT+'/div'+GT,
    LT+'pre id="v365-code" style="margin:0 0 5px 0;max-height:84px;overflow:auto;color:#cbf3f0;background:rgba(0,0,0,0.5);border:1px solid #1e4b6e;padding:4px;border-radius:4px;font-size:7.8px;"'+GT+'Loading source...'+LT+'/pre'+GT,
    LT+'div style="color:#8be9fd;font-weight:bold;margin-bottom:2px;"'+GT+'LIVE TEMPORAL_FRAMES AUDIT STREAM:'+LT+'/div'+GT,
    LT+'div id="v365-evts" style="max-height:76px;overflow-y:auto;color:#dff9ff;background:rgba(0,0,0,0.4);padding:4px;border-radius:4px;line-height:1.3;"'+GT+'Syncing frames...'+LT+'/div'+GT
  ].join('');
  document.body.appendChild(modal);

  function toggleModal(show) {
    modalOpen = show;
    modal.style.display = modalOpen ? 'block' : 'none';
    if (modalOpen) pollAudit();
  }
  document.getElementById('v365-cls').onclick = () => toggleModal(false);

  // Hook /audit command into v360 live CMD> bar
  const inp360 = document.getElementById('v360-inp');
  const go360 = document.getElementById('v360-go');
  if (inp360 && go360) {
    const prev = go360.onclick;
    go360.onclick = () => {
      if (inp360.value.trim().toLowerCase() === '/audit') {
        inp360.value = '';
        toggleModal(!modalOpen);
        return;
      }
      if (prev) prev();
    };
  }

  async function pollAudit() {
    if (!modalOpen) return;
    const d = await fetch('/api/v365/audit_stream').then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    const bEl = document.getElementById('v365-bnch');
    const cEl = document.getElementById('v365-code');
    const eEl = document.getElementById('v365-evts');
    if (bEl) {
      const topB = d.benches && d.benches.length ? d.benches.at(0) : null;
      const bStr = topB ? ('MODS: ' + topB.cnt + ' | AVG: ' + topB.us + 'us | EVO: ' + topB.evo + ' [' + topB.sig + ']') : 'No benchmarks yet';
      const fStr = d.forged && d.forged.length ? d.forged.map(f => f.bp + ' (' + f.dom + ')').join(' | ') : 'None';
      bEl.textContent = bStr + '
FORGED: ' + fStr;
    }
    if (cEl) cEl.textContent = d.code;
    if (eEl && d.events) {
      eEl.textContent = d.events.map(e => '#' + e.seq + ' [' + e.sig + '] ' + e.ev).join('
');
    }
  }
  setInterval(pollAudit, 1500);
})();