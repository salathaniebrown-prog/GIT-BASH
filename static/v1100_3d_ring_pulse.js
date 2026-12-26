(function () {
  let latestV1099 = null;
  let pulseGroup = null;
  let lastAlertTs = 0;

  const triggerRamAudioPulse = () => {
    const now = Date.now();
    if (now - lastAlertTs < 30000) return;
    lastAlertTs = now;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(264, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {}
  };

  const fetchTelemetry = async () => {
    if (document.hidden) return;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1099/telemetry", { signal: ctrl.signal });
      clearTimeout(tid);
      if (res.ok) latestV1099 = await res.json();
    } catch (e) {}
  };

  const ensureOrbitalRing = () => {
    if (pulseGroup || typeof THREE === "undefined") return;
    const targetScene = window.scene || window.astraScene;
    if (!targetScene) return;
    pulseGroup = new THREE.Group();
    pulseGroup.name = "v1101_7model_rtsa_solar_ring";
    const baseColors = Array.of(0x00f5d4, 0x38b000, 0xffd166, 0x00bbf9, 0xf15bb5, 0x9b5de5, 0xff9f1c);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const geo = new THREE.OctahedronGeometry(0.45, 1);
      const mat = new THREE.MeshBasicMaterial({ color: baseColors[i], wireframe: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(angle) * 6.5, 1.8, Math.sin(angle) * 6.5);
      mesh.userData.baseColor = baseColors[i];
      pulseGroup.add(mesh);
    }
    targetScene.add(pulseGroup);
  };

  const animatePulse = () => {
    requestAnimationFrame(animatePulse);
    if (document.hidden) return;
    ensureOrbitalRing();
    if (!pulseGroup) return;

    const t = performance.now() * 0.001;
    const solarKw = latestV1099 ? latestV1099.telemetry.solar_kw : 142.8;
    const solarFactor = Math.max(0.85, Math.min(1.85, solarKw / 140.0));
    const rtsaMult = (latestV1099 && latestV1099.rtsa_8088) ? latestV1099.rtsa_8088.ring_speed_mult : 1.0;
    const ramPct = latestV1099 ? latestV1099.htop.ram_pct : 45.0;
    const ramAlert = ramPct >= 78.0;

    if (ramAlert) triggerRamAudioPulse();

    pulseGroup.rotation.y += 0.0045 * solarFactor * rtsaMult;

    const models = latestV1099 ? Array.of(...latestV1099.htop.models) : Array.of();
    Array.of(...pulseGroup.children).forEach((mesh, idx) => {
      const cpu = models[idx] ? models[idx].cpu_pct : 15.0;
      const alertWave = ramAlert ? (1.22 + 0.25 * Math.sin(t * 9.0 + idx)) : 1.0;
      const pulse = (1.0 + (cpu / 100.0) * 0.65 * Math.sin(t * 4.0 + idx)) * alertWave;
      mesh.scale.set(pulse * solarFactor, pulse * solarFactor, pulse * solarFactor);
      mesh.rotation.x = t * 0.9 * rtsaMult + idx;
      if (ramAlert) {
        mesh.material.color.setHex(Math.sin(t * 10.0) > 0 ? 0xff1e56 : 0xffac41);
      } else {
        mesh.material.color.setHex(mesh.userData.baseColor);
      }
    });
  };

  fetchTelemetry();
  setInterval(fetchTelemetry, 3000);
  animatePulse();
})();
