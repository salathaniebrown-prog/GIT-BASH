(() => {
  if (window.__v692PopcMounted) return;
  window.__v692PopcMounted = true;

  const pill = document.createElement("div");
  Object.assign(pill.style, {
    position: "fixed",
    top: "168px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#ffd740",
    background: "rgba(22, 14, 4, 0.92)",
    border: "1px solid rgba(255, 215, 64, 0.6)",
    cursor: "pointer"
  });
  pill.textContent = "PoPC CONSENSUS | TAP TO MINT THERMAL-COMPUTE BLOCK";
  document.body.appendChild(pill);

  let arcs = [];
  function ensureArcs(scene) {
    if (!window.THREE || !scene || arcs.length > 0) return;
    const THREE = window.THREE;
    const targets = [new THREE.Vector3(-75, 4, 0), new THREE.Vector3(75, 4, 0)];
    const vaultTop = new THREE.Vector3(0, 5.4, 14);
    targets.forEach((src) => {
      const mid = new THREE.Vector3(src.x * 0.5, 14, 7);
      const curve = new THREE.QuadraticBezierCurve3(src, mid, vaultTop);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
      const mat = new THREE.LineBasicMaterial({ color: 0xffd740, transparent: true, opacity: 0.25 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      arcs.push(line);
    });
  }

  async function refreshChain() {
    const sc = window.scene || window.__ASTRA_SCENE__;
    if (sc) ensureArcs(sc);
    try {
      const r = await fetch("http://localhost:8372/api/v692/popc_chain", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) {
        pill.textContent = `PoPC BLOCK #${d.tip_height} | BURNED: ${d.total_burned_astra} ASTRA | REWARDS: ${d.total_validator_rewards_astra} [TAP MINT]`;
      }
    } catch (_) {}
  }

  pill.onclick = async () => {
    pill.textContent = "SEALING H100 THERMAL TELEMETRY INTO BLOCK...";
    arcs.forEach((a) => { a.material.opacity = 1.0; setTimeout(() => { a.material.opacity = 0.25; }, 1400); });
    try {
      await fetch("http://localhost:8372/api/v692/mint_popc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fee_astra: 1850 })
      });
      refreshChain();
    } catch (_) {}
  };

  setInterval(refreshChain, 5000);
  setTimeout(refreshChain, 1500);
})();
