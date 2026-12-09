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
