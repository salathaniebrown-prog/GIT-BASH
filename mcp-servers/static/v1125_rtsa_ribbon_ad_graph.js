(function () {
  let rootGroup = null;
  let adNodesGroup = null;
  let ribbonLine = null;
  let ribbonGlow = null;
  let adNodes = Array.of();
  let tgtPackets = Array.of();
  let rtsaKbps = 12.0;
  let rtsaMult = 1.0;

  const pollData = async () => {
    if (document.hidden) return;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1099/telemetry", { signal: ctrl.signal });
      clearTimeout(tid);
      if (res.ok) {
        const d = await res.json();
        if (d.rtsa_8088) {
          rtsaKbps = d.rtsa_8088.ingress_kbps || 0.0;
          rtsaMult = d.rtsa_8088.ring_speed_mult || 1.0;
        }
      }
    } catch (e) {}
  };

  const makeAdLabel = (text, colorCss) => {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 72;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(6, 14, 26, 0.85)";
    ctx.strokeStyle = colorCss;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(6, 6, 372, 60, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colorCss;
    ctx.font = "bold 20px Calibri, sans-serif";
    ctx.fillText(text, 20, 43);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.scale.set(2.1, 0.4, 1);
    sprite.position.set(0, 0.55, 0);
    return sprite;
  };

  const ensureSceneLayers = () => {
    if (rootGroup || typeof THREE === "undefined") return;
    const scene = window.scene || window.astraScene;
    if (!scene) return;

    rootGroup = new THREE.Group();
    rootGroup.name = "v1126_rtsa_ribbon_and_ad_graph";

    // 1. Live :8088 RTSA Binary Spectrum Ribbon (64 bins)
    const bins = 64;
    const pts = new Float32Array(bins * 3);
    for (let i = 0; i < bins; i++) {
      const u = (i / (bins - 1)) * 2 - 1;
      pts[i * 3] = u * 8.5;
      pts[i * 3 + 1] = 4.6 + Math.cos(u * 1.4) * 1.1;
      pts[i * 3 + 2] = -4.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    ribbonLine = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x00f5d4 }));
    rootGroup.add(ribbonLine);

    const glowPts = new Float32Array(pts);
    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute("position", new THREE.BufferAttribute(glowPts, 3));
    ribbonGlow = new THREE.Points(glowGeo, new THREE.PointsMaterial({ color: 0xf15bb5, size: 0.09, transparent: true, opacity: 0.85 }));
    rootGroup.add(ribbonGlow);

    // 2. Tappable 3D Active Directory (ASTRA.LOCAL) Group + Kerberos TGT Conduits
    adNodesGroup = new THREE.Group();
    adNodesGroup.name = "v1126_ad_tappable_nodes";
    rootGroup.add(adNodesGroup);

    const dcSpecs = Array.of(
      { id: "ASTRA-DC01$ [PDC]", pos: new THREE.Vector3(-2.4, 3.65, -2.2), color: 0x38b000, css: "#38b000", targets: Array.of(new THREE.Vector3(-4.2, 2.7, -3.2), new THREE.Vector3(0.0, 2.7, -3.8)) },
      { id: "svc_mesh_8321 [SPN]", pos: new THREE.Vector3(2.4, 3.65, -2.2), color: 0x00bbf9, css: "#00bbf9", targets: Array.of(new THREE.Vector3(0.0, 2.7, -3.8), new THREE.Vector3(4.2, 2.7, -3.2)) },
      { id: "HPE-SBC2-DL360$ [WARM]", pos: new THREE.Vector3(5.6, 2.5, -2.4), color: 0xffd166, css: "#ffd166", targets: Array.of(new THREE.Vector3(4.2, 2.7, -3.2)) }
    );

    dcSpecs.forEach((spec, sIdx) => {
      const holder = new THREE.Group();
      holder.name = spec.id;
      holder.position.copy(spec.pos);
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.36, 0),
        new THREE.MeshBasicMaterial({ color: spec.color, wireframe: true })
      );
      holder.add(core);
      holder.add(makeAdLabel(spec.id, spec.css));
      adNodesGroup.add(holder);
      adNodes.push({ holder, core, basePos: spec.pos.clone() });

      spec.targets.forEach((tPos, tIdx) => {
        const linePts = Array.of(spec.pos.clone(), tPos.clone());
        const lGeo = new THREE.BufferGeometry().setFromPoints(linePts);
        const lMat = new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.45 });
        rootGroup.add(new THREE.Line(lGeo, lMat));

        // Dual Kerberos TGT / TGS authentication packets pulsing along each conduit
        for (let p = 0; p < 2; p++) {
          const pkt = new THREE.Mesh(
            new THREE.SphereGeometry(0.075, 10, 10),
            new THREE.MeshBasicMaterial({ color: p === 0 ? 0xffffff : spec.color })
          );
          rootGroup.add(pkt);
          tgtPackets.push({
            mesh: pkt,
            start: spec.pos.clone(),
            end: tPos.clone(),
            phase: (sIdx * 0.31) + (tIdx * 0.23) + (p * 0.5),
            speed: 0.38 + (p * 0.14)
          });
        }
      });
    });

    scene.add(rootGroup);
  };

  const animateV1126 = () => {
    requestAnimationFrame(animateV1126);
    if (document.hidden) return;
    ensureSceneLayers();
    if (!rootGroup || !ribbonLine) return;

    const t = performance.now() * 0.001;
    const amp = 0.25 + Math.min(1.4, (rtsaKbps / 32.0) + (rtsaMult - 1.0) * 0.45);
    const pos = ribbonLine.geometry.attributes.position.array;
    const gPos = ribbonGlow.geometry.attributes.position.array;
    const bins = pos.length / 3;

    for (let i = 0; i < bins; i++) {
      const u = (i / (bins - 1)) * 2 - 1;
      const wave = Math.sin(i * 0.45 + t * 5.2 * rtsaMult) * Math.cos(i * 0.18 - t * 2.8) * amp;
      const yVal = 4.6 + Math.cos(u * 1.4) * 1.1 + wave;
      pos[i * 3 + 1] = yVal;
      gPos[i * 3 + 1] = yVal + 0.04;
    }
    ribbonLine.geometry.attributes.position.needsUpdate = true;
    ribbonGlow.geometry.attributes.position.needsUpdate = true;

    adNodes.forEach((n, idx) => {
      n.core.rotation.y = t * 1.2 + idx;
      n.core.rotation.x = t * 0.7;
      n.holder.position.y = n.basePos.y + Math.sin(t * 2.1 + idx) * 0.07;
    });

    tgtPackets.forEach(pkt => {
      const raw = (t * pkt.speed + pkt.phase) % 2.0;
      const alpha = raw <= 1.0 ? raw : (2.0 - raw);
      pkt.mesh.position.lerpVectors(pkt.start, pkt.end, alpha);
    });
  };

  pollData();
  setInterval(pollData, 3500);
  animateV1126();
})();
