window.ASTRA_V184 = (function() {
  const state = {
    enabled: true,
    maxDist: 140.0,
    culledCount: 0,
    visibleCount: 0,
    lastRunMs: 0
  };

  function evaluate(scene, camera) {
    if (!state.enabled || !scene || !camera || !window.THREE) return state;
    const t0 = performance.now();
    camera.updateMatrixWorld();
    const projScreenMatrix = new THREE.Matrix4();
    projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const frustum = new THREE.Frustum();
    frustum.setFromProjectionMatrix(projScreenMatrix);

    let culled = 0;
    let visible = 0;
    const camPos = camera.position;

    scene.traverse(function(obj) {
      if (!obj.isMesh && !obj.isPoints) return;
      if (obj.userData && obj.userData.noCull) return;
      if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();

      const sphere = obj.geometry.boundingSphere.clone();
      sphere.applyMatrix4(obj.matrixWorld);
      const dist = camPos.distanceTo(sphere.center);

      const inView = dist <= state.maxDist && frustum.intersectsSphere(sphere);
      obj.visible = inView;
      if (inView) visible++; else culled++;
    });

    state.culledCount = culled;
    state.visibleCount = visible;
    state.lastRunMs = Number((performance.now() - t0).toFixed(2));
    return state;
  }

  return { state: state, evaluate: evaluate };
})();
