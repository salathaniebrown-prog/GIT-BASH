(function () {
  if (window.__V608_FLEET__) return;
  window.__V608_FLEET__ = true;

  let fleetMode = 'PATROL_AISLE';

  function findScene() {
    if (window.ASTRA_SCENE) return window.ASTRA_SCENE;
    if (window.scene && window.scene.isScene) return window.scene;
    return null;
  }

  function build3DRobots() {
    const scene = findScene();
    if (!scene || !window.THREE) return;
    if (scene.getObjectByName('v608_fleet_group')) return;

    const grp = new THREE.Group();
    grp.name = 'v608_fleet_group';

    // 1. Advantech AMR Chassis + Lidar Dome + GMSL3 Stereo Camera Frustum
    const amr = new THREE.Group();
    amr.name = 'v608_amr_unit';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.34, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x162635, metalness: 0.85, roughness: 0.22 })
    );
    body.position.y = 0.22;

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: 0x00ffd5, emissive: 0x005544 })
    );
    mast.position.set(0, 0.68, 0.22);

    const coneGeo = new THREE.ConeGeometry(0.85, 2.2, 4, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.rotateZ(Math.PI / 4);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff, transparent: true, opacity: 0.16, wireframe: false, side: THREE.DoubleSide
    });
    const frustum = new THREE.Mesh(coneGeo, coneMat);
    frustum.position.set(0, 0.88, -1.32);

    const horizonRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: 0x76ff03, side: THREE.DoubleSide })
    );
    horizonRing.rotation.x = -Math.PI / 2;
    horizonRing.position.set(0, 0.04, -1.8);

    amr.add(body, mast, frustum, horizonRing);
    amr.position.set(0, 0, 2.0);

    // 2. Bipedal Humanoid Inspection Unit (GMSL3 8-Cam Ring)
    const hum = new THREE.Group();
    hum.name = 'v608_humanoid_unit';
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.68, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x1f2d3a, metalness: 0.8, roughness: 0.25 })
    );
    torso.position.y = 1.15;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5 })
    );
    head.position.y = 1.66;
    const humCone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({
      color: 0xffaa00, transparent: true, opacity: 0.14, side: THREE.DoubleSide
    }));
    humCone.position.set(0, 1.62, -1.25);
    hum.add(torso, head, humCone);
    hum.position.set(1.15, 0, -1.2);

    // 3. Overhead GMSL3-to-BDF Uplink Beam
    const uplink = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 4.2, 8),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5, transparent: true, opacity: 0.45 })
    );
    uplink.name = 'v608_gmsl_uplink';
    uplink.position.set(0, 2.6, 2.0);

    grp.add(amr, hum, uplink);
    scene.add(grp);

    let phase = 0;
    function tickRobots() {
      if (fleetMode !== 'E_STOP_HOLD') {
        phase += 0.012;
      }
      const amrObj = scene.getObjectByName('v608_amr_unit');
      const humObj = scene.getObjectByName('v608_humanoid_unit');
      const beamObj = scene.getObjectByName('v608_gmsl_uplink');

      if (amrObj) {
        if (fleetMode === 'INSPECT_RDS_POD') {
          amrObj.position.x = 1.1 + Math.cos(phase * 1.2) * 0.25;
          amrObj.position.z = -1.2 + Math.sin(phase * 1.2) * 2.6;
        } else {
          amrObj.position.x = Math.sin(phase * 1.4) * 0.55;
          amrObj.position.z = Math.sin(phase * 0.7) * 8.5;
        }
        amrObj.rotation.y = Math.cos(phase * 0.7) >= 0 ? Math.PI : 0;
        if (beamObj) {
          beamObj.position.x = amrObj.position.x;
          beamObj.position.z = amrObj.position.z;
        }
      }
      if (humObj) {
        humObj.position.z = -1.2 + Math.cos(phase * 0.9) * 2.4;
        humObj.rotation.y = Math.sin(phase * 0.5) * 0.45;
      }
      requestAnimationFrame(tickRobots);
    }
    tickRobots();
  }

  function attachFleetControls() {
    const box = document.getElementById('v607-gmsl-box');
    if (!box || document.getElementById('v608-fleet-line')) return;

    const line = document.createElement('div');
    line.id = 'v608-fleet-line';
    line.style.cssText = 'color:#ffcf66;font-size:10px;padding-top:3px;border-top:1px solid rgba(0,255,213,0.25);';
    line.textContent = '3D WAM FLEET: PATROL_AISLE | GMSL3 STREAM: 11.84 Gbps | SE(2) HORIZON: 1.5s';

    const btn = document.createElement('button');
    btn.textContent = 'CYCLE FLEET (PATROL/RDS/E-STOP)';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v608/fleet_cycle', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.fleet_mode) fleetMode = d.fleet_mode;
          updateLine(d);
        })
        .catch(function () {});
    };

    function updateLine(f) {
      if (!f) return;
      fleetMode = f.fleet_mode || fleetMode;
      const p = f.amr_pose || {};
      line.textContent = '3D WAM FLEET: ' + fleetMode + ' | AMR(' + (p.x || 0) + ',' + (p.z || 0) + ') v=' + (p.v_mps || 0) + 'm/s | GMSL3: ' + (f.gmsl3_throughput_gbps || 11.84) + ' Gbps';
    }

    const row = box.querySelector('div:last-child');
    if (row) row.appendChild(btn);
    box.insertBefore(line, row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.wam_fleet) updateLine(d.wam_fleet); })
        .catch(function () {});
    }, 1500);
  }

  setInterval(build3DRobots, 1200);
  setTimeout(attachFleetControls, 1000);
})();
