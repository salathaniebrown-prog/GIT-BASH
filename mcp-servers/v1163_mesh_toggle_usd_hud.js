(function () {
  if (document.getElementById("astra-v1163-usd-btn")) return;

  const KEY = "astra_v1157_meshes_visible";
  const ALL_MESH_KEYS = Array.of(
    "__astraV1153ByteMesh",
    "__astraV1154CompilerMesh",
    "__astraV1155TargetMesh",
    "__astraV1158OrbitalMesh",
    "__astraV1159CfsMesh",
    "__astraV1160SbPulseMesh",
    "__astraV1161DevBoardMesh",
    "__astraV1162Nos3TwinMesh"
  );

  function syncAllMeshesVisibility() {
    let vis = true;
    try { vis = localStorage.getItem(KEY) !== "0"; } catch (e) {}
    ALL_MESH_KEYS.forEach(function (k) {
      if (window[k]) window[k].visible = vis;
    });
  }

  function mountUsdExportButton() {
    const drawer = document.getElementById("astra-v1156-drawer-body");
    if (!drawer || !drawer.firstElementChild) return false;
    if (document.getElementById("astra-v1163-usd-btn")) return true;

    const existingToggle = document.getElementById("astra-v1157-mesh-toggle");
    if (existingToggle && !existingToggle.__v1163Bound) {
      existingToggle.__v1163Bound = true;
      existingToggle.addEventListener("click", function () {
        setTimeout(syncAllMeshesVisibility, 20);
      });
    }

    const usdBtn = document.createElement("button");
    usdBtn.id = "astra-v1163-usd-btn";
    usdBtn.textContent = "EXPORT .USDA LAYER";
    usdBtn.style.cssText = "background:#091c2e;color:#38bdf8;border:1px solid #38bdf8;border-radius:4px;padding:2px 7px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;margin-left:6px;";
    usdBtn.onclick = async function () {
      usdBtn.textContent = "EXPORTING .USDA...";
      try {
        const r = await fetch("http://localhost:8335/api/v1163/export_usd");
        const d = await r.json();
        if (d.usda_content) {
          const blob = new Blob(Array.of(d.usda_content), { type: "text/plain;charset=utf-8" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "astra_v1163_cockpit_layer.usda";
          a.click();
        }
        usdBtn.textContent = ".USDA SAVED (" + (d.prim_count || 8) + " PRIMS)";
      } catch (e) {
        usdBtn.textContent = ".USDA EXPORT ERROR";
      }
      setTimeout(function () { usdBtn.textContent = "EXPORT .USDA LAYER"; }, 2500);
    };

    drawer.firstElementChild.appendChild(usdBtn);
    syncAllMeshesVisibility();
    return true;
  }

  let tries = 0;
  const iv = setInterval(function () {
    const ok = mountUsdExportButton();
    syncAllMeshesVisibility();
    if (ok && ++tries > 24) clearInterval(iv);
  }, 500);
})();
