(function () {
  if (window.__v794CameraGlideLoaded) return;
  window.__v794CameraGlideLoaded = true;

  let glideAnimId = null;

  function flyToPod(targetMesh) {
    const cam = window.camera || window.__astraCamera;
    const controls = window.controls || window.__astraControls;
    if (!cam || !targetMesh || !targetMesh.position) return;

    if (glideAnimId) cancelAnimationFrame(glideAnimId);

    const endTarget = targetMesh.position.clone();
    const offset = new THREE.Vector3(0, 2.4, 5.2);
    const endPos = endTarget.clone().add(offset);
    const startPos = cam.position.clone();
    const startLook = controls && controls.target ? controls.target.clone() : new THREE.Vector3(0, 0, 0);

    const startTime = performance.now();
    const duration = 650;

    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);

      cam.position.lerpVectors(startPos, endPos, ease);
      if (controls && controls.target) {
        controls.target.lerpVectors(startLook, endTarget, ease);
        if (typeof controls.update === "function") controls.update();
      } else {
        cam.lookAt(endTarget);
      }

      if (t < 1) {
        glideAnimId = requestAnimationFrame(step);
      } else {
        glideAnimId = null;
      }
    }

    glideAnimId = requestAnimationFrame(step);
  }

  window.__v794FlyToPod = flyToPod;

  window.addEventListener("pointerdown", function (ev) {
    if (!ev.target || ev.target.tagName !== "CANVAS") return;
    const cam = window.camera || window.__astraCamera;
    const scene = window.scene || window.__astraScene;
    if (!cam || !scene || typeof THREE === "undefined") return;

    const rect = ev.target.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, cam);

    const pods = Array.of();
    scene.traverse(function (obj) {
      if (obj.isMesh && obj.userData && obj.userData.type) {
        pods.push(obj);
      }
    });

    const hits = raycaster.intersectObjects(pods, false);
    if (hits.length > 0) {
      flyToPod(hits.at(0).object);
    }
  }, { passive: true });
})();
