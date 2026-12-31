(function () {
  if (window.__ASTRA_V180_ACTIVE) return;
  window.__ASTRA_V180_ACTIVE = true;

  let bloomApplied = false;
  let bloomStrength = 1.15;

  function makeOuterHaloTex() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, "rgba(255, 248, 210, 0.95)");
    g.addColorStop(0.22, "rgba(255, 160, 40, 0.55)");
    g.addColorStop(0.55, "rgba(0, 235, 255, 0.18)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new window.THREE.CanvasTexture(c);
  }

  function applyOpticalBloom() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE || bloomApplied) return;

    const renderer = window.__ASTRA_RENDERER || window.renderer;
    if (renderer && window.THREE.ToneMapping) {
      renderer.toneMapping = window.THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.28;
    }

    // 1. Volumetric Core Halo around Golden-Amber Constellation
    const constGrp = sc.getObjectByName("astra_v178_amber_constellation");
    if (constGrp) {
      const haloMat = new window.THREE.SpriteMaterial({
        map: makeOuterHaloTex(),
        color: 0xffb84d,
        transparent: true,
        opacity: 0.68,
        blending: window.THREE.AdditiveBlending,
        depthWrite: false
      });
      const coreHalo = new window.THREE.Sprite(haloMat);
      coreHalo.name = "astra_v180_core_bloom_halo";
      coreHalo.scale.set(4.4, 4.4, 1);
      constGrp.add(coreHalo);
    }

    // 2. Sub-Surface Cyan Rim Glow Shell beneath Thermal Terrain
    const terrain = sc.getObjectByName("astra_v178_thermal_terrain");
    if (terrain && terrain.geometry) {
      const glowMat = new window.THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.16,
        blending: window.THREE.AdditiveBlending,
        depthWrite: false
      });
      const glowShell = new window.THREE.Mesh(terrain.geometry, glowMat);
      glowShell.name = "astra_v180_terrain_bloom_shell";
      glowShell.position.copy(terrain.position);
      glowShell.position.y -= 0.03;
      sc.add(glowShell);
    }

    // 3. CSS GPU-Accelerated Canvas Optical Bloom Filter
    const cvs = document.querySelector("canvas");
    if (cvs) {
      cvs.style.filter = "contrast(1.08) saturate(1.24) drop-shadow(0 0 12px rgba(0, 235, 255, 0.32))";
    }

    bloomApplied = true;
  }

  function pulseBloom() {
    requestAnimationFrame(pulseBloom);
    applyOpticalBloom();
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc) return;
    const halo = sc.getObjectByName("astra_v180_core_bloom_halo");
    if (halo) {
      const s = (4.1 + Math.sin(Date.now() * 0.0022) * 0.35) * bloomStrength;
      halo.scale.set(s, s, 1);
    }
  }

  async function syncBloomIntensity() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();
      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      const sig = Number(ae.anomaly_sigma) || 1.4;
      bloomStrength = Math.max(0.95, Math.min(1.45, 0.92 + sig * 0.12));
    } catch (e) {}
  }

  setInterval(syncBloomIntensity, 2600);
  syncBloomIntensity();
  pulseBloom();
})();
