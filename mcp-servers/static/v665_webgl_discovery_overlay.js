(() => {
  if (window.__v665OverlayMounted) return;
  window.__v665OverlayMounted = true;

  // Compact single-line HUD status pill (zero layout shift)
  const pill = document.createElement("div");
  pill.id = "v665-discovery-pill";
  Object.assign(pill.style, {
    position: "fixed",
    top: "10px",
    right: "12px",
    zIndex: "9999",
    padding: "5px 10px",
    borderRadius: "6px",
    fontFamily: "monospace",
    fontSize: "11px",
    letterSpacing: "0.5px",
    color: "#7ef9ff",
    background: "rgba(5, 14, 28, 0.84)",
    border: "1px solid rgba(0, 240, 255, 0.45)",
    boxShadow: "0 0 12px rgba(0, 240, 255, 0.2)",
    pointerEvents: "auto",
    cursor: "pointer"
  });
  pill.textContent = "v665 DUAL-DC 64-RACK | PROBING :8364...";
  document.body.appendChild(pill);

  let beaconMeshes = [];
  let rackInstanced = null;
  let dwdmBeam = null;

  function attach3DLayer(scene) {
    if (!window.THREE || !scene || rackInstanced) return;
    const THREE = window.THREE;

    // 1. Single-draw-call InstancedMesh for 64 H100 Racks (32 DC-ALPHA @ -75, 32 DC-BETA @ +75)
    const rackGeo = new THREE.BoxGeometry(1.6, 4.2, 2.2);
    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x004466,
      roughness: 0.3,
      metalness: 0.7,
      transparent: true,
      opacity: 0.85
    });
    rackInstanced = new THREE.InstancedMesh(rackGeo, rackMat, 64);
    rackInstanced.name = "v665_DualDC_64Racks";

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let dc = 0; dc < 2; dc++) {
      const baseX = dc === 0 ? -75 : 75;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          dummy.position.set(baseX + (row - 1.5) * 5.5, 2.1, (col - 3.5) * 4.5);
          dummy.updateMatrix();
          rackInstanced.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    rackInstanced.instanceMatrix.needsUpdate = true;
    scene.add(rackInstanced);

    // 2. 3,000-Strand DWDM Optical Bridge connecting DC-ALPHA (-75) to DC-BETA (+75)
    const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, 150, 12);
    beamGeo.rotateZ(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x00ffcc,
      transparent: true,
      opacity: 0.55
    });
    dwdmBeam = new THREE.Mesh(beamGeo, beamMat);
    dwdmBeam.position.set(0, 6.5, 0);
    dwdmBeam.name = "v665_DWDM_3000Strand_Bridge";
    scene.add(dwdmBeam);
  }

  function updatePortBeacons(scene, nodes) {
    if (!window.THREE || !scene) return;
    const THREE = window.THREE;

    if (beaconMeshes.length === 0) {
      const geo = new THREE.OctahedronGeometry(0.85, 0);
      nodes.forEach((n, i) => {
        const mat = new THREE.MeshBasicMaterial({ color: n.online ? 0x00ff88 : 0xffaa00 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((i - (nodes.length - 1) / 2) * 3.8, 10.5, -14);
        mesh.userData = n;
        scene.add(mesh);
        beaconMeshes.push(mesh);
      });
    } else {
      nodes.forEach((n, i) => {
        if (beaconMeshes[i]) {
          beaconMeshes[i].material.color.setHex(n.online ? 0x00ff88 : 0xffaa00);
          beaconMeshes[i].rotation.y += 0.35;
        }
      });
    }
  }

  async function pollDiscovery() {
    const scene = window.scene || window.__ASTRA_SCENE__;
    if (scene) attach3DLayer(scene);
    try {
      const res = await fetch("http://localhost:8364/api/v664/discovery", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      pill.textContent = `v665 DUAL-DC 64-RACK | PORTS ${data.online_ports}/${data.total_matrix} ONLINE | WAN ${data.wan_ready ? "UP" : "LOCAL"}`;
      pill.style.borderColor = data.online_ports >= 4 ? "rgba(0, 255, 136, 0.6)" : "rgba(255, 170, 0, 0.7)";
      if (scene && Array.isArray(data.nodes)) updatePortBeacons(scene, data.nodes);
    } catch (_) {
      pill.textContent = "v665 DUAL-DC 64-RACK | :8364 STANDBY";
    }
  }

  setInterval(pollDiscovery, 3000);
  setTimeout(pollDiscovery, 600);
})();
