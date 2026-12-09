(function(){
  if (window.ASTRA_V215_ACTIVE) return;
  window.ASTRA_V215_ACTIVE = true;
  var applied = false;

  function buildEnv(renderer) {
    if (!window.THREE || !renderer) return null;
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    var geo = new THREE.SphereGeometry(20, 32, 16);
    var mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: false, color: 0x061326 });
    envScene.add(new THREE.Mesh(geo, mat));
    var l1 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    l1.position.set(10, 8, 6);
    envScene.add(l1);
    var l2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    l2.position.set(-10, -4, 8);
    envScene.add(l2);
    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  function upgradeScene() {
    var scene = window.ASTRA_SCENE || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.scene);
    var renderer = window.ASTRA_RENDERER || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.renderer);
    if (!scene || !window.THREE) return false;

    if (renderer) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      var envTex = buildEnv(renderer);
      if (envTex) scene.environment = envTex;
    }

    var keyLight = new THREE.DirectionalLight(0x7dd3fc, 2.4);
    keyLight.position.set(6, 9, 7);
    scene.add(keyLight);

    var rimLight = new THREE.PointLight(0x00f5d4, 3.0, 25);
    rimLight.position.set(-5, 3, -6);
    scene.add(rimLight);

    var coreGrp = new THREE.Group();
    coreGrp.name = "ASTRA_V215_PBR_CORE";

    var coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x07192f,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    var coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 4), coreMat);
    coreGrp.add(coreMesh);

    var atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: { uTime: { value: 0 }, uAlert: { value: 0 } },
      vertexShader: "varying vec3 vNorm; void main(){ vNorm = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vNorm; uniform float uTime; uniform float uAlert; void main(){ float f = pow(0.68 - dot(vNorm, vec3(0.0,0.0,1.0)), 2.6); vec3 col = mix(vec3(0.0,0.85,1.0), vec3(1.0,0.18,0.42), uAlert); gl_FragColor = vec4(col * f * (1.2 + 0.25*sin(uTime*3.0)), f * 0.9); }"
    });
    var atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.42, 32, 32), atmoMat);
    coreGrp.add(atmoMesh);

    var ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.6,
      metalness: 0.95,
      roughness: 0.15
    });
    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.018, 16, 96), ringMat);
    ring1.rotation.x = Math.PI * 0.38;
    coreGrp.add(ring1);

    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.012, 16, 96), ringMat);
    ring2.rotation.set(Math.PI * 0.55, 0.3, 0);
    coreGrp.add(ring2);

    scene.add(coreGrp);
    window.ASTRA_V215_CORE = { grp: coreGrp, core: coreMesh, atmo: atmoMat, r1: ring1, r2: ring2 };
    return true;
  }

  function declutterHUD() {
    var nodes = document.querySelectorAll("div, section, aside");
    nodes.forEach(function(el) {
      var t = (el.innerText || "");
      if (t.indexOf("FULL MATRIX & LAYER CONTROL") !== -1 && el.offsetHeight < 340) {
        el.style.display = "none";
      }
    });
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!applied) applied = upgradeScene();
    var c = window.ASTRA_V215_CORE;
    if (!c) return;
    var sec = ts * 0.001;
    var anom = Math.min(1, Number(window.ASTRA_ANOMALY_SCORE || 0) / 5.0);
    c.atmo.uniforms.uTime.value = sec;
    c.atmo.uniforms.uAlert.value = anom;
    c.core.rotation.y = sec * 0.25;
    c.r1.rotation.z = sec * (0.4 + anom);
    c.r2.rotation.z = -sec * 0.28;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", declutterHUD);
  } else {
    declutterHUD();
  }
  requestAnimationFrame(loop);
})();
