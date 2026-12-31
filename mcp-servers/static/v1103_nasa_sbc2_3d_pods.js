(function () {
  let podGroup = null;
  let fanRotors = Array.of();
  let podMeshes = Array.of();
  let airflowSystems = Array.of();
  let holoLabels = Array.of();
  let liveHw = null;

  const drawHoloCanvas = (canvas, title, accentCss, rpm, cfm, tempC, ddr5Text) => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(6, 14, 26, 0.86)";
    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentCss;
    ctx.font = "bold 24px Calibri, sans-serif";
    ctx.fillText(title, 26, 44);

    ctx.fillStyle = "#e0fbfc";
    ctx.font = "bold 22px Calibri, sans-serif";
    ctx.fillText(`${rpm} RPM  |  ${cfm} CFM  |  ${tempC}\u00B0C`, 26, 82);

    ctx.fillStyle = "#90e0ef";
    ctx.font = "20px Calibri, sans-serif";
    ctx.fillText(ddr5Text, 26, 116);
  };

  const buildHoloLabel = (rack, title, accentCss) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 144;
    drawHoloCanvas(canvas, title, accentCss, 2500, 170.0, 45.0, "DDR5 POOL: STANDBY");

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(0, 2.05, 0);
    sprite.scale.set(2.85, 0.8, 1);
    rack.add(sprite);
    return { canvas, tex, sprite, title, accentCss };
  };

  const refreshHoloLabels = () => {
    if (!liveHw || !liveHw.hardware_analysis || holoLabels.length === 0) return;
    const hwNodes = Array.of(...liveHw.hardware_analysis);
    const ramPct = liveHw.ram_decrease ? liveHw.ram_decrease.ram_used_pct : 0;
    holoLabels.forEach((lbl, idx) => {
      const node = hwNodes[idx];
      if (!node) return;
      const ddr5Short = `${node.ram_ddr5.split(" ")[0]} DDR5 (${ramPct}% SYS)`;
      drawHoloCanvas(lbl.canvas, lbl.title, lbl.accentCss, node.aero_fan_rpm, node.cfm_airflow, node.temp_c, ddr5Short);
      lbl.tex.needsUpdate = true;
    });
  };

  const pollHardware = async () => {
    if (document.hidden) return;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1102/ad_hardware", { signal: ctrl.signal });
      clearTimeout(tid);
      if (res.ok) {
        liveHw = await res.json();
        refreshHoloLabels();
      }
    } catch (e) {}
  };

  const buildAirflowParticles = (rack, yOff, accentHex) => {
    const count = 48;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = Math.random() * 0.36;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = yOff + Math.sin(a) * r;
      positions[i * 3 + 2] = 0.88 + Math.random() * 2.2;
      velocities[i] = 0.025 + Math.random() * 0.035;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: accentHex,
      size: 0.065,
      transparent: true,
      opacity: 0.82
    });
    const points = new THREE.Points(geo, mat);
    rack.add(points);
    return { points, positions, velocities, count, yOff };
  };

  const buildRackPod = (spec) => {
    const rack = new THREE.Group();
    rack.name = spec.id;
    rack.position.set(spec.x, 1.35, spec.z);

    const chassisGeo = new THREE.BoxGeometry(1.45, 2.7, 1.65);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0b132b,
      emissive: spec.accent,
      emissiveIntensity: 0.22,
      metalness: 0.75,
      roughness: 0.28
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    rack.add(chassis);

    const wireGeo = new THREE.EdgesGeometry(chassisGeo);
    const wireMat = new THREE.LineBasicMaterial({ color: spec.accent });
    rack.add(new THREE.LineSegments(wireGeo, wireMat));

    const podFans = Array.of();
    const podStreams = Array.of();
    const fanOffsets = Array.of(-0.68, 0.68);
    fanOffsets.forEach((yOff, fIdx) => {
      const shroudGeo = new THREE.RingGeometry(0.36, 0.48, 24);
      const shroudMat = new THREE.MeshBasicMaterial({ color: spec.accent, side: THREE.DoubleSide });
      const shroud = new THREE.Mesh(shroudGeo, shroudMat);
      shroud.position.set(0, yOff, 0.84);
      rack.add(shroud);

      const rotor = new THREE.Group();
      rotor.position.set(0, yOff, 0.855);
      for (let b = 0; b < 7; b++) {
        const bladeGeo = new THREE.BoxGeometry(0.08, 0.34, 0.02);
        const bladeMat = new THREE.MeshBasicMaterial({ color: 0xe0fbfc });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        const theta = (b / 7) * Math.PI * 2;
        blade.position.set(Math.cos(theta) * 0.18, Math.sin(theta) * 0.18, 0);
        blade.rotation.z = theta + 0.45;
        rotor.add(blade);
      }
      rotor.userData.dir = fIdx % 2 === 0 ? 1 : -1;
      rack.add(rotor);
      podFans.push(rotor);

      podStreams.push(buildAirflowParticles(rack, yOff, spec.accent));
    });

    holoLabels.push(buildHoloLabel(rack, spec.id, spec.accentCss));
    podMeshes.push({ mesh: chassis, baseAccent: spec.accent });
    fanRotors.push(podFans);
    airflowSystems.push(podStreams);
    return rack;
  };

  const ensurePods = () => {
    if (podGroup || typeof THREE === "undefined") return;
    const targetScene = window.scene || window.astraScene;
    if (!targetScene) return;

    podGroup = new THREE.Group();
    podGroup.name = "v1105_nasa_spaceborne2_pods";

    const specs = Array.of(
      { id: "NASA-EXEC-7900X-RTX5090", x: -4.2, z: -3.2, accent: 0x00f5d4, accentCss: "#00f5d4" },
      { id: "NASA-EXEC-14900K-RTX5090", x: 0.0, z: -3.8, accent: 0x00bbf9, accentCss: "#00bbf9" },
      { id: "HPE-SPACEBORNE-2-ISS", x: 4.2, z: -3.2, accent: 0xffd166, accentCss: "#ffd166" }
    );

    specs.forEach(s => podGroup.add(buildRackPod(s)));
    targetScene.add(podGroup);
    refreshHoloLabels();
  };

  const tempToHex = (tempC) => {
    if (tempC < 41.0) return 0x00f5d4;
    if (tempC < 48.5) return 0x38b000;
    if (tempC < 54.0) return 0xffd166;
    return 0xff4d6d;
  };

  const animatePods = () => {
    requestAnimationFrame(animatePods);
    if (document.hidden) return;
    ensurePods();
    if (!podGroup) return;

    const t = performance.now() * 0.001;
    const hwNodes = (liveHw && liveHw.hardware_analysis) ? Array.of(...liveHw.hardware_analysis) : Array.of();
    fanRotors.forEach((rotors, idx) => {
      const node = hwNodes[idx];
      const rpm = node ? node.aero_fan_rpm : (2500 + idx * 1400);
      const cfm = node ? node.cfm_airflow : 170.0;
      const tempC = node ? node.temp_c : 45.0;
      const radPerFrame = Math.min(0.65, (rpm / 6000.0) * 0.24);
      const cfmScale = Math.max(0.7, Math.min(2.2, cfm / 150.0));
      const streamColor = tempToHex(tempC);

      rotors.forEach(r => {
        r.rotation.z += radPerFrame * r.userData.dir;
      });

      if (holoLabels[idx]) {
        holoLabels[idx].sprite.position.y = 2.05 + 0.05 * Math.sin(t * 2.4 + idx);
      }

      if (airflowSystems[idx]) {
        airflowSystems[idx].forEach(sys => {
          sys.points.material.color.setHex(streamColor);
          const pos = sys.positions;
          for (let i = 0; i < sys.count; i++) {
            pos[i * 3 + 2] += sys.velocities[i] * cfmScale;
            pos[i * 3] *= 1.006;
            if (pos[i * 3 + 2] > 3.25) {
              const r = Math.random() * 0.34;
              const a = Math.random() * Math.PI * 2;
              pos[i * 3] = Math.cos(a) * r;
              pos[i * 3 + 1] = sys.yOff + Math.sin(a) * r;
              pos[i * 3 + 2] = 0.88;
            }
          }
          sys.points.geometry.attributes.position.needsUpdate = true;
        });
      }

      if (podMeshes[idx]) {
        const heatRatio = Math.max(0.15, Math.min(0.85, (tempC - 30.0) / 45.0));
        podMeshes[idx].mesh.material.emissiveIntensity = heatRatio;
      }
    });
  };

  pollHardware();
  setInterval(pollHardware, 4000);
  animatePods();
})();
