(function() {
  function mountCmdBar() {
    if (!document.getElementById("astra-pbr-v315")) { setTimeout(mountCmdBar, 200); return; }
    const old = document.getElementById("astra-cmdbar-v318");
    if (old) old.remove();

    const bar = document.createElement("div");
    bar.id = "astra-cmdbar-v318";
    bar.style.cssText = "position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:8px;background:rgba(3,10,20,0.88);border:1px solid #00f5ff;border-radius:10px;padding:6px 12px;backdrop-filter:blur(6px);box-shadow:0 0 16px rgba(0,245,255,0.25);";

    const camLabels = Array.of("CAM:ORBIT", "CAM:UNITREE", "CAM:CORE", "CAM:TOP");
    let camIdx = 0, radarOn = true, fansOn = true;

    function mkBtn(txt, borderCol) {
      const b = document.createElement("button");
      b.textContent = txt;
      b.style.cssText = "background:#061828;color:#00f5ff;border:1px solid " + borderCol + ";border-radius:6px;padding:5px 10px;font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;";
      return b;
    }

    const bCam = mkBtn(camLabels[0], "#00f5ff");
    const bRad = mkBtn("RADAR:ON", "#00f5ff");
    const bFan = mkBtn("5K-FANS:ON", "#00f5ff");
    const bShd = mkBtn("SHED", "#ffaa00");
    bShd.style.color = "#ffaa00";

    bCam.onclick = () => {
      camIdx = (camIdx + 1) % 4;
      bCam.textContent = camLabels[camIdx];
      window.dispatchEvent(new Event("astra-cmd-cam"));
    };
    bRad.onclick = () => {
      radarOn = !radarOn;
      bRad.textContent = radarOn ? "RADAR:ON" : "RADAR:OFF";
      bRad.style.opacity = radarOn ? "1" : "0.55";
      window.dispatchEvent(new Event("astra-cmd-radar"));
    };
    bFan.onclick = () => {
      fansOn = !fansOn;
      bFan.textContent = fansOn ? "5K-FANS:ON" : "5K-FANS:OFF";
      bFan.style.opacity = fansOn ? "1" : "0.55";
      window.dispatchEvent(new Event("astra-cmd-fans"));
    };
    bShd.onclick = () => {
      bShd.textContent = "SHED...";
      fetch("http://localhost:8325/api/sovereign_v307").then(r => r.json()).then(d => {
        bShd.textContent = "FREE:" + d.ram_free_mb + "M";
        setTimeout(() => { bShd.textContent = "SHED"; }, 2500);
      }).catch(() => { bShd.textContent = "SHED"; });
    };

    bar.append(bCam, bRad, bFan, bShd);
    document.body.appendChild(bar);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountCmdBar);
  else mountCmdBar();
})();
