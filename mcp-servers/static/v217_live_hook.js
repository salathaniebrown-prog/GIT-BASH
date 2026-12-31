(function(){
  if (window.ASTRA_V218_SCALED) return;
  window.ASTRA_V218_SCALED = true;
  var injected = false;
  var coreGrp = null, atmoMat = null, coreMat = null, pts = null, r1 = null, r2 = null;

  function makePlanetTex() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    var ctx = c.getContext("2d");
    var g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, "#020b18");
    g.addColorStop(0.5, "#072038");
    g.addColorStop(1, "#020b18");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 420; i++) {
      var x = Math.random() * 512;
      var y = Math.random() * 256;
      var rad = 2 + Math.random() * 14;
      ctx.fillStyle = i % 3 === 0 ? "rgba(0, 245, 212, 0.22)" : "rgba(56, 189, 248, 0.16)";
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx < 512; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 256); ctx.stroke();
    }
    for (var gy = 0; gy < 256; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(512, gy); ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function buildVisuals(scene, renderer) {
    if (injected || !scene || !window.THREE) return;
    injected = true;

    if (renderer) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.4;
    }

    var key = new THREE.DirectionalLight(0x7dd3fc, 3.6);
    key.position.set(45, 60, 50);
    scene.add(key);

    var rim = new THREE.PointLight(0x00f5d4, 5.0, 220);
    rim.position.set(-40, 25, -45);
    scene.add(rim);

    coreGrp = new THREE.Group();
    coreGrp.name = "ASTRA_V218_FULLSCALE";

    var tex = makePlanetTex();
    coreMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });
    var core = new THREE.Mesh(new THREE.SphereGeometry(12.5, 48, 48), coreMat);
    coreGrp.add(core);

    atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: { uTime: { value: 0 }, uAlert: { value: 0 } },
      vertexShader: "varying vec3 vNorm; void main(){ vNorm = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vNorm; uniform float uTime; uniform float uAlert; void main(){ float f = pow(0.75 - dot(vNorm, vec3(0.0,0.0,1.0)), 2.0); vec3 col = mix(vec3(0.0,0.92,1.0), vec3(1.0,0.22,0.45), uAlert); gl_FragColor = vec4(col * f * (1.6 + 0.35*sin(uTime*3.0)), clamp(f, 0.0, 0.95)); }"
    });
    coreGrp.add(new THREE.Mesh(new THREE.SphereGeometry(15.2, 48, 48), atmoMat));

    var ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.1,
      metalness: 0.95,
      roughness: 0.12,
      transparent: true,
      opacity: 0.85
    });
    r1 = new THREE.Mesh(new THREE.TorusGeometry(21.0, 0.22, 16, 128), ringMat);
    r1.rotation.x = Math.PI * 0.38;
    coreGrp.add(r1);

    r2 = new THREE.Mesh(new THREE.TorusGeometry(27.5, 0.16, 16, 128), ringMat);
    r2.rotation.set(Math.PI * 0.56, 0.35, 0);
    coreGrp.add(r2);

    var COUNT = 3200;
    var pos = new Float32Array(COUNT * 3);
    var col = new Float32Array(COUNT * 3);
    var c1 = new THREE.Color(0x00f5d4);
    var c2 = new THREE.Color(0x38bdf8);
    var c3 = new THREE.Color(0xfbbf24);
    for (var i = 0; i < COUNT; i++) {
      var rad = 18.0 + Math.random() * 52.0;
      var th = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(th) * rad;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14.0;
      pos[i * 3 + 2] = Math.sin(th) * rad;
      var mc = i % 15 === 0 ? c3 : c1.clone().lerp(c2, Math.random());
      col[i * 3] = mc.r;
      col[i * 3 + 1] = mc.g;
      col[i * 3 + 2] = mc.b;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    pts = new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    coreGrp.add(pts);
    scene.add(coreGrp);
    coreGrp.userData = { core: core };
  }

  function installHook() {
    if (!window.THREE || !THREE.WebGLRenderer) {
      return setTimeout(installHook, 200);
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
        coreGrp.userData.core.rotation.y = t * 0.18;
        if (r1) r1.rotation.z = t * (0.28 + anom * 0.6);
        if (r2) r2.rotation.z = -t * 0.19;
        if (pts) pts.rotation.y = t * 0.06;
      }
      return origRender.apply(this, arguments);
    };
  }
  installHook();
})();
