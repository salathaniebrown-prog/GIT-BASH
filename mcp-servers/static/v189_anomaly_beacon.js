(function () {
  if (window.__ASTRA_V189_ACTIVE) return;
  window.__ASTRA_V189_ACTIVE = true;

  let beaconGroup = null;
  let beamMat = null;
  let ringMat = null;
  let phase = 0;

  function ensureBeacon(scene) {
    if (!window.THREE || beaconGroup) return;
    beaconGroup = new THREE.Group();
    beaconGroup.name = "astra_v189_anomaly_beacon";

    const beamGeo = new THREE.CylinderGeometry(0.12, 0.45, 4.5, 16, 1, true);
    beamMat = new THREE.MeshBasicMaterial({
      color: 0xff2a55,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 2.25;

    const ringGeo = new THREE.RingGeometry(0.55, 0.85, 32);
    ringMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.04;

    beaconGroup.add(beamMesh);
    beaconGroup.add(ringMesh);
    scene.add(beaconGroup);
  }

  window.ASTRA_V189 = {
    update: function (scene, camera) {
      ensureBeacon(scene);
      if (!beaconGroup || !beamMat || !ringMat) return;

      const tel = window.ASTRA_TELEMETRY || {};
      const score = Number(tel.anomaly_score || tel.mahalanobis_dist || 0);
      const active = score > 2.5 || tel.anomaly_alert === true;

      phase += 0.08;
      if (active) {
        const pulse = 0.45 + 0.35 * Math.sin(phase);
        beamMat.opacity = pulse;
        ringMat.opacity = 0.75;
        const pos = tel.anomaly_pos || { x: 0, y: 0, z: 0 };
        beaconGroup.position.set(pos.x || 0, pos.y || 0, pos.z || 0);
        beaconGroup.scale.set(1 + 0.15 * Math.sin(phase), 1, 1 + 0.15 * Math.sin(phase));
      } else {
        beamMat.opacity = 0.0;
        ringMat.opacity = 0.0;
      }
    }
  };

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene, camera) {
      if (window.ASTRA_V189) {
        window.ASTRA_V189.update(scene, camera);
      }
    });
  }
})();
