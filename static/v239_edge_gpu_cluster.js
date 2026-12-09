(function () {
  const ID = 'astra-edge-gpu-v239';
  if (document.getElementById(ID)) document.getElementById(ID).remove();
  const st = {
    edgeNode: 'reComputer-Orin-64G',
    asusPart: 'ASUS-IoT-RTX6000-MIG[2/4]',
    pcieLink: 'PCIe-Gen5 x16 [128GB/s]',
    vramUsed: 41.2,
    vramPool: 112.0,
    wsPayloads: 1420,
    clusterMode: 'HYBRID_EDGE_DC',
    autoTriggered: false,
    t: 0
  };
  const modes = ['EDGE_ONLY', 'HYBRID_EDGE_DC', 'GLOBAL_FAILOVER'];
  let idx = 1;
  window.cycleEdgeCluster = () => {
    st.autoTriggered = false;
    idx = (idx + 1) % modes.length;
    st.clusterMode = modes[idx];
  };
  window.setAstraEdgeFailover = (active) => {
    if (active && st.clusterMode !== 'GLOBAL_FAILOVER') {
      st.clusterMode = 'GLOBAL_FAILOVER';
      st.autoTriggered = true;
      idx = 2;
    } else if (!active && st.autoTriggered) {
      st.clusterMode = 'HYBRID_EDGE_DC';
      st.autoTriggered = false;
      idx = 1;
    }
  };
  const hud = document.createElement('div');
  hud.id = ID;
  hud.style.cssText = 'position:fixed;top:245px;left:14px;width:255px;background:rgba(4,11,20,0.92);border:1px solid #00f0ff55;border-left:3px solid #00ffcc;color:#d8f8ff;font-family:monospace;font-size:9px;padding:7px;z-index:9999;';
  document.body.appendChild(hud);
  function loop() {
    st.t += 0.04;
    const pool = st.clusterMode === 'GLOBAL_FAILOVER' ? 256.0 : st.vramPool;
    const vram = +(st.vramUsed + Math.sin(st.t * 0.6) * 2.4).toFixed(1);
    const pct = Math.round((vram / pool) * 100);
    const rate = st.wsPayloads + Math.round(Math.cos(st.t) * 85) + (st.autoTriggered ? 640 : 0);
    const col = st.clusterMode === 'EDGE_ONLY' ? '#00ffcc' : st.clusterMode === 'HYBRID_EDGE_DC' ? '#76b900' : '#ff3366';
    const tag = st.autoTriggered ? 'GLOBAL_FAILOVER [UVM]' : st.clusterMode;
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#00ffcc">EDGE GPU // PCIe POOL [v239]</b><button onclick="window.cycleEdgeCluster()" style="background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-family:monospace;font-size:8px;padding:1px 4px;">ROUTE</button></div><div>EDGE: <span style="color:#a6ff00">${st.edgeNode}</span></div><div>VIRT: <span style="color:#00ffcc">${st.asusPart}</span></div><div>FABRIC: <span style="color:#c084fc">${st.pcieLink}</span></div><div>VRAM POOL: <span style="color:#a6ff00">${vram}/${pool} GB (${pct}%)</span></div><div>WS BUS: <span style="color:#00ffcc">${rate} msg/s</span> // <span style="color:${col}">${tag}</span></div>`;
    requestAnimationFrame(loop);
  }
  loop();
})();
