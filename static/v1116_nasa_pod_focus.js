(function () {
  let flyTarget = null;
  let lookTarget = null;
  let homeCamPos = null;
  let homeLookAt = new THREE.Vector3(0, 1.2, -2.5);
  let lastTapTs = 0;

  const captureHomeView = (camera) => {
    if (!homeCamPos && camera) {
      homeCamPos = camera.position.clone();
      if (window.controls && window.controls.target) {
        homeLookAt = window.controls.target.clone();
      }
    }
  };

  const resetToOverview = () => {
    const camera = window.camera || window.astraCamera;
    captureHomeView(camera);
    flyTarget = homeCamPos ? homeCamPos.clone() : new THREE.Vector3(0, 4.2, 8.5);
    lookTarget = homeLookAt.clone();
  };

  const onPointerDown = (ev) => {
    if (document.hidden || typeof THREE === "undefined") return;
    const scene = window.scene || window.astraScene;
    const camera = window.camera || window.astraCamera;
    if (!scene || !camera) return;
    captureHomeView(camera);

    const now = Date.now();
    const isDoubleTap = (now - lastTapTs) < 320;
    lastTapTs = now;

    const podGroup = scene.getObjectByName("v1105_nasa_spaceborne2_pods") || scene.getObjectByName("v1104_nasa_spaceborne2_pods");
    const adGroup = scene.getObjectByName("v1126_ad_tappable_nodes");

    const targets = Array.of();
    if (podGroup) targets.push(...podGroup.children);
    if (adGroup) targets.push(...adGroup.children);

    if (targets.length === 0) {
      if (isDoubleTap) resetToOverview();
      return;
    }

    const rect = document.body.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj.parent && obj.parent !== podGroup && obj.parent !== adGroup) obj = obj.parent;
      const isAdNode = (obj.parent === adGroup);
      flyTarget = new THREE.Vector3(
        obj.position.x,
        obj.position.y + (isAdNode ? 0.35 : 0.75),
        obj.position.z + (isAdNode ? 2.5 : 3.4)
      );
      lookTarget = new THREE.Vector3(
        obj.position.x,
        obj.position.y + (isAdNode ? 0.2 : 0.55),
        obj.position.z
      );
    } else if (isDoubleTap) {
      resetToOverview();
    }
  };

  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "r" || ev.key === "R") resetToOverview();
  });

  const stepCamera = () => {
    requestAnimationFrame(stepCamera);
    if (document.hidden || !flyTarget) return;
    const camera = window.camera || window.astraCamera;
    if (!camera) return;
    camera.position.lerp(flyTarget, 0.08);
    if (window.controls && window.controls.target && lookTarget) {
      window.controls.target.lerp(lookTarget, 0.08);
    } else if (lookTarget) {
      camera.lookAt(lookTarget);
    }
    if (camera.position.distanceTo(flyTarget) < 0.05) {
      flyTarget = null;
    }
  };

  stepCamera();
})();
