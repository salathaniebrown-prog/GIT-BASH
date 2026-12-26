(function(){
  if (window.__ASTRA_V372__) return;
  window.__ASTRA_V372__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  const wfs = Array.of('NF4-405B->QUAD-BRAIN', 'STEALTH->ROS2-IK->VCF', 'TLE->DSN->WAL-FORK');
  let wIdx = 0;

  window.ASTRA_MESH_UNIFIED = { schema: 'astra.mesh3d.v372', data: null };

  const pill = document.createElement('div');
  pill.id = 'astra-v372-unified-pill';
  pill.style.cssText = 'position:fixed;top:162px;left:10px;width:198px;z-index:9994;background:rgba(5,14,28,0.94);border:1px solid #00f0ffaa;border-radius:6px;padding:4px 7px;font-family:monospace;font-size:7.6px;color:#e6f9ff;box-shadow:0 0 12px rgba(0,240,255,0.2);';
  pill.innerHTML = [
    LT+'div style="display:flex;justify-content:space-between;color:#00f0ff;font-weight:bold;"'+GT,
      LT+'span'+GT+'UNIFIED MESH-3D // v372'+LT+'/span'+GT,
      LT+'span id="v372-sig" style="color:#50fa7b;"'+GT+'JSON:OK'+LT+'/span'+GT,
    LT+'/div'+GT,
    LT+'div id="v372-wf" style="color:#ffd280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:2px 0;"'+GT+'WF: NF4-405B-&gt;QUAD-BRAIN'+LT+'/div'+GT,
    LT+'div style="display:flex;gap:3px;"'+GT,
      LT+'button id="v372-cyc" style="flex:1;background:#bd93f922;border:1px solid #bd93f9;color:#e0c3fc;font-size:7.2px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'WF+'+LT+'/button'+GT,
      LT+'button id="v372-run" style="flex:1;background:#50fa7b22;border:1px solid #50fa7b;color:#50fa7b;font-size:7.2px;padding:1px 4px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'EXEC BUS'+LT+'/button'+GT,
      LT+'button id="v372-jsn" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:7.2px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'3D JSON'+LT+'/button'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(pill);

  async function syncMeshBus(wfName) {
    const q = wfName || 'MESH-SYNC';
    const d = await fetch('/api/v372/mesh_bus?wf=' + encodeURIComponent(q), { keepalive: true }).then(r => r.json()).catch(() => null);
    if (!d) return;
    window.ASTRA_MESH_UNIFIED.data = d;
    if (window.ASTRA_BUS) window.ASTRA_BUS.mesh3d = d;
    const sEl = document.getElementById('v372-sig');
    const wEl = document.getElementById('v372-wf');
    if (sEl) sEl.textContent = d.sig;
    if (wEl) wEl.textContent = 'WF: ' + wfs.at(wIdx) + ' (' + d.scene_3d.wal_frames + 'f)';
  }

  document.getElementById('v372-cyc').onclick = () => {
    wIdx = (wIdx + 1) % wfs.length;
    syncMeshBus('MESH-SYNC');
  };
  document.getElementById('v372-run').onclick = () => syncMeshBus(wfs.at(wIdx));
  document.getElementById('v372-jsn').onclick = () => {
    const res360 = document.getElementById('v360-res');
    if (res360 && window.ASTRA_MESH_UNIFIED.data) {
      res360.style.color = '#7ef9ff';
      res360.textContent = JSON.stringify(window.ASTRA_MESH_UNIFIED.data.scene_3d);
    }
  };

  setTimeout(() => syncMeshBus('MESH-SYNC'), 900);
  setInterval(() => syncMeshBus('MESH-SYNC'), 5000);
})();