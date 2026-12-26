(function () {
  if (document.getElementById("astra-v1162-nos3-bar")) return;

  const bar = document.createElement("div");
  bar.id = "astra-v1162-nos3-bar";
  bar.style.cssText = "width:100%;box-sizing:border-box;background:rgba(8,18,26,0.96);border:1px solid #14b8a6;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#ccfbf1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const faultSel = document.createElement("select");
  faultSel.style.cssText = "background:#082422;color:#2dd4bf;border:1px solid #14b8a6;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;";
  Array.of(
    ["NOS3 Fault: NONE (Nominal V&V)", "NONE"],
    ["Fault Inject: SEU_BITFLIP (ECC)", "SEU_BITFLIP"],
    ["Fault Inject: RW_TORQUE_DROP", "RW_TORQUE_DROP"],
    ["Fault Inject: STAR_TRACKER_BLIND", "STAR_TRACKER_BLIND"],
    ["Fault Inject: KA_BAND_FADE", "KA_BAND_FADE"]
  ).forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[1];
    o.textContent = pair[0];
    faultSel.appendChild(o);
  });

  const layerSel = document.createElement("select");
  layerSel.style.cssText = "background:#082422;color:#fbbf24;border:1px solid #f59e0b;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;";
  Array.of(
    ["JSTAR Twin: SYSTEM", "SYSTEM"],
    ["JSTAR Twin: ASSET", "ASSET"],
    ["JSTAR Twin: COMPONENT", "COMPONENT"]
  ).forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[1];
    o.textContent = pair[0];
    layerSel.appendChild(o);
  });

  const status = document.createElement("span");
  status.textContent = "v1162 NOS3 V&V + JSTAR ARTEMIS + MICHOUD MAF PHYSICS + DC CPU/GPU READY";

  const outBox = document.createElement("pre");
  outBox.id = "astra-v1162-out-box";
  outBox.style.cssText = "display:none;width:100%;box-sizing:border-box;max-height:210px;overflow:auto;background:rgba(4,12,18,0.97);border:1px solid #14b8a6;border-radius:6px;padding:7px;font-family:monospace;font-size:11px;color:#99f6e4;white-space:pre-wrap;margin:4px 0 0 0;";

  function renderNos3Michoud3DMesh(faultMode) {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1162Nos3TwinMesh) window.scene.remove(window.__astraV1162Nos3TwinMesh);
    const grp = new window.THREE.Group();
    grp.position.set(-3.4, 1.3, 1.8);

    // Artemis Lunar Regolith Sphere + Michoud Cryo Barrel Cylinder + 5 NOS3 HW Nodes
    const moon = new window.THREE.Mesh(
      new window.THREE.SphereGeometry(0.42, 16, 16),
      new window.THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true })
    );
    moon.position.set(0, 0, 0);
    grp.add(moon);

    const cryoTank = new window.THREE.Mesh(
      new window.THREE.CylinderGeometry(0.24, 0.24, 0.9, 16),
      new window.THREE.MeshBasicMaterial({ color: faultMode === "NONE" ? 0x14b8a6 : 0xf59e0b, wireframe: true })
    );
    cryoTank.position.set(1.1, 0.1, 0);
    grp.add(cryoTank);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const hwNode = new window.THREE.Mesh(
        new window.THREE.BoxGeometry(0.14, 0.14, 0.14),
        new window.THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      hwNode.position.set(Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75);
      grp.add(hwNode);
    }

    window.scene.add(grp);
    window.__astraV1162Nos3TwinMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#062321;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const runBtn = mkBtn("RUN NOS3 + ARTEMIS + MAF + DC", "#2dd4bf", async function () {
    runBtn.textContent = "SYNCING TWINS...";
    try {
      const url = "http://localhost:8335/api/v1162/nos3_twin?fault=" + encodeURIComponent(faultSel.value) + "&layer=" + encodeURIComponent(layerSel.value);
      const r = await fetch(url);
      const d = await r.json();
      renderNos3Michoud3DMesh(faultSel.value);
      const nos = d.nos3_spacecraft_vv || {};
      const fi = nos.fault_injection || {};
      const jst = d.jstar_artemis_twin || {};
      const lun = jst.lunar_environment || {};
      const maf = d.michoud_manufacturing_twin || {};
      const cells = maf.production_cells || {};
      const fsw = cells.FSW_Cell_01 || {};
      const rob = cells.Robotics_7DoF_Gantry || {};
      const dc = d.datacenter_cpu_gpu || {};
      const gpu = dc.dc_gpu_cluster || {};
      outBox.style.display = "block";
      outBox.textContent =
        "NOS3 V&V: Fault=" + fi.injected_fault + " (" + fi.target_hw_model + ") -> FDIR=" + fi.autonomous_fdir_response + " | ASSERT=" + fi.automated_vv_assertion + " | HW_DEP=" + fi.physical_hw_dependency_pct + "%\n" +
        "JSTAR ARTEMIS [" + jst.active_twin_tier + "]: " + lun.site + " | Temp=" + lun.surface_temp_k + "K | Solar=" + lun.solar_irradiance_w_m2 + "W/m2\n" +
        "MICHOUD MAF: FSW=" + fsw.weld_temp_c + "C @" + fsw.spindle_rpm + "RPM | 7-DoF Robotics Cycle Gain=+" + rob.cycle_time_reduction_pct + "%\n" +
        "DATACENTER CPU/GPU: Cores=" + dc.logical_cpu_cores + " (" + dc.host_arch + ") | RAM=" + dc.host_ram_avail_mb + "/" + dc.host_ram_total_mb + "MB | GPU=" + gpu.gpu_tensor_util_pct + "% (" + gpu.vram_allocated_gb + "GB VRAM) | Physics=" + gpu.physics_solver_rate_hz + "Hz";
      status.textContent = "NOS3 V&V=" + fi.automated_vv_assertion + " | MAF +" + rob.cycle_time_reduction_pct + "% | GPU " + gpu.gpu_tensor_util_pct + "%";
    } catch (e) {
      status.textContent = "NOS3/MAF ROUTE ERROR";
    }
    runBtn.textContent = "RUN NOS3 + ARTEMIS + MAF + DC";
  });

  const hideBtn = mkBtn("HIDE", "#94a3b8", function () {
    outBox.style.display = outBox.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;align-items:center;";
  grp.appendChild(faultSel);
  grp.appendChild(layerSel);
  grp.appendChild(runBtn);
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
      bar.style.bottom = "200px";
      bar.style.left = "10px";
      bar.style.right = "10px";
      bar.style.width = "auto";
      bar.style.zIndex = "100044";
      document.body.appendChild(bar);
    }
    return false;
  }

  let tries = 0;
  const iv = setInterval(function () {
    if (dockIntoDrawer() || ++tries > 15) clearInterval(iv);
  }, 500);
})();
