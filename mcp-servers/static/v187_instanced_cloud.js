window.ASTRA_V187_CLOUD = (function() {
  let optimized = false;

  function optimize(scene) {
    if (optimized || !scene) return;
    scene.traverse(function(obj) {
      if (obj.isPoints && obj.geometry) {
        obj.geometry.computeBoundingSphere();
        obj.frustumCulled = true;
        optimized = true;
      }
    });
  }

  function update(scene) {
    if (!optimized) optimize(scene);
  }

  return { optimize: optimize, update: update };
})();
