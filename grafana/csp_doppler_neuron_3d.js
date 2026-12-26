(function(){
  if (window.__ASTRA_CSP_NEURON_V498) return;
  window.__ASTRA_CSP_NEURON_V498 = true;

  function bootCspNeuron(){
    if (!window.scene || !window.THREE) { setTimeout(bootCspNeuron, 350); return; }
    const THREE = window.THREE, scene = window.scene;
    const cam = window.camera || scene.children.find(c => c.isCamera);

    const dopplerUniforms = {
      uTime: { value: 0.0 },
      uVelocityC: { value: 0.18 },
      uPulseHz: { value: 12.0 }
    };

    const dopplerVert = [
      'uniform float uTime;',
      'uniform float uVelocityC;',
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'varying float vShift;',
      'void main(){',
      '  vec3 p = position + normal * (0.08 * sin(uTime * 6.0 + position.y * 4.0));',
      '  vec4 wp = modelMatrix * vec4(p, 1.0);',
      '  vNormalW = normalize(mat3(modelMatrix) * normal);',
      '  vViewDir = normalize(cameraPosition - wp.xyz);',
      '  float cosTheta = dot(vNormalW, vViewDir);',
      '  float beta = clamp(uVelocityC * cosTheta, -0.75, 0.75);',
      '  vShift = sqrt((1.0 + beta) / (1.0 - beta)) - 1.0;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n');

    const dopplerFrag = [
      'uniform float uTime;',
      'uniform float uPulseHz;',
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'varying float vShift;',
      'void main(){',
      '  float fresnel = pow(1.0 - max(dot(vNormalW, vViewDir), 0.0), 2.2);',
      '  vec3 restCol = vec3(0.0, 0.94, 1.0);',
      '  vec3 blueShift = vec3(0.35, 0.65, 1.0);',
      '  vec3 redShift = vec3(1.0, 0.28, 0.38);',
      '  vec3 col = vShift >= 0.0 ? mix(restCol, blueShift, clamp(vShift * 2.2, 0.0, 1.0)) : mix(restCol, redShift, clamp(-vShift * 2.2, 0.0, 1.0));',
      '  float wave = 0.75 + 0.25 * sin(uTime * uPulseHz + vShift * 14.0);',
      '  gl_FragColor = vec4((col + fresnel * 0.55) * wave, 0.88);',
      '}'
    ].join('\n');

    const dopplerMat = new THREE.ShaderMaterial({
      uniforms: dopplerUniforms,
      vertexShader: dopplerVert,
      fragmentShader: dopplerFrag,
      transparent: true
    });

    const neuronGrp = new THREE.Group();
    neuronGrp.position.set(0, 2.2, -24.0);
    neuronGrp.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 3), dopplerMat));

    const synapsePulses = Array.of();
    for (let b = 0; b < 8; b++) {
      const phi = (b / 8) * Math.PI * 2;
      const theta = (b % 2 === 0 ? 0.55 : -0.45);
      const pts = Array.of();
      for (let s = 0; s <= 16; s++) {
        const r = 1.3 + s * 0.48;
        pts.push(new THREE.Vector3(
          Math.cos(phi) * Math.cos(theta) * r + Math.sin(s * 0.7 + b) * 0.35,
          Math.sin(theta) * r + Math.cos(s * 0.5 + b) * 0.3,
          Math.sin(phi) * Math.cos(theta) * r
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      neuronGrp.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.055, 6, false),
        new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0x00f0ff : 0xa29bfe, wireframe: true, transparent: true, opacity: 0.7 })
      ));
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffeaa7 }));
      neuronGrp.add(pulse);
      synapsePulses.push({ mesh: pulse, curve: curve, phase: b * 0.125 });
    }
    scene.add(neuronGrp);

    const cv = document.querySelector('canvas');
    if (cv) cv.style.filter = 'contrast(1.16) saturate(1.28) brightness(1.06) drop-shadow(0 0 12px rgba(0,240,255,0.28))';

    const ppVignette = document.createElement('div');
    ppVignette.style.cssText = 'position:fixed;inset:0;z-index:9989;pointer-events:none;background:radial-gradient(circle at center, transparent 58%, rgba(1,6,12,0.68) 100%);box-shadow:inset 0 0 38px rgba(0,240,255,0.12);';
    document.body.appendChild(ppVignette);

    const cspBadge = document.createElement('div');
    cspBadge.style.cssText = 'position:fixed;bottom:84px;left:10px;z-index:9997;pointer-events:none;background:rgba(2,10,18,0.90);border:1px solid #fd79a8;padding:4px 8px;font-family:monospace;font-size:10px;color:#fd79a8;';
    cspBadge.textContent = 'CSP DOPPLER + SYNAPSE COUPLING: SYNCING...';
    document.body.appendChild(cspBadge);

    let spikeHz = 18.5, spikeVel = 0.55, avgRttMs = 1.6, liveRpm = 12400;

    async function syncSynapticRate(){
      const host = window.location.hostname || 'localhost';
      try {
        const r = await fetch('http://' + host + ':8355/api/fw1/osiris');
        const d = await r.json();
        const p11 = Object.values(d.ports_11 || {});
        const upRtts = p11.filter(x => x.up).map(x => Number(x.rtt_ms || 1.5));
        avgRttMs = upRtts.length ? (upRtts.reduce((a, b) => a + b, 0) / upRtts.length) : 2.0;
        liveRpm = (d.fw1 && d.fw1.rpm) ? Number(d.fw1.rpm) : 12400;
        const rpmFactor = Math.max(0.5, (liveRpm - 9500) / 4500);
        const rttBoost = Math.max(0.4, 3.2 / Math.max(0.5, avgRttMs));
        spikeHz = Number((12.0 + rpmFactor * rttBoost * 18.0).toFixed(1));
        spikeVel = Math.min(2.4, Math.max(0.35, 0.35 + rpmFactor * rttBoost * 0.45));
        dopplerUniforms.uPulseHz.value = spikeHz;
        cspBadge.innerHTML = 'CSP DOPPLER // SYNAPSE: <b>' + spikeHz + ' Hz</b> | 11P_RTT: <b>' + avgRttMs.toFixed(2) + 'ms</b> | RPM: <b>' + liveRpm + '</b>';
      } catch(e) {}
    }

    syncSynapticRate();
    setInterval(syncSynapticRate, 1200);

    let lastCamZ = cam ? cam.position.z : 0, phaseAcc = 0, prevT = performance.now() * 0.001;
    function animCsp(){
      const now = performance.now() * 0.001;
      const dt = Math.min(0.05, now - prevT);
      prevT = now;
      phaseAcc += dt * spikeVel;
      dopplerUniforms.uTime.value = now;
      if (cam) {
        const vz = (lastCamZ - cam.position.z) * 12.0;
        lastCamZ = cam.position.z;
        dopplerUniforms.uVelocityC.value = Math.max(-0.65, Math.min(0.65, 0.16 * Math.sin(now * 0.9) + vz));
      }
      neuronGrp.rotation.y += 0.006;
      synapsePulses.forEach(sp => {
        const u = (phaseAcc + sp.phase) % 1.0;
        sp.mesh.position.copy(sp.curve.getPointAt(u));
      });
      requestAnimationFrame(animCsp);
    }
    animCsp();
  }
  bootCspNeuron();
})();
