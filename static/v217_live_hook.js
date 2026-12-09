(function(){
  if (window.ASTRA_V217_HOOKED) return;
  window.ASTRA_V217_HOOKED = true;
  var injected = false;
  var coreGrp = null, atmoMat = null, pts = null;

  function buildVisuals(scene, renderer) {
    if (injected || !scene || !window.THREE) return;
    injected = true;
    window.ASTRA_LIVE_SCENE = scene;
    window.ASTRA_LIVE_RENDERER = renderer;

    if (renderer) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
    }

    var key = new THREE.DirectionalLight(0x7dd3fc, 3.2);
    key.position.set(8, 12, 10);
    scene.add(key);

    var rim = new THREE.PointLight(0x00f5d4, 4.0, 40);
    rim.position.set(-6, 4, -8);
    scene.add(rim);

    coreGrp = new THREE.Group();
    coreGrp.name = "ASTRA_V217_PHOTOREAL";

    var coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x06182c,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      metalness: 0.9,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    });
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 4), coreMat);
    coreGrp.add(core);

    atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: { uTime: { value: 0 }, uAlert: { value: 0 } },
      vertexShader: "varying vec3 vNorm; void main(){ vNorm = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vNorm; uniform float uTime; uniform float uAlert; void main(){ float f = pow(0.72 - dot(vNorm, vec3(0.0,0.0,1.0)), 2.2); vec3 col = mix(vec3(0.0,0.92,1.0), vec3(1.0,0.2,0.45), uAlert); gl_FragColor = vec4(col * f * (1.5 + 0.35*sin(uTime*3.5)), clamp(f, 0.0, 0.95)); }"
    });
    coreGrp.add(new THREE.Mesh(new THREE.SphereGeometry(1.85, 32, 32), atmoMat));

    var ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x00f5d4,
      emissiveIntensity: 0.9,
      metalness: 0.95,
      roughness: 0.1
    });
    var r1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.03, 16, 100), ringMat);
    r1.rotation.x = Math.PI * 0.36;
    coreGrp.add(r1);

    var r2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.022, 16, 100), ringMat);
    r2.rotation.set(Math.PI * 0.58, 0.35, 0);
    coreGrp.add(r2);

    var COUNT = 1800;
    var pos = new Float32Array(COUNT * 3);
    var col = new Float32Array(COUNT * 3);
    var c1 = new THREE.Color(0x00f5d4);
    var c2 = new THREE.Color(0x38bdf8);
    for (var i = 0; i < COUNT; i++) {
      var rad = 2.0 + Math.random() * 4.5;
      var th = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(th) * rad;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
      pos[i * 3 + 2] = Math.sin(th) * rad;
      var mc = c1.clone().lerp(c2, Math.random());
      col[i * 3] = mc.r;
      col[i * 3 + 1] = mc.g;
      col[i * 3 + 2] = mc.b;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    pts = new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    coreGrp.add(pts);
    scene.add(coreGrp);
    coreGrp.userData = { core: core, r1: r1, r2: r2 };
  }

  function installHook() {
    if (!window.THREE || !THREE.WebGLRenderer) {
      setTimeout(installHook, 250);
      return;
    }
    var origRender = THREE.WebGLRenderer.prototype.render;
    THREE.WebGLRenderer.prototype.render = function(scene, camera) {
      if (!injected && scene && scene.isScene) {
        buildVisuals(scene, this);
      }
      if (coreGrp && coreGrp.userData.core) {
        var t = performance.now() * 0.001;
        var anom = Math.min(1, Number(window.ASTRA_ANOMALY_SCORE || 0) / 5.0);
        atmoMat.uniforms.uTime.value = t;
        atmoMat.uniforms.uAlert.value = anom;
        coreGrp.userData.core.rotation.y = t * 0.35;
        coreGrp.userData.r1.rotation.z = t * (0.5 + anom);
        coreGrp.userData.r2.rotation.z = -t * 0.32;
        if (pts) pts.rotation.y = t * 0.14;
      }
      return origRender.apply(this, arguments);
    };
  }
  installHook();
})();
