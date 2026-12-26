(function () {
  if (!window.THREE || !window.scene) return;

  const group = new THREE.Group();
  group.name = "__astraV1163NasaComputeMesh";

  const radMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.4, 1),
    new THREE.MeshStandardMaterial({ color: 0xf5b041, metalness: 0.85, roughness: 0.2, wireframe: true })
  );
  radMesh.position.set(-8, 4, -4);
  group.add(radMesh);

  const sbcMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x004d66 });
  const sbcRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 16, 48), sbcMat);
  sbcRing.position.set(0, 5.5, -5);
  group.add(sbcRing);

  const athenaInstanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.16, 0.45, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x7c4dff, emissive: 0x1a0047 }),
    1024
  );
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let x = 0; x < 32; x++) {
    for (let z = 0; z < 32; z++) {
      dummy.position.set((x - 15.5) * 0.28 + 8, 2.5, (z - 15.5) * 0.28 - 4);
      dummy.updateMatrix();
      athenaInstanced.setMatrixAt(idx++, dummy.matrix);
    }
  }
  group.add(athenaInstanced);

  const packetPulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x00ffaa })
  );
  packetPulse.position.set(8, 3.3, -4);
  group.add(packetPulse);
  window.scene.add(group);

  // Interactive HUD Card (Tap to open Athena SQLite WAL Audit Modal)
  const hud = document.createElement("div");
  hud.style.cssText = "position:fixed;bottom:14px;right:14px;background:rgba(8,14,26,0.92);color:#7ef9ff;border:1px solid #00e5ff;padding:10px 14px;font:12px monospace;border-radius:6px;z-index:9999;cursor:pointer;min-width:305px;";
  hud.innerHTML = "<b>v1163 NASA COMPUTE FABRIC</b><br>Loading telemetry...";
  document.body.appendChild(hud);

  // SQLite WAL Audit Modal
  const modal = document.createElement("div");
  modal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(680px,92vw);max-height:80vh;overflow:auto;background:rgba(6,11,22,0.97);color:#e0f7fa;border:1px solid #7c4dff;border-radius:8px;padding:16px;font:12px monospace;z-index:10001;box-shadow:0 0 30px rgba(124,77,255,0.45);";
  document.body.appendChild(modal);

  async function renderAuditModal() {
    modal.style.display = "block";
    modal.innerHTML = "<b>ATHENA 1,024-NODE SQLITE WAL AUDIT</b><br>Querying nasa_compute_v1163.db...";
    try {
      const res = await fetch("/api/v1163/athena_audit");
      const data = await res.json();
      const rowsHtml = data.records.map(function (r) {
        return "<tr>"
          + "<td style='padding:4px;border-bottom:1px solid #1e2a44'>#" + r.id + "</td>"
          + "<td style='padding:4px;border-bottom:1px solid #1e2a44'>" + r.athena_pf + " PF</td>"
          + "<td style='padding:4px;border-bottom:1px solid #1e2a44'>" + r.cfd_nodes + "n (M" + r.cfd_mach + ")</td>"
          + "<td style='padding:4px;border-bottom:1px solid #1e2a44'>" + r.aero_nodes + "n</td>"
          + "<td style='padding:4px;border-bottom:1px solid #1e2a44'>" + r.ai_nodes + "n (loss " + r.ai_loss + ")</td>"
          + "</tr>";
      }).join("");

      modal.innerHTML = ""
        + "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;'>"
        + "<b style='color:#b388ff;font-size:14px;'>NASA ATHENA MSF — SQLITE WAL AUDIT MODAL</b>"
        + "<span id='v1163CloseModal' style='cursor:pointer;color:#ff5252;font-weight:bold;padding:2px 8px;border:1px solid #ff5252;border-radius:4px;'>CLOSE</span>"
        + "</div>"
        + "<div style='color:#80deea;margin-bottom:10px;'>Mode: <b>" + data.journal_mode.toUpperCase() + "</b> | Total Ledger Rows: <b>" + data.total_records + "</b> | Topology: 1,024 Baseline (384 CFD + 320 Aero + 320 AI)</div>"
        + "<table style='width:100%;border-collapse:collapse;text-align:left;'>"
        + "<thead><tr style='color:#7c4dff;border-bottom:1px solid #7c4dff;'><th>ID</th><th>Athena PF</th><th>Launch CFD</th><th>Aircraft Aero</th><th>AI Foundation</th></tr></thead>"
        + "<tbody>" + rowsHtml + "</tbody></table>";

      document.getElementById("v1163CloseModal").onclick = function () {
        modal.style.display = "none";
      };
    } catch (e) {
      modal.innerHTML = "Audit query failed.";
    }
  }

  hud.onclick = renderAuditModal;

  let slingshotMpps = 160;
  async function pollV1163() {
    try {
      const res = await fetch("/api/v1163/nasa_compute");
      if (!res.ok) return;
      const d = await res.json();
      const eva = d.sbc2_eva.eva_ai_inference;
      const ss = d.athena.slingshot_11_dragonfly;
      const wk = d.athena.workloads;
      slingshotMpps = ss.packet_rate_mpps;

      if (eva.anomaly_detected) {
        sbcMat.color.setHex(0xff1744);
        sbcMat.emissive.setHex(0x88001b);
        hud.style.borderColor = "#ff1744";
      } else {
        sbcMat.color.setHex(0x00e5ff);
        sbcMat.emissive.setHex(0x004d66);
        hud.style.borderColor = "#00e5ff";
      }

      const lines = Array.of(
        "<b>v1163 NASA COMPUTE FABRIC</b> <span style='color:#b388ff'>[TAP WAL AUDIT]</span>",
        "RAD750: " + d.rad750.throughput_dmips + " DMIPS | EDAC: " + d.rad750.edac_scrubbed_errors,
        "SBC-2: " + d.sbc2_eva.primary_active + " | EVA: " + eva.alert_code,
        "ATHENA: " + d.athena.active_petaflops + " PF | CFD M" + wk.rocket_launch_cfd.plume_mach + " | AI Loss " + wk.ai_foundation_training.val_loss,
        "Slingshot-11: " + ss.packet_rate_mpps + " Mpps | Hops: " + ss.adaptive_routing_hops
      );
      hud.innerHTML = lines.join("<br>");
    } catch (e) {}
  }

  setInterval(pollV1163, 2500);
  pollV1163();

  let phase = 0;
  function animateV1163() {
    requestAnimationFrame(animateV1163);
    phase += 0.02 + (slingshotMpps * 0.0002);
    radMesh.rotation.y += 0.012;
    sbcRing.rotation.x += 0.008;
    sbcRing.rotation.y += 0.015;
    packetPulse.position.x = 8 + Math.cos(phase) * 3.8;
    packetPulse.position.z = -4 + Math.sin(phase) * 3.8;
  }
  animateV1163();
})();
