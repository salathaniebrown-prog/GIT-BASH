window.ASTRA_V186_CLOUD = (function() {
  let batch = null;
  const maxPts = 512;

  function init(scene) {
    if (batch || !scene || !window.THREE) return;
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    batch = new THREE.InstancedMesh(geo, mat, maxPts);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < maxPts; i++) {
      const a = (i / maxPts) * Math.PI * 16;
      const r = 1.5 + (i % 32) * 0.18;
      dummy.position.set(Math.cos(a) * r, (i % 8) * 0.15, Math.sin(a) * r);
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
    scene.add(batch);
  }

  function update(scene) {
    if (!batch) init(scene);
    if (batch) batch.rotation.y += 0.002;
  }

  return { init: init, update: update };
})();
