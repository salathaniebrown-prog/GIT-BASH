(function () {
  if (document.getElementById("astra-v1157-mesh-toggle")) return;

  const KEY = "astra_v1157_meshes_visible";
  const MESH_KEYS = Array.of(
    "__astraV1153ByteMesh",
    "__astraV1154CompilerMesh",
    "__astraV1155TargetMesh"
  );

  function getVisible() {
    try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; }
  }

  function applyVisibility(vis) {
    MESH_KEYS.forEach(function (k) {
      if (window[k]) window[k].visible = vis;
    });
    const btn = document.getElementById("astra-v1157-mesh-toggle");
    if (btn) {
      btn.textContent = vis ? "3D MESHES: ON" : "3D MESHES: OFF";
      btn.style.color = vis ? "#10b981" : "#f59e0b";
      btn.style.borderColor = vis ? "#10b981" : "#f59e0b";
    }
  }

  function mountToggle() {
    const drawer = document.getElementById("astra-v1156-drawer-body");
    if (!drawer || !drawer.firstElementChild) return false;
    if (document.getElementById("astra-v1157-mesh-toggle")) return true;

    const btn = document.createElement("button");
    btn.id = "astra-v1157-mesh-toggle";
    btn.style.cssText = "background:#061826;color:#10b981;border:1px solid #10b981;border-radius:4px;padding:2px 7px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;margin-left:6px;";
    btn.onclick = function () {
      const next = !getVisible();
      try { localStorage.setItem(KEY, next ? "1" : "0"); } catch (e) {}
      applyVisibility(next);
    };

    drawer.firstElementChild.appendChild(btn);
    applyVisibility(getVisible());
    return true;
  }

  let tries = 0;
  const iv = setInterval(function () {
    const ok = mountToggle();
    applyVisibility(getVisible());
    if (ok && ++tries > 20) clearInterval(iv);
  }, 500);
})();
