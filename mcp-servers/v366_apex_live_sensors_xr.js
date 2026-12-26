(function(){
  if (window.__ASTRA_V366__) return;
  window.__ASTRA_V366__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let xrState = 'SCANNING';

  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported('immersive-vr').then(ok => {
      xrState = ok ? 'WEBXR:READY' : 'WEBXR:2D-HUD';
    }).catch(() => { xrState = 'WEBXR:2D-HUD'; });
  } else {
    xrState = 'WEBXR:2D-HUD';
  }

  // Add APEX REAL-DATA & PX4/XR VERIFIER bar cleanly above v345 Temporal Dock
  const bar = document.createElement('div');
  bar.id = 'astra-v366-apex-bar';
  bar.style.cssText = 'position:fixed;bottom:148px;left:50%;transform:translateX(-50%);z-index:9995;width:92vw;max-width:450px;background:rgba(4,12,24,0.94);border:1px solid #50fa7b88;border-radius:6px;padding:3px 7px;font-family:monospace;font-size:7.8px;color:#dff9ff;display:flex;align-items:center;justify-content:space-between;gap:4px;';
  bar.innerHTML = [
    LT+'span id="v366-st" style="color:#50fa7b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;"'+GT+'APEX VERIFY: USGS/NWS/TLE + PX4 + DB...'+LT+'/span'+GT,
    LT+'button id="v366-vrf" style="background:#50fa7b22;border:1px solid #50fa7b;color:#50fa7b;font-size:7.5px;padding:1px 6px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'VERIFY LIVE'+LT+'/button'+GT
  ].join('');
  document.body.appendChild(bar);

  // Shift v359 prompt drawer slightly up so zero overlap occurs
  const drw = document.getElementById('astra-v359-drawer');
  if (drw) drw.style.bottom = '176px';

  async function verifyApex() {
    const st = document.getElementById('v366-st');
    if (st) st.textContent = 'PROBING USGS + NWS + CELESTRAK + PX4...';
    const d = await fetch('/api/v366/apex_verify').then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    if (st) {
      st.textContent = 'USGS:' + d.feeds.usgs + ' NWS:' + d.feeds.nws + ' | ' + d.px4 + ' | ' + xrState + ' | DB:' + d.db_ok;
    }
    if (window.ASTRA_BUS) {
      window.ASTRA_BUS.apexVerified = d.sig;
      window.ASTRA_BUS.xrState = xrState;
    }
  }

  document.getElementById('v366-vrf').onclick = verifyApex;
  setTimeout(verifyApex, 1000);
  setInterval(verifyApex, 15000);
})();