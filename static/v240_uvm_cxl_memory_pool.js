(function () {
  const ID = 'astra-uvm-cxl-v240';
  if (document.getElementById(ID)) document.getElementById(ID).remove();
  const st = { modelSize: '72B-VLA-FP8', vramGB: 46.4, hostRamGB: 18.2, cxlPoolGB: 64.0, pageFaultsSec: 1240, policy: 'AUTO_MIGRATE', t: 0 };
  const policies = ['AUTO_MIGRATE', 'PIN_KV_VRAM', 'CXL_SPILLOVER'];
  let idx = 0;
  window.cycleUvmPolicy = () => { idx = (idx + 1) % policies.length; st.policy = policies[idx]; };
  const hud = document.createElement('div');
  hud.id = ID;
  hud.style.cssText = 'position:fixed;top:358px;left:14px;width:255px;background:rgba(4,11,20,0.92);border:1px solid #00f0ff55;border-left:3px solid #ff9d00;color:#d8f8ff;font-family:monospace;font-size:9px;padding:7px;z-index:9999;';
  document.body.appendChild(hud);
  function loop() {
    st.t += 0.045;
    const shift = Math.sin(st.t * 0.7) * 7.5;
    const vram = +(st.vramGB + (st.policy === 'PIN_KV_VRAM' ? 4.5 : shift)).toFixed(1);
    const cxl = +(st.cxlPoolGB + (st.policy === 'CXL_SPILLOVER' ? 14.0 : -shift)).toFixed(1);
    const highSpill = cxl >= 70.0 || st.policy === 'CXL_SPILLOVER';
    if (typeof window.setAstraEdgeFailover === 'function') window.setAstraEdgeFailover(highSpill);
    const total = +(vram + st.hostRamGB + cxl).toFixed(1);
    const faults = Math.max(120, Math.round(st.pageFaultsSec + Math.cos(st.t) * 210 + (highSpill ? 480 : 0)));
    const cxlCol = highSpill ? '#ff3366' : '#c084fc';
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#ff9d00">UVM 64-BIT // CXL 3.0 [v242]</b><button onclick="window.cycleUvmPolicy()" style="background:#ff9d0022;border:1px solid #ff9d00;color:#ff9d00;font-family:monospace;font-size:8px;padding:1px 4px;">POLICY</button></div><div>MODEL: <span style="color:#00ffcc">${st.modelSize}</span> [${total} GB]</div><div>TIER-0 VRAM: <span style="color:#a6ff00">${vram} GB</span> | DDR5: <span style="color:#00ffcc">${st.hostRamGB} GB</span></div><div>TIER-2 CXL:  <span style="color:${cxlCol}">${cxl} GB</span> ${highSpill ? '[SPILL->DC]' : '[0x7FFF..FFFF]'}</div><div>PAGE MIGR:   <span style="color:#00ffcc">${faults} pg/s</span> // <span style="color:#ff9d00">${st.policy}</span></div>`;
    requestAnimationFrame(loop);
  }
  loop();
})();
