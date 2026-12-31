(function () {
  if (window.__ASTRA_V153_ACTIVE) return;
  window.__ASTRA_V153_ACTIVE = true;

  const beamLines = Array.of();

  function ensureClusterBeams() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE || beamLines.length > 0) return;

    const coords = Array.of(
      Array.of(Array.of(0, 1.8, 0), Array.of(-2.4, 0.4, 1.6)),
      Array.of(Array.of(0, 1.8, 0), Array.of(2.4, 0.4, 1.6)),
      Array.of(Array.of(0, 1.8, 0), Array.of(2.0, -1.1, -1.9)),
      Array.of(Array.of(0, 1.8, 0), Array.of(-2.0, -1.1, -1.9))
    );

    for (let i = 0; i < coords.length; i++) {
      const pair = coords.at(i);
      const p1 = pair.at(0);
      const p2 = pair.at(1);
      const pts = Array.of(
        new window.THREE.Vector3(p1.at(0), p1.at(1), p1.at(2)),
        new window.THREE.Vector3(p2.at(0), p2.at(1), p2.at(2))
      );
      const geom = new window.THREE.BufferGeometry().setFromPoints(pts);
      const mat = new window.THREE.LineBasicMaterial({ color: 0x00ff99, transparent: true, opacity: 0.65 });
      const line = new window.THREE.Line(geom, mat);
      line.name = "astra_cluster_rtt_beam_" + i;
      sc.add(line);
      beamLines.push(line);
    }
  }

  async function updateBeamColors() {
    ensureClusterBeams();
    if (beamLines.length === 0) return;
    try {
      const res = await fetch("http://localhost:8321/api/cluster_mesh");
      const d = await res.json();
      const nodes = (d.nodes || Array.of()).slice(1);
      for (let i = 0; i < beamLines.length; i++) {
        const line = beamLines.at(i);
        const nd = nodes.at(i);
        if (!nd) continue;
        if (nd.state !== "ONLINE") {
          line.material.color.setHex(0xff4d4d);
        } else if (nd.rtt_ms > 60) {
          line.material.color.setHex(0xffaa00);
        } else {
          line.material.color.setHex(0x00ff99);
        }
      }
    } catch (e) {}
  }

  setInterval(updateBeamColors, 3000);
  updateBeamColors();
})();
