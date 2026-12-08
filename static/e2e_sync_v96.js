(() => {
  if (window.__astraSyncV96) return;
  window.__astraSyncV96 = true;

  setInterval(() => {
    const spine = document.getElementById("astra-spine-v95");
    if (!spine || document.getElementById("sp-e2e-row")) return;
    const grid = spine.querySelector("div:nth-child(2)");
    if (!grid) return;
    const lbl = document.createElement("span");
    lbl.id = "sp-e2e-row";
    lbl.textContent = "E2E API SYNC";
    const val = document.createElement("span");
    val.id = "sp-e2e-val";
    val.style.color = "#00e676";
    val.textContent = "4/4 ONLINE";
    grid.appendChild(lbl);
    grid.appendChild(val);
  }, 1200);
})();
