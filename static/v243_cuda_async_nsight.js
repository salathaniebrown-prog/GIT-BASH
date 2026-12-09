(function () {
  const ID = 'astra-cuda-nsight-v243';
  if (document.getElementById(ID)) document.getElementById(ID).remove();
  const st = {
    streams: 4,
    mode: 'ASYNC_PREFETCH', // 'ASYNC_PREFETCH' | 'SYNC_BLOCKING' | 'GRAPH_CAPTURE'
    smUtil: 97.4,
    dmaOverlap: 94.2,
    latencyMs: 0.42,
    t: 0
  };
  const modes = ['ASYNC_PREFETCH', 'SYNC_BLOCKING', 'GRAPH_CAPTURE'];
  let idx = 0;
  window.cycleCudaStreamMode = () => { idx = (idx + 1) % modes.length; st.mode = modes[idx]; };
  const hud = document.createElement('div');
  hud.id = ID;
  hud.style.cssText = 'position:fixed;top:468px;left:14px;width:255px;background:rgba(4,11,20,0.92);border:1px solid #76b90066;border-left:3px solid #76b900;color:#d8f8ff;font-family:monospace;font-size:9px;padding:7px;z-index:9999;';
  document.body.appendChild(hud);
  function loop() {
    st.t += 0.06;
    const sync = st.mode === 'SYNC_BLOCKING';
    const graph = st.mode === 'GRAPH_CAPTURE';
    const sm = +(sync ? 54.0 + Math.sin(st.t) * 6 : (graph ? 99.1 : 96.8 + Math.cos(st.t) * 1.1)).toFixed(1);
    const overlap = sync ? 12 : (graph ? 99 : 94);
    const lat = +(sync ? 3.85 + Math.abs(Math.sin(st.t)) * 1.4 : (graph ? 0.18 : 0.42 + Math.cos(st.t) * 0.06)).toFixed(2);
    const bar = (ph, col) => {
      const w = 22 + Math.round(Math.abs(Math.sin(st.t + ph)) * 28);
      return `<span style="display:inline-block;width:${w}px;height:5px;background:${col};margin-right:2px;"></span>`;
    };
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#76b900">CUDA STREAMS // NSIGHT [v243]</b><button onclick="window.cycleCudaStreamMode()" style="background:#76b90022;border:1px solid #76b900;color:#a6ff00;font-family:monospace;font-size:8px;padding:1px 4px;">QUEUE</button></div><div>SM UTIL: <span style="color:${sync ? '#ff3366' : '#a6ff00'}">${sm}%</span> | DMA OVERLAP: <span style="color:#00ffcc">${overlap}%</span></div><div>WS KERNEL LAT: <span style="color:${sync ? '#ffaa00' : '#00ffcc'}">${lat} ms</span> // <span style="color:#76b900">${st.mode}</span></div><div style="margin-top:4px;border-top:1px solid #00f0ff22;padding-top:3px;font-size:8px;color:#88cce0;"><div>CPU_API: ${bar(0,'#00f0ff')}${bar(1.2,'#00f0ff')}${bar(2.4,'#00f0ff')}</div><div>H2D_DMA: ${bar(0.5,'#c084fc')}${bar(1.8,'#c084fc')}${bar(3.1,'#c084fc')}</div><div>GPU_KRN: ${bar(0.8,'#76b900')}${bar(2.0,'#76b900')}${bar(3.3,'#76b900')}</div></div>`;
    requestAnimationFrame(loop);
  }
  loop();
})();
