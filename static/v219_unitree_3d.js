(function(){
  if (window.ASTRA_V219_3D) return;
  window.ASTRA_V219_3D = true;
  var built = false;
  var bot = null, jet = null, rArm = null, lArm = null, lLeg = null, rLeg = null, headScan = null;

  function build3DAssets(scene) {
    if (built || !scene || !window.THREE) return;
    built = true;

    var armorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 1.0
    });
    var glowMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.6,
      metalness: 0.5,
      roughness: 0.1
    });
    var goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.85,
      metalness: 0.95,
      roughness: 0.15
    });

    // 1. Full 3D PBR Articulated Unitree H1/G1 Humanoid
    bot = new THREE.Group();
    bot.name = "ASTRA_V219_UNITREE_3D";
    bot.position.set(-14, -4, 14);
    bot.scale.set(2.4, 2.4, 2.4);

    var torso = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 1.2), armorMat);
    torso.position.y = 4.2;
    bot.add(torso);

    var chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 24), glowMat);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 4.4, 0.62);
    bot.add(chestCore);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), armorMat);
    head.position.set(0, 6.3, 0);
    bot.add(head);

    var visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.55), glowMat);
    visor.position.set(0, 6.32, 0.45);
    bot.add(visor);

    headScan = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 3.2, 32, 1, -0.45, 0.9),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
    );
    headScan.rotation.x = -Math.PI / 2;
    headScan.position.set(0, 6.8, 0);
    bot.add(headScan);

    lArm = new THREE.Group();
    lArm.position.set(-1.45, 5.4, 0);
    var lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 2.6, 16), armorMat);
    lArmMesh.position.y = -1.2;
    lArm.add(lArmMesh);
    bot.add(lArm);

    // Right OpenVLA 7-DoF Manipulator Arm + Gold Claw
    rArm = new THREE.Group();
    rArm.position.set(1.45, 5.4, 0);
    var rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 2.7, 16), goldMat);
    rArmMesh.position.y = -1.2;
    rArm.add(rArmMesh);
    var claw = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 12, 24, Math.PI * 1.4), glowMat);
    claw.position.set(0, -2.65, 0.15);
    rArm.add(claw);
    bot.add(rArm);

    lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 3.2, 16), armorMat);
    lLeg.position.set(-0.62, 1.5, 0);
    bot.add(lLeg);

    rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 3.2, 16), armorMat);
    rLeg.position.set(0.62, 1.5, 0);
    bot.add(rLeg);

    scene.add(bot);

    // 2. 3D PBR Astra Twin-Jet Interceptor
    jet = new THREE.Group();
    jet.name = "ASTRA_V219_JET_3D";
    var fuselage = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.5, 16), armorMat);
    fuselage.rotation.x = Math.PI / 2;
    jet.add(fuselage);

    var wings = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 2.1), goldMat);
    wings.position.set(0, 0, -0.6);
    jet.add(wings);

    var thruster = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 16), glowMat);
    thruster.position.set(0, 0, -3.2);
    jet.add(thruster);

    jet.scale.set(1.8, 1.8, 1.8);
    scene.add(jet);
  }

  function hook() {
    if (!window.THREE || !THREE.WebGLRenderer) return setTimeout(hook, 200);
    var orig = THREE.WebGLRenderer.prototype.render;
    THREE.WebGLRenderer.prototype.render = function(scene, camera) {
      if (!built && scene && scene.isScene) build3DAssets(scene);
      var t = performance.now() * 0.001;
      if (bot) {
        bot.position.y = -4 + Math.sin(t * 2.2) * 0.35;
        bot.rotation.y = 0.45 + Math.sin(t * 0.6) * 0.25;
        if (headScan) headScan.rotation.z = t * 2.4;
        if (rArm) {
          rArm.rotation.x = -0.75 + Math.sin(t * 1.8) * 0.35;
          rArm.rotation.z = -0.25 + Math.cos(t * 1.4) * 0.18;
        }
        if (lArm) lArm.rotation.x = Math.sin(t * 1.8) * 0.25;
      }
      if (jet) {
        var ang = t * 0.55;
        jet.position.set(Math.cos(ang) * 26, 11 + Math.sin(t * 1.5) * 2.5, Math.sin(ang) * 26);
        jet.rotation.y = -ang;
        jet.rotation.z = 0.38;
      }
      return orig.apply(this, arguments);
    };
  }
  hook();
})();
