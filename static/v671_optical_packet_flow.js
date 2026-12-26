(() => {
  if (window.__v671OpticalMounted) return;
  window.__v671OpticalMounted = true;

  // Compact COPY PORTS button next to v665 pill
  const cpBtn = document.createElement("div");
  Object.assign(cpBtn.style, {
    position: "fixed",
    top: "38px",
    left: "12px",
    zIndex: "9999",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#80cbc4",
    background: "rgba(5, 14, 28, 0.86)",
    border: "1px solid rgba(128, 203, 196, 0.45)",
    cursor: "pointer"
  });
  cpBtn.textContent = "COPY FULL PORTS";
  document.body.appendChild(cpBtn);

  cpBtn.onclick = async () => {
    try {
      const r = await fetch("http://localhost:8364/api/v668/discovery", { cache: "no-store" });
      const d = await r.json();
      const out = d.nodes.map(n => `:${n.port} ${n.role} [${n.online ? "ONLINE" : "OFFLINE"}] http://localhost:${n.port}`).join("\n");
      await navigator.clipboard.writeText(out);
      cpBtn.textContent = `COPIED ${d.nodes.length} PORTS!`;
      setTimeout(() => { cpBtn.textContent = "COPY FULL PORTS"; }, 2500);
    } catch (_) {
      cpBtn.textContent = "PORT LIST READY (:8364)";
    }
  };

  let packets = [];
  function ensurePackets(scene) {
    if (!window.THREE || !scene || packets.length > 0) return;
    const THREE = window.THREE;
    const geo = new THREE.SphereGeometry(0.32, 8, 8);
    for (let i = 0; i < 24; i++) {
      const isVaultUplink = i >= 18;
      const mat = new THREE.MeshBasicMaterial({ color: isVaultUplink ? 0xffd54f : 0x00ffcc });
      const m = new THREE.Mesh(geo, mat);
      m.userData = { phase: i / 24, dir: i % 2 === 0 ? 1 : -1, uplink: isVaultUplink };
      scene.add(m);
      packets.push(m);
    }
  }

  function animateOptical() {
    requestAnimationFrame(animateOptical);
    const scene = window.scene || window.__ASTRA_SCENE__;
    if (scene) ensurePackets(scene);
    const t = Date.now() * 0.00045;
    packets.forEach((p) => {
      const u = (t + p.userData.phase) % 1;
      if (p.userData.uplink) {
        // Gold Merkle proof stream from Crypto Vault (0, 5.4, 14) up to DWDM Bridge (0, 6.5, 0)
        p.position.set(0, 5.4 + u * 1.1, 14 * (1 - u));
      } else {
        // Cyan 3,000-strand DWDM optical packets between DC-ALPHA (-75) and DC-BETA (+75)
        const x = p.userData.dir * (-75 + u * 150);
        p.position.set(x, 6.5 + Math.sin(u * Math.PI * 4) * 0.22, p.userData.dir * 0.35);
      }
    });
  }
  animateOptical();
})();
