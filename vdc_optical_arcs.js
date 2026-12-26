(function () {
  if (window.__sovOpticalArcsLoaded) return;
  window.__sovOpticalArcsLoaded = true;
  const host = window.location.hostname || Array.of("127", "0", "0", "1").join(".");
  let arcsVisible = true, lastBlock = 0, lastTx = "";
  const packets = Array.of(), group = new THREE.Group();
  group.name = "SOV_OPTICAL_BRIDGE";
  function makeCurve(x1, z1, x2, z2, h) {
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, 1.5, z1), new THREE.Vector3((x1 + x2) / 2, h, (z1 + z2) / 2), new THREE.Vector3(x2, 1.5, z2));
  }
  const trunks = Array.of(
    { c: makeCurve(-18, 0, 18, 0, 9.5), col: "#00ffcc" },
    { c: makeCurve(-18, 3, 18, 3, 8.2), col: "#38bdf8" },
    { c: makeCurve(-18, 6, 18, 6, 7.0), col: "#a855f7" }
  );
  trunks.forEach(t => {
    const geo = new THREE.TubeGeometry(t.c, 32, 0.08, 6, false);
    const mat = new THREE.MeshBasicMaterial({ color: t.col, transparent: true, opacity: 0.45 });
    group.add(new THREE.Mesh(geo, mat));
  });
  function spawnPacket(col, rev) {
    const tr = trunks.at(Math.floor(Math.random() * trunks.length));
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    group.add(mesh);
    packets.push({ mesh, curve: tr.c, t: 0, rev: !!rev, spd: 0.018 + Math.random() * 0.012 });
  }
  function tick() {
    requestAnimationFrame(tick);
    if (!window.scene) return;
    if (!window.scene.getObjectByName("SOV_OPTICAL_BRIDGE")) window.scene.add(group);
    group.visible = arcsVisible;
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets.at(i); p.t += p.spd;
      if (p.t >= 1) { group.remove(p.mesh); packets.splice(i, 1); continue; }
      const u = p.rev ? (1 - p.t) : p.t;
      p.mesh.position.copy(p.curve.getPoint(u));
    }
  }
  async function pollEvents() {
    try {
      const [sp, mk] = await Promise.all(Array.of(fetch(`http://${host}:8376/api/vdc/spatial-scene`).then(r => r.json()), fetch(`http://${host}:8382/api/crypto/market`).then(r => r.json())));
      const blk = (sp.ledger_tip || Array.of(0)).at(0);
      const tx = (mk.recent_txs || Array.of()).at(0)?.tx_hash || "";
      if (blk && blk !== lastBlock) { lastBlock = blk; spawnPacket("#39ff14", false); spawnPacket("#00ffcc", true); }
      if (tx && tx !== lastTx) { lastTx = tx; spawnPacket("#c084fc", false); }
    } catch (_) {}
  }
  window.toggleOpticalArcs = () => { arcsVisible = !arcsVisible; spawnPacket("#fbbf24", false); return arcsVisible; };
  tick(); setInterval(pollEvents, 2500); setInterval(() => { if (arcsVisible) spawnPacket("#38bdf8", Math.random() > 0.5); }, 1800);
})();
