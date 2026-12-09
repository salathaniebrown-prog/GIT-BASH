(function () {
  if (window.__ASTRA_V181_ACTIVE) return;
  window.__ASTRA_V181_ACTIVE = true;

  function hookThreeScene() {
    if (!window.THREE || !window.THREE.Scene || window.THREE.__ASTRA_HOOKED) return;
    window.THREE.__ASTRA_HOOKED = true;
    const origAdd = window.THREE.Scene.prototype.add;
    window.THREE.Scene.prototype.add = function () {
      if (!window.__ASTRA_SCENE && this && this.isScene) {
        window.__ASTRA_SCENE = this;
      }
      return origAdd.apply(this, arguments);
    };
  }

  setInterval(hookThreeScene, 150);
  hookThreeScene();
})();

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V184) {
      window.ASTRA_V184.evaluate(scene, camera);
    }
  });
}

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V185) {
      window.ASTRA_V185.update(scene, camera);
    }
  });
}

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V186) {
      window.ASTRA_V186.update(scene, camera);
    }
  });
}

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V186_CLOUD) window.ASTRA_V186_CLOUD.update(scene);
    if (window.ASTRA_V186_TF) window.ASTRA_V186_TF.update(scene);
    if (window.ASTRA_V186) window.ASTRA_V186.update(scene);
  });
}

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V187_TF) window.ASTRA_V187_TF.update(scene);
    if (window.ASTRA_V187_CLOUD) window.ASTRA_V187_CLOUD.update(scene);
    if (window.ASTRA_V187_ISAAC) window.ASTRA_V187_ISAAC.update(scene);
  });
}

if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
  window.ASTRA_SCENE_HOOKS.push(function(scene, camera) {
    if (window.ASTRA_V188_CLUSTER) window.ASTRA_V188_CLUSTER.update(scene);
  });
}
