(function(){
  if (window.ASTRA_V220_READY) return;
  window.ASTRA_V220_READY = true;
  var built = false;
  var rig = null, targetOrb = null, mode = "H1", graspTimer = 0;

  function makeAxisGizmo(len) {
    var g = new THREE.Group();
    var xM = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b5c }));
    xM.position.x = len * 0.5;
    var yM = new THREE.Mesh(new THREE.BoxGeometry(0.08, len, 0.08), new THREE.MeshBasicMaterial({ color: 0x00e676 }));
    yM.position.y = len * 0.5;
    var zM = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    zM.position.z = len * 0.5;
    g.add(xM); g.add(yM); g.add(zM);
    return g;
  }

  function buildRig(scene) {
    if (built || !scene || !window.THREE) return;
    built = true;

    var old = scene.getObjectByName("ASTRA_V219_UNITREE_3D");
    if (old) scene.remove(old);

    var carbon = new THREE.MeshPhysicalMaterial({
      color: 0x0b1324,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 1.0
    });
    var cyan = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.8,
      metalness: 0.4,
      roughness: 0.1
    });
    var gold = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.95,
      metalness: 0.95,
      roughness: 0.12
    });

    var root = new THREE.Group();
    root.name = "ASTRA_V220_UNITREE_7DOF";
    root.position.set(-13, -5, 13);
    root.scale.set(2.5, 2.5, 2.5);

    var pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.0), carbon);
    pelvis.position.y = 3.1;
    root.add(pelvis);

    var torso = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.7, 1.25), carbon);
    torso.position.y = 4.9;
    root.add(torso);

    var core = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 16, 32), cyan);
    core.position.set(0, 5.0, 0.66);
    root.add(core);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 24), carbon);
    head.position.set(0, 6.9, 0);
    root.add(head);

    var visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.55), cyan);
    visor.position.set(0, 6.92, 0.45);
    root.add(visor);

    var lidar = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 3.6, 32, 1, -0.5, 1.0),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide, transparent: true, opacity: 0.3 })
    );
    lidar.rotation.x = -Math.PI / 2;
    lidar.position.set(0, 7.45, 0);
    root.add(lidar);

    // 7-DoF OpenVLA Right Manipulator Chain
    var shoulder = new THREE.Group();
    shoulder.position.set(1.5, 5.9, 0);
    var sJoint = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), cyan);
    shoulder.add(sJoint);

    var upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 1.6, 16), gold);
    upperArm.position.y = -0.8;
    shoulder.add(upperArm);

    var elbow = new THREE.Group();
    elbow.position.set(0, -1.65, 0);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), cyan));

    var foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.5, 16), carbon);
    foreArm.position.y = -0.75;
    elbow.add(foreArm);

    var wrist = new THREE.Group();
    wrist.position.set(0, -1.55, 0);
    wrist.add(makeAxisGizmo(0.85));

    var fingerL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.16), cyan);
    fingerL.position.set(-0.18, -0.32, 0);
    var fingerR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.16), cyan);
    fingerR.position.set(0.18, -0.32, 0);
    wrist.add(fingerL);
    wrist.add(fingerR);

    elbow.add(wrist);
    shoulder.add(elbow);
    root.add(shoulder);

    // Left Stabilizer Arm
    var lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 2.7, 16), carbon);
    lArm.position.set(-1.5, 4.5, 0);
    root.add(lArm);

    // Legs
    var lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 3.0, 16), carbon);
    lLeg.position.set(-0.6, 1.5, 0);
    var rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 3.0, 16), carbon);
    rLeg.position.set(0.6, 1.5, 0);
    root.add(lLeg);
    root.add(rLeg);

    scene.add(root);

    targetOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5, wireframe: false })
    );
    targetOrb.position.set(-6, 5, 18);
    scene.add(targetOrb);

    rig = { root: root, shoulder: shoulder, elbow: elbow, wrist: wrist, fL: fingerL, fR: fingerR, lidar: lidar, core: core };
  }

  function bindControls() {
    document.addEventListener("click", function(e) {
      var txt = (e.target && e.target.innerText || "").trim();
      if (txt === "G1" || txt === "H1") {
        mode = txt;
        graspTimer = 2.5;
        if (rig) {
          var s = mode === "G1" ? 2.1 : 2.7;
          rig.root.scale.set(s, s, s);
        }
      } else if (txt === "RUN" || txt === "TWIST") {
        graspTimer = 3.0;
      }
    }, true);
  }

  function install() {
    if (!window.THREE || !THREE.WebGLRenderer) return setTimeout(install, 200);
    bindControls();
    var orig = THREE.WebGLRenderer.prototype.render;
    THREE.WebGLRenderer.prototype.render = function(scene, camera) {
      if (!built && scene && scene.isScene) buildRig(scene);
      var t = performance.now() * 0.001;
      if (rig) {
        if (graspTimer > 0) graspTimer -= 0.016;
        var reach = graspTimer > 0 ? 1.0 : 0.35;
        rig.root.position.y = -5 + Math.sin(t * 2.4) * 0.35;
        rig.root.rotation.y = 0.52 + Math.sin(t * 0.5) * 0.22;
        rig.lidar.rotation.z = t * 2.8;
        rig.shoulder.rotation.x = -0.55 - reach * 0.65 + Math.sin(t * 1.9) * 0.22;
        rig.shoulder.rotation.z = -0.22 + Math.cos(t * 1.4) * 0.14;
        rig.elbow.rotation.x = -0.65 - reach * 0.55 + Math.cos(t * 2.1) * 0.25;
        rig.wrist.rotation.y = t * 1.6;
        var pinch = graspTimer > 0 ? 0.09 : 0.22;
        rig.fL.position.x = -pinch;
        rig.fR.position.x = pinch;
      }
      if (targetOrb) {
        targetOrb.rotation.y = t * 1.4;
        targetOrb.position.y = 5 + Math.sin(t * 2.2) * 0.8;
      }
      return orig.apply(this, arguments);
    };
  }
  install();
})();
