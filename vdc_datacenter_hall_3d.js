(function () {
  if (window.__sovDCHallLoaded) return;
  window.__sovDCHallLoaded = true;
  const hall = new THREE.Group();
  hall.name = "SOV_DATACENTER_HALL_3D";
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(56, 36), new THREE.MeshBasicMaterial({ color: "#04131c", side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.05; hall.add(floor);
  const grid = new THREE.GridHelper(56, 28, "#00ffcc", "#0f293a");
  grid.position.y = -0.02; hall.add(grid);
  const rackGeo = new THREE.BoxGeometry(1.1, 2.8, 1.3);
  for (let site = 0; site < 2; site++) {
    const sx = site === 0 ? -16 : 16, col = site === 0 ? "#00ffcc" : "#38bdf8";
    for (let row = 0; row < 4; row++) {
      for (let r = 0; r < 8; r++) {
        const m = new THREE.Mesh(rackGeo, new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.42 }));
        m.position.set(sx + (row - 1.5) * 3.2, 1.4, (r - 3.5) * 2.4);
        hall.add(m);
      }
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 19.5), new THREE.MeshBasicMaterial({ color: "#fbbf24", transparent: true, opacity: 0.55 }));
      tray.position.set(sx + (row - 1.5) * 3.2, 3.25, 0); hall.add(tray);
    }
  }
  function mount() {
    requestAnimationFrame(mount);
    if (window.scene && !window.scene.getObjectByName("SOV_DATACENTER_HALL_3D")) window.scene.add(hall);
  }
  mount();
})();
(function () {
  if (document.getElementById("sov-cam-bar")) return;
  const bar = document.createElement("div");
  bar.id = "sov-cam-bar";
  bar.style.cssText = "position:fixed;bottom:108px;right:12px;z-index:99999;display:flex;gap:4px;padding:5px 7px;background:rgba(4,11,20,.92);border:1px solid #00ffcc;border-radius:6px;font:bold 10px monospace";
  bar.innerHTML = `<button id="cam-hall" style="background:#00ffcc;color:#041018;border:0;border-radius:3px;padding:4px 7px">HALL VIEW</button><button id="cam-aisle" style="background:#38bdf8;color:#041018;border:0;border-radius:3px;padding:4px 7px">AISLE WALK</button><button id="cam-globe" style="background:#0f172a;color:#00ffcc;border:1px solid #00ffcc;border-radius:3px;padding:4px 7px">GLOBE VIEW</button>`;
  document.body.appendChild(bar);
  let targetPos = null, targetLook = null, walkPhase = 0, walking = false;
  function flyTo(px, py, pz, lx, ly, lz, walk) {
    walking = !!walk; walkPhase = 0;
    targetPos = new THREE.Vector3(px, py, pz);
    targetLook = new THREE.Vector3(lx, ly, lz);
  }
  document.getElementById("cam-hall").onclick = () => flyTo(0, 18, 28, 0, 1.5, 0, false);
  document.getElementById("cam-aisle").onclick = () => flyTo(-16, 1.8, 11, -16, 1.5, -10, true);
  document.getElementById("cam-globe").onclick = () => flyTo(0, 14, 42, 0, 4, 0, false);
  function stepCam() {
    requestAnimationFrame(stepCam);
    if (!window.camera) return;
    if (walking) {
      walkPhase += 0.008;
      const z = Math.cos(walkPhase) * 10;
      window.camera.position.lerp(new THREE.Vector3(-16, 1.75, z), 0.06);
      window.camera.lookAt(-16, 1.5, z - 6);
    } else if (targetPos && targetLook) {
      window.camera.position.lerp(targetPos, 0.08);
      window.camera.lookAt(targetLook);
      if (window.camera.position.distanceTo(targetPos) < 0.25) targetPos = null;
    }
  }
  stepCam();
})();
