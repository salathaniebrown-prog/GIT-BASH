(() => {
  if (window.__astraJetsonV119) return;
  window.__astraJetsonV119 = true;

  let precision = "TRT-INT8 (SQ)";

  const mountJetson = () => {
    const card = document.getElementById("astra-sim2real-v115");
    if (!card || document.getElementById("jetson-119-box")) return;

    const box = document.createElement("div");
    box.id = "jetson-119-box";
    box.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(179,136,255,0.35);font-size:8.5px;";
    box.innerHTML = `
      <div style="color:#00e676;font-weight:bold;">JETSON ORIN // DOCKER + TRT-INT8</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;margin-top:2px;">
        <span>RUNTIME</span><span style="color:#84ffff;">NVIDIA-DOCKER (--ipc=host)</span>
        <span>ENGINE</span><span id="trt-prec" style="color:#ffd740;">TRT-INT8 (SQ)</span>
        <span>CALIB CACHE</span><span style="color:#00e676;">ENTROPY_V2 (256 FRAMES)</span>
      </div>
      <button id="btn-trt-119" style="width:100%;margin-top:4px;padding:2px;background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">QUANT: TRT-INT8</button>
    `;
    card.appendChild(box);

    document.getElementById("btn-trt-119").onclick = (e) => {
      precision = precision === "TRT-INT8 (SQ)" ? "W4A16-AWQ" : "TRT-INT8 (SQ)";
      e.target.textContent = `QUANT: ${precision.split(" ").at(0)}`;
      document.getElementById("trt-prec").textContent = precision;
    };
  };

  setTimeout(mountJetson, 900);
  setInterval(mountJetson, 2500);
})();
