(function(){
  if (window.__ASTRA_DEEPSPACE_TSL_V500) return;
  window.__ASTRA_DEEPSPACE_TSL_V500 = true;

  function bootDeepSpaceTSL(){
    if (!window.scene || !window.THREE) { setTimeout(bootDeepSpaceTSL, 350); return; }
    const THREE = window.THREE, scene = window.scene;
    const cam = window.camera || scene.children.find(c => c.isCamera);

    // 1. TSL-Style Procedural 3D FBM Turbulence + Inverted Fresnel Volumetric Nebula Shader
    const nebulaUniforms = {
      uTime: { value: 0.0 },
      uSunPos: { value: new THREE.Vector3(0.0, 6.0, -78.0) },
      uTurbulence: { value: 1.45 },
      uCoreColor: { value: new THREE.Color(0x00f0ff) },
      uRimColor: { value: new THREE.Color(0xa29bfe) },
      uScatterColor: { value: new THREE.Color(0xffeaa7) }
    };

    const tslVert = [
      'uniform float uTime;',
      'uniform float uTurbulence;',
      'varying vec3 vWorldPos;',
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'varying float vTurb;',
      'float hash31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
      'float noise3D(vec3 p){',
      '  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),',
      '             mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z);',
      '}',
      'void main(){',
      '  float n1 = noise3D(position * 0.18 + vec3(uTime * 0.08));',
      '  float n2 = noise3D(position * 0.42 - vec3(uTime * 0.12)) * 0.5;',
      '  vTurb = (n1 + n2) * uTurbulence;',
      '  vec3 displaced = position + normal * (vTurb * 1.85);',
      '  vec4 wp = modelMatrix * vec4(displaced, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  vNormalW = normalize(mat3(modelMatrix) * normal);',
      '  vViewDir = normalize(cameraPosition - wp.xyz);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n');

    const tslFrag = [
      'uniform float uTime;',
      'uniform vec3 uSunPos;',
      'uniform vec3 uCoreColor;',
      'uniform vec3 uRimColor;',
      'uniform vec3 uScatterColor;',
      'varying vec3 vWorldPos;',
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'varying float vTurb;',
      'void main(){',
      '  float ndotv = abs(dot(vNormalW, vViewDir));',
      '  // Inverted Fresnel: bright luminous interior scattering, soft volumetric feathering at edges',
      '  float invFresnel = pow(ndotv, 1.65);',
      '  vec3 lightDir = normalize(uSunPos - vWorldPos);',
      '  float forwardScatter = pow(max(dot(-vViewDir, lightDir), 0.0), 3.0);',
      '  vec3 neb = mix(uRimColor, uCoreColor, clamp(vTurb * 0.65, 0.0, 1.0));',
      '  neb += uScatterColor * (forwardScatter * 0.75);',
      '  float pulse = 0.85 + 0.15 * sin(uTime * 1.3 + vTurb * 5.0);',
      '  gl_FragColor = vec4(neb * pulse, clamp(invFresnel * 0.42 + forwardScatter * 0.25, 0.04, 0.62));',
      '}'
    ].join('\n');

    const nebulaMat = new THREE.ShaderMaterial({
      uniforms: nebulaUniforms,
      vertexShader: tslVert,
      fragmentShader: tslFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    // 2. Deep Space Volumetric Nebula Shells + Stylized Volumetric God Rays (Cones)
    const deepSpaceGrp = new THREE.Group();
    deepSpaceGrp.position.set(0, 4.0, -78.0);

    const innerNebula = new THREE.Mesh(new THREE.IcosahedronGeometry(16.0, 4), nebulaMat);
    const outerNebula = new THREE.Mesh(new THREE.IcosahedronGeometry(26.0, 3), nebulaMat);
    deepSpaceGrp.add(innerNebula);
    deepSpaceGrp.add(outerNebula);

    // Stylized Volumetric God Rays radiating outward from deep-space stellar core
    const rayMat = new THREE.ShaderMaterial({
      uniforms: { uTime: nebulaUniforms.uTime, uColor: { value: new THREE.Color(0xffeaa7) } },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vNormalW;',
        'varying vec3 vViewDir;',
        'void main(){',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vNormalW = normalize(mat3(modelMatrix) * normal);',
        '  vViewDir = normalize(cameraPosition - wp.xyz);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uColor;',
        'varying vec2 vUv;',
        'varying vec3 vNormalW;',
        'varying vec3 vViewDir;',
        'void main(){',
        '  float edgeFade = pow(abs(dot(vNormalW, vViewDir)), 2.0);',
        '  float beamFade = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));',
        '  float shimmer = 0.75 + 0.25 * sin(uTime * 2.1 + vUv.x * 18.0);',
        '  gl_FragColor = vec4(uColor * shimmer, edgeFade * beamFade * 0.24);',
        '}'
      ].join('\n'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    for (let r = 0; r < 7; r++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 42.0, 16, 1, true), rayMat);
      cone.rotation.z = (r / 7) * Math.PI * 2;
      cone.rotation.x = 0.35 + (r % 3) * 0.25;
      deepSpaceGrp.add(cone);
    }
    scene.add(deepSpaceGrp);

    // 3. High-Density Hierarchical GPU InstancedMesh Star/Telemetry Cluster (Zero-CPU-Bottleneck Single Draw Call)
    const starCount = 2400;
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const instStars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    instStars.frustumCulled = true;

    const dummy = new THREE.Object3D();
    const cTmp = new THREE.Color();
    const palette = Array.of(0x00f0ff, 0x55efc4, 0xa29bfe, 0xffeaa7, 0x74b9ff);
    for (let i = 0; i < starCount; i++) {
      const rad = 14.0 + Math.random() * 58.0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2.0 * Math.random() - 1.0);
      dummy.position.set(
        rad * Math.sin(phi) * Math.cos(theta),
        4.0 + rad * Math.cos(phi) * 0.55,
        -78.0 + rad * Math.sin(phi) * Math.sin(theta)
      );
      const sc = 0.5 + Math.random() * 1.6;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      instStars.setMatrixAt(i, dummy.matrix);
      cTmp.setHex(palette[i % palette.length]);
      instStars.setColorAt(i, cTmp);
    }
    instStars.instanceMatrix.needsUpdate = true;
    if (instStars.instanceColor) instStars.instanceColor.needsUpdate = true;
    scene.add(instStars);

    const tslBadge = document.createElement('div');
    tslBadge.style.cssText = 'position:fixed;bottom:112px;left:10px;z-index:9997;pointer-events:none;background:rgba(2,10,18,0.90);border:1px solid #00cec9;padding:4px 8px;font-family:monospace;font-size:10px;color:#00cec9;';
    tslBadge.textContent = 'TSL VOLUMETRIC NEBULA + GOD RAYS + 2400 GPU INSTANCES';
    document.body.appendChild(tslBadge);

    async function syncDeepSpaceTelemetry(){
      const host = window.location.hostname || 'localhost';
      try {
        const r = await fetch('http://' + host + ':8355/api/assistant/pulse');
        const d = await r.json();
        const coh = (d.htop_5d && d.htop_5d.coherence) ? Number(d.htop_5d.coherence) : 99.2;
        nebulaUniforms.uTurbulence.value = Number((1.1 + (coh - 95.0) * 0.14).toFixed(2));
        tslBadge.innerHTML = 'TSL NEBULA // TURB: <b>' + nebulaUniforms.uTurbulence.value + '</b> | INV-FRESNEL + GOD RAYS | <b>2,400</b> INSTANCES';
      } catch(e) {}
    }

    syncDeepSpaceTelemetry();
    setInterval(syncDeepSpaceTelemetry, 4000);

    function animDeepSpace(){
      const t = performance.now() * 0.001;
      nebulaUniforms.uTime.value = t;
      innerNebula.rotation.y += 0.0018;
      outerNebula.rotation.y -= 0.0011;
      instStars.rotation.y += 0.0007;
      requestAnimationFrame(animDeepSpace);
    }
    animDeepSpace();
  }
  bootDeepSpaceTSL();
})();
