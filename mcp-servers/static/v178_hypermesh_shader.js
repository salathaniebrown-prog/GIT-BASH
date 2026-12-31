(function () {
  if (window.__ASTRA_V178_ACTIVE) return;
  window.__ASTRA_V178_ACTIVE = true;

  let terrainMesh = null;
  let constellationGroup = null;
  let liveEnergy = 1.0;
  let liveSigma = 1.5;

  function makeGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0.0, "rgba(255, 250, 220, 1.0)");
    g.addColorStop(0.28, "rgba(255, 165, 45, 0.92)");
    g.addColorStop(0.65, "rgba(255, 75, 15, 0.35)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new window.THREE.CanvasTexture(c);
  }

  function buildVisualCore() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE || terrainMesh) return;

    // 1. Subdivided Cyan-to-Violet Thermal Wireframe Terrain
    const geo = new window.THREE.PlaneGeometry(11, 11, 44, 44);
    geo.rotateX(-Math.PI / 2);
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    geo.setAttribute("color", new window.THREE.BufferAttribute(colors, 3));

    const mat = new window.THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
      blending: window.THREE.AdditiveBlending
    });
    terrainMesh = new window.THREE.Mesh(geo, mat);
    terrainMesh.position.y = -1.35;
    terrainMesh.name = "astra_v178_thermal_terrain";
    sc.add(terrainMesh);

    // 2. Suspended Golden-Amber Hyper-Constellation Lattice
    constellationGroup = new window.THREE.Group();
    constellationGroup.position.set(0, 1.45, 0);
    constellationGroup.name = "astra_v178_amber_constellation";

    const ico = new window.THREE.IcosahedronGeometry(1.35, 1);
    const wireGeo = new window.THREE.WireframeGeometry(ico);
    const wireMat = new window.THREE.LineBasicMaterial({
      color: 0xff9d3b,
      transparent: true,
      opacity: 0.42,
      blending: window.THREE.AdditiveBlending
    });
    constellationGroup.add(new window.THREE.LineSegments(wireGeo, wireMat));

    const glowTex = makeGlowTexture();
    const posAttr = ico.attributes.position;
    const seen = Array.of();
    for (let i = 0; i < posAttr.count; i++) {
      const vx = Number(posAttr.getX(i).toFixed(2));
      const vy = Number(posAttr.getY(i).toFixed(2));
      const vz = Number(posAttr.getZ(i).toFixed(2));
      const key = vx + "_" + vy + "_" + vz;
      if (seen.includes(key)) continue;
      seen.push(key);

      const spMat = new window.THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffcc70,
        transparent: true,
        blending: window.THREE.AdditiveBlending
      });
      const sp = new window.THREE.Sprite(spMat);
      sp.position.set(vx, vy, vz);
      const sz = (seen.length % 3 === 0) ? 0.58 : 0.36;
      sp.scale.set(sz, sz, 1);
      constellationGroup.add(sp);
    }
    sc.add(constellationGroup);
  }

  function animateFrame() {
    requestAnimationFrame(animateFrame);
    buildVisualCore();
    if (!terrainMesh) return;

    const t = Date.now() * 0.0014;
    const pos = terrainMesh.geometry.attributes.position;
    const col = terrainMesh.geometry.attributes.color;
    const amp = 0.65 + Math.min(1.4, liveSigma * 0.25);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x * 0.55, z * 0.55);
      const ridge = Math.exp(-dist * dist * 0.48);
      const wave =
        Math.sin(x * 1.15 + t) * Math.cos(z * 1.15 - t * 0.8) * 0.55 +
        Math.sin((x + z) * 2.1 - t * 1.3) * 0.28;
      const y = Math.max(0.0, (wave + 0.62) * ridge * amp * liveEnergy);
      pos.setY(i, y);

      // Color gradient: Violet/Indigo base -> Electric Cyan mid -> Mint/White peak
      const hNorm = Math.min(1.0, y / 1.35);
      const r = hNorm < 0.45 ? (0.36 * (1.0 - hNorm * 2.0)) : (0.15 * hNorm);
      const g = Math.min(1.0, 0.18 + hNorm * 0.85);
      const b = Math.min(1.0, 0.88 + hNorm * 0.12);
      col.setXYZ(i, r, g, b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;

    if (constellationGroup) {
      constellationGroup.rotation.y += 0.0035;
      constellationGroup.rotation.x = Math.sin(t * 0.4) * 0.12;
    }
  }

  async function syncTelemetryDrive() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();
      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      liveSigma = Number(ae.anomaly_sigma) || 1.5;
      liveEnergy = Math.max(0.75, Math.min(1.65, (Number(aos.backhaul_gbps) || 8.0) / 7.5));
    } catch (e) {}
  }

  setInterval(syncTelemetryDrive, 2200);
  syncTelemetryDrive();
  animateFrame();
})();
