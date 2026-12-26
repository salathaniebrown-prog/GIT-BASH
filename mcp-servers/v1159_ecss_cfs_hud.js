(function () {
  if (document.getElementById("astra-v1159-cfs-bar")) return;

  const bar = document.createElement("div");
  bar.id = "astra-v1159-cfs-bar";
  bar.style.cssText = "width:100%;box-sizing:border-box;background:rgba(10,16,34,0.95);border:1px solid #f59e0b;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#fef3c7;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const tgtSel = document.createElement("select");
  tgtSel.style.cssText = "background:#1e1608;color:#fbbf24;border:1px solid #f59e0b;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;";
  Array.of(
    ["Diff Target: WASM_V1155 (.wasm)", "WASM_V1155"],
    ["Diff Target: ELF_V1152 (.text)", "ELF_V1152"],
    ["Diff Target: PNG_V1153 (IDAT)", "PNG_V1153"]
  ).forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[1];
    o.textContent = pair[0];
    tgtSel.appendChild(o);
  });

  const status = document.createElement("span");
  status.textContent = "v1159 ECSS PUS-6 DELTA PATCH + NASA cFS / OSAL / CMAKE READY";

  const outBox = document.createElement("pre");
  outBox.id = "astra-v1159-out-box";
  outBox.style.cssText = "display:none;width:100%;box-sizing:border-box;max-height:200px;overflow:auto;background:rgba(6,10,20,0.97);border:1px solid #f59e0b;border-radius:6px;padding:7px;font-family:monospace;font-size:11px;color:#fde68a;white-space:pre-wrap;margin:4px 0 0 0;";

  function renderCfsOsal3DMesh() {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1159CfsMesh) window.scene.remove(window.__astraV1159CfsMesh);
    const grp = new window.THREE.Group();
    grp.position.set(0, 3.1, -1.8);
    // 3 concentric orbital rings representing PSP -> OSAL -> cFE Software Bus
    const radii = Array.of(0.75, 1.05, 1.35);
    const cols = Array.of(0xf59e0b, 0x10b981, 0x38bdf8);
    radii.forEach(function (rad, idx) {
      const ring = new window.THREE.Mesh(
        new window.THREE.TorusGeometry(rad, 0.025, 8, 36),
        new window.THREE.MeshBasicMaterial({ color: cols[idx], wireframe: false })
      );
      ring.rotation.x = Math.PI / 2 + idx * 0.22;
      grp.add(ring);
    });
    window.scene.add(grp);
    window.__astraV1159CfsMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#1c1406;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const patchBtn = mkBtn("GEN ECSS DELTA + cFS/OSAL", "#fbbf24", async function () {
    patchBtn.textContent = "PACKAGING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1159/ecss_cfs?target=" + encodeURIComponent(tgtSel.value));
      const d = await r.json();
      renderCfsOsal3DMesh();
      const p = d.ecss_delta_patch || {};
      const c = d.nasa_cfs_architecture || {};
      const osal = c.osal_abstraction || {};
      const cmk = c.cmake_workflow || {};
      outBox.style.display = "block";
      outBox.textContent =
        "ECSS PUS-6 PATCH [" + p.target_artifact + "]: Full=" + p.full_image_bytes + "B -> Uplink=" + p.pus6_uplink_bytes + "B | CRC32=" + p.crc32 + " (VERIFIED=" + p.crc32_verified + ")\n" +
        "SHA256: " + p.sha256 + "\n" +
        "NASA cFS CORE: " + (c.core_services || []).join(" | ") + "\n" +
        "OSAL API: " + (osal.api_primitives || []).join(", ") + " -> Targets: " + (osal.supported_rtos_targets || []).join(" / ") + "\n" +
        "CMAKE BUNDLE: " + (cmk.build_steps || []).join(" && ") + " | Scaffold: " + cmk.local_scaffold_script;
      status.textContent = "PUS-6 CRC32:" + p.crc32 + " OK | cFS/OSAL POSIX+VxWorks MESH ACTIVE";
    } catch (e) {
      status.textContent = "ECSS/cFS ROUTE ERROR";
    }
    patchBtn.textContent = "GEN ECSS DELTA + cFS/OSAL";
  });

  const hideBtn = mkBtn("HIDE", "#94a3b8", function () {
    outBox.style.display = outBox.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;align-items:center;";
  grp.appendChild(tgtSel);
  grp.appendChild(patchBtn);
  grp.appendChild(hideBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  bar.appendChild(outBox);

  function dockIntoDrawer() {
    const drawer = document.getElementById("astra-v1156-drawer-body");
    if (drawer) {
      drawer.appendChild(bar);
      return true;
    }
    if (!bar.parentElement) {
      bar.style.position = "fixed";
      bar.style.bottom = "86px";
      bar.style.left = "10px";
      bar.style.right = "10px";
      bar.style.width = "auto";
      bar.style.zIndex = "100041";
      document.body.appendChild(bar);
    }
    return false;
  }

  let tries = 0;
  const iv = setInterval(function () {
    if (dockIntoDrawer() || ++tries > 15) clearInterval(iv);
  }, 500);
})();
