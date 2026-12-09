(function () {
  if (window.__ASTRA_V173_ACTIVE) return;
  window.__ASTRA_V173_ACTIVE = true;

  let overlayGroup = null;
  let sensorCone = null;
  let trajLine = null;
  let forceLeft = null;
  let forceRight = null;

  function build3DOverlay() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE || overlayGroup) return;

    overlayGroup = new window.THREE.Group();
    overlayGroup.name = "astra_v173_trajectory_overlay";

    // 1. Forward LiDAR / RGB-D Sensor Frustum Cone
    const coneGeo = new window.THREE.ConeGeometry(0.75, 1.9, 16, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0.35, 1.05);
    const coneMat = new window.THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.34
    });
    sensorCone = new window.THREE.Mesh(coneGeo, coneMat);
    overlayGroup.add(sensorCone);

    // 2. Predicted /cmd_vel Trajectory Path
    const initPts = Array.of(
      new window.THREE.Vector3(0, -0.85, 0),
      new window.THREE.Vector3(0, -0.85, 1.0),
      new window.THREE.Vector3(0, -0.85, 2.0)
    );
    const lineGeo = new window.THREE.BufferGeometry().setFromPoints(initPts);
    const lineMat = new window.THREE.LineBasicMaterial({ color: 0x00ffa6 });
    trajLine = new window.THREE.Line(lineGeo, lineMat);
    overlayGroup.add(trajLine);

    // 3. Dual Isaac Sim Ground Contact Force Vectors (Left & Right Foot)
    const fGeo = new window.THREE.CylinderGeometry(0.045, 0.045, 1.0, 10);
    const fMat = new window.THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.85 });
    forceLeft = new window.THREE.Mesh(fGeo, fMat);
    forceRight = new window.THREE.Mesh(fGeo, fMat);
    forceLeft.position.set(-0.24, -0.95, 0);
    forceRight.position.set(0.24, -0.95, 0);
    overlayGroup.add(forceLeft);
    overlayGroup.add(forceRight);

    sc.add(overlayGroup);
  }

  function updateTrajectoryGeometry(vx, az, forceN, torsoYaw) {
    if (!overlayGroup || !window.THREE) return;
    if (sensorCone) {
      sensorCone.rotation.y = Number(torsoYaw) || 0;
    }

    // Compute 10-step kinematic rollout from (vx, az)
    const pts = Array.of();
    let x = 0.0;
    let z = 0.0;
    let heading = 0.0;
    const dt = 0.25;
    for (let i = 0; i < 10; i++) {
      pts.push(new window.THREE.Vector3(x, -0.88, z));
      heading += (Number(az) || 0) * dt;
      x += Math.sin(heading) * (Number(vx) || 0.4) * dt * 2.4;
      z += Math.cos(heading) * (Number(vx) || 0.4) * dt * 2.4;
    }
    trajLine.geometry.dispose();
    trajLine.geometry = new window.THREE.BufferGeometry().setFromPoints(pts);

    // Scale vertical contact force pillars by Isaac Sim contact_force_n
    const normF = Math.max(0.25, Math.min(2.2, (Number(forceN) || 150) / 140.0));
    const phase = Math.sin(Date.now() * 0.004) * 0.18;
    forceLeft.scale.y = Math.max(0.2, normF + phase);
    forceRight.scale.y = Math.max(0.2, normF - phase);
  }

  async function pollTrajectory() {
    build3DOverlay();
    try {
      const res = await fetch("http://localhost:8321/api/trajectory_3d");
      const d = await res.json();
      updateTrajectoryGeometry(d.vx, d.az, d.contact_force_n, d.torso_yaw);
    } catch (e) {}
  }

  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (t && (t.textContent || "").trim() === "TWIST") {
      fetch("http://localhost:8321/api/trajectory_3d?vx=0.85&az=0.38").catch(function () {});
    }
  });

  setInterval(pollTrajectory, 650);
  pollTrajectory();
})();
