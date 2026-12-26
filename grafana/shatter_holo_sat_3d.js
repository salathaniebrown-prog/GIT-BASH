(function(){
  if (window.__ASTRA_SHATTER_HOLO_V499) return;
  window.__ASTRA_SHATTER_HOLO_V499 = true;

  function bootShatterHolo(){
    if (!window.scene || !window.THREE) { setTimeout(bootShatterHolo, 350); return; }
    const THREE = window.THREE, scene = window.scene;

    // 1. Procedural Normal Map + GPU-Astra Noise DataTexture
    const sz = 64, normData = new Uint8Array(sz * sz * 4);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const i = (y * sz + x) * 4;
        const nx = Math.sin(x * 0.35) * Math.cos(y * 0.35);
        const ny = Math.cos(x * 0.28) * Math.sin(y * 0.42);
        normData[i]     = Math.floor((nx * 0.5 + 0.5) * 255);
        normData[i + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
        normData[i + 2] = 235;
        normData[i + 3] = 255;
      }
    }
    const normalTex = new THREE.DataTexture(normData, sz, sz, THREE.RGBAFormat);
    normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
    normalTex.needsUpdate = true;

    // 2. Non-Indexed Shatter Geometry with Per-Triangle Centroid & Random Seed Attributes
    const baseGeo = new THREE.IcosahedronGeometry(2.1, 3).toNonIndexed();
    const posAttr = baseGeo.attributes.position;
    const vCount = posAttr.count;
    const centroids = new Float32Array(vCount * 3);
    const seeds = new Float32Array(vCount);

    for (let i = 0; i < vCount; i += 3) {
      const cx = (posAttr.getX(i) + posAttr.getX(i + 1) + posAttr.getX(i + 2)) / 3.0;
      const cy = (posAttr.getY(i) + posAttr.getY(i + 1) + posAttr.getY(i + 2)) / 3.0;
      const cz = (posAttr.getZ(i) + posAttr.getZ(i + 1) + posAttr.getZ(i + 2)) / 3.0;
      const rnd = Math.abs(Math.sin(cx * 12.9898 + cy * 78.233 + cz * 37.719));
      for (let k = 0; k < 3; k++) {
        centroids[(i + k) * 3]     = cx;
        centroids[(i + k) * 3 + 1] = cy;
        centroids[(i + k) * 3 + 2] = cz;
        seeds[i + k] = rnd;
      }
    }
    baseGeo.setAttribute('aCentroid', new THREE.BufferAttribute(centroids, 3));
    baseGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const shatterUniforms = {
      uTime: { value: 0.0 },
      uShatter: { value: 0.28 },
      uWrap: { value: 0.55 },
      uSunDir: { value: new THREE.Vector3(0.75, 0.55, 0.45).normalize() },
      uNormalMap: { value: normalTex }
    };

    const shatterVert = [
      'attribute vec3 aCentroid;',
      'attribute float aSeed;',
      'uniform float uTime;',
      'uniform float uShatter;',
      'varying vec3 vNormalW;',
      'varying vec2 vUv;',
      'varying float vNoise;',
      'varying float vEdge;',
      'float astraHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }',
      'void main(){',
      '  vUv = uv * 4.0;',
      '  float n = astraHash(aCentroid + floor(uTime * 0.5) * 0.01);',
      '  vNoise = n;',
      '  float activeBlast = smoothstep(0.15, 0.95, uShatter * (0.65 + aSeed));',
      '  vEdge = activeBlast;',
      '  vec3 radial = normalize(aCentroid + vec3(0.001));',
      '  vec3 localOffset = (position - aCentroid) * (1.0 - activeBlast * 0.42);',
      '  vec3 exploded = aCentroid + localOffset + radial * (activeBlast * 2.6 * (0.4 + n));',
      '  vNormalW = normalize(mat3(modelMatrix) * normal);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(exploded, 1.0);',
      '}'
    ].join('\n');

    const shatterFrag = [
      'uniform float uTime;',
      'uniform float uWrap;',
      'uniform vec3 uSunDir;',
      'uniform sampler2D uNormalMap;',
      'varying vec3 vNormalW;',
      'varying vec2 vUv;',
      'varying float vNoise;',
      'varying float vEdge;',
      'void main(){',
      '  if (vNoise < vEdge * 0.58) discard;',
      '  vec3 mapN = texture2D(uNormalMap, vUv + vec2(uTime * 0.04, 0.0)).xyz * 2.0 - 1.0;',
      '  vec3 N = normalize(vNormalW + mapN * 0.45);',
      '  float wrapDiff = max(0.0, (dot(N, uSunDir) + uWrap) / (1.0 + uWrap));',
      '  float scan = 0.82 + 0.18 * sin(gl_FragCoord.y * 0.65 - uTime * 9.0);',
      '  vec3 holoCyan = vec3(0.0, 0.92, 1.0);',
      '  vec3 solarGold = vec3(1.0, 0.84, 0.42);',
      '  vec3 burnEdge = vec3(1.0, 0.35, 0.45);',
      '  vec3 baseCol = mix(holoCyan, solarGold, wrapDiff * 0.72);',
      '  baseCol = mix(baseCol, burnEdge, smoothstep(0.25, 0.85, vEdge));',
      '  gl_FragColor = vec4(baseCol * (0.45 + wrapDiff * 0.85) * scan, 0.90);',
      '}'
    ].join('\n');

    const shatterMat = new THREE.ShaderMaterial({
      uniforms: shatterUniforms,
      vertexShader: shatterVert,
      fragmentShader: shatterFrag,
      transparent: true,
      side: THREE.DoubleSide
    });

    // 3. Holographic Satellite Bus + Solar Array Wings in Corridor (Z = -14m)
    const holoSatGrp = new THREE.Group();
    holoSatGrp.position.set(0, 2.35, -14.0);
    const coreMesh = new THREE.Mesh(baseGeo, shatterMat);
    holoSatGrp.add(coreMesh);

    const wingGeo = new THREE.BoxGeometry(3.4, 0.05, 0.95);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.65 });
    const wingL = new THREE.Mesh(wingGeo, wingMat); wingL.position.set(-3.4, 0, 0);
    const wingR = new THREE.Mesh(wingGeo, wingMat); wingR.position.set(3.4, 0, 0);
    holoSatGrp.add(wingL); holoSatGrp.add(wingR);
    scene.add(holoSatGrp);

    const badge = document.createElement('div');
    badge.style.cssText = 'position:fixed;top:188px;right:10px;z-index:9997;pointer-events:none;background:rgba(2,10,18,0.90);border:1px solid #ffeaa7;padding:5px 9px;font-family:monospace;font-size:10px;color:#ffeaa7;';
    badge.textContent = 'HOLO-SAT SHATTER // SOLAR WRAP + GPU-ASTRA NOISE';
    document.body.appendChild(badge);

    let targetShatter = 0.25;
    async function syncSatShatter(){
      const host = window.location.hostname || 'localhost';
      try {
        const r = await fetch('http://' + host + ':8355/api/assistant/pulse');
        const d = await r.json();
        const sats = (d.planetary && d.planetary.satellites) || Array.of();
        const iss = sats[0] || { name: 'ISS-ZARYA', alt_km: 418.4, vel_kmh: 27580 };
        const coh = (d.htop_5d && d.htop_5d.coherence) ? Number(d.htop_5d.coherence) : 99.1;
        targetShatter = Math.max(0.08, Math.min(0.88, (100.0 - coh) * 0.35 + ((iss.alt_km % 15.0) / 28.0)));
        const sunAng = (Date.now() * 0.0002) % (Math.PI * 2);
        shatterUniforms.uSunDir.value.set(Math.cos(sunAng), 0.55, Math.sin(sunAng)).normalize();
        badge.innerHTML = 'HOLO-SAT: <b>' + iss.name + '</b> (' + iss.alt_km + 'km)<br>SHATTER: <b>' + (targetShatter * 100).toFixed(1) + '%</b> | WRAP-DIFFUSE + NORMAL MAP';
      } catch(e) {}
    }

    syncSatShatter();
    setInterval(syncSatShatter, 2500);

    function animShatter(){
      const t = performance.now() * 0.001;
      shatterUniforms.uTime.value = t;
      const pulseWave = 0.14 * Math.sin(t * 1.4);
      shatterUniforms.uShatter.value += ((targetShatter + pulseWave) - shatterUniforms.uShatter.value) * 0.08;
      holoSatGrp.rotation.y += 0.008;
      wingL.rotation.x = Math.sin(t * 0.7) * 0.25;
      wingR.rotation.x = -Math.sin(t * 0.7) * 0.25;
      requestAnimationFrame(animShatter);
    }
    animShatter();
  }
  bootShatterHolo();
})();
