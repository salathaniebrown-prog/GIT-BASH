(function(){
  if(window.__V916_FUSION__) return;
  window.__V916_FUSION__ = true;
  const box = document.createElement("div");
  box.id = "v916-triple-hud";
  box.style.cssText = "position:fixed;bottom:46px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(4,12,28,0.88);border:1px solid #00f0ff;border-radius:6px;padding:4px 10px;color:#39ff14;font:11px monospace;pointer-events:none;white-space:nowrap;box-shadow:0 0 12px rgba(0,240,255,0.35)";
  box.innerText = "V916 TRIPLE SYNC: LINKING :8371 + :8373...";
  document.body.appendChild(box);

  async function syncTriple(){
    try {
      const [r1, r2] = await Promise.all([
        fetch("http://localhost:8371/api").then(r=>r.json()),
        fetch("http://localhost:8373/").then(r=>r.json())
      ]);
      const ok = (r1.repos?.ASTRA?.ok||0)+(r1.repos?.ALSTRA?.ok||0)+(r1.repos?.["GIT-BASH"]?.ok||0);
      const err = (r1.repos?.ASTRA?.err||0)+(r1.repos?.ALSTRA?.err||0)+(r1.repos?.["GIT-BASH"]?.err||0);
      box.innerText = `V916 TRIPLE | PORTS ${r1.ports_up} | SOLAR ${r1.solar_wm2}W/m² (${r1.orbital_kw}kW) | x402 ${r2.x402?.settlements||0} | 7-MOD LOAD ${r2.htop_load?.[0]||0} | TRI-REPO ${ok} OK / ${err} ERR`;
    } catch(e) {
      box.innerText = "V916 TRIPLE: STANDBY (:8371/:8373)";
    }
  }
  syncTriple();
  setInterval(syncTriple, 3000);
})();
