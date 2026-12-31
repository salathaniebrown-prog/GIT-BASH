window.ASTRA_V185 = (function() {
  let ringMesh = null;
  let lastTick = 0;

  function init(scene) {
    if (ringMesh || !scene || !window.THREE) return;
    const geo = new THREE.RingGeometry(4.2, 4.35, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45
    });
    ringMesh = new THREE.Mesh(geo, mat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0, 0.05, 0);
    ringMesh.userData.noCull = true;
    scene.add(ringMesh);
  }

  function update(scene, camera) {
    if (!ringMesh) init(scene);
    if (!ringMesh) return;
    const now = performance.now();
    if (now - lastTick < 100) return;
    lastTick = now;

    const cull = window.ASTRA_V184 ? window.ASTRA_V184.state : null;
    if (cull) {
      const ratio = cull.visibleCount / Math.max(1, cull.visibleCount + cull.culledCount);
      ringMesh.material.color.setHex(ratio > 0.75 ? 0x00f0ff : 0xffaa00);
      ringMesh.rotation.z += 0.015;
    }
  }

  return { init: init, update: update };
})();
