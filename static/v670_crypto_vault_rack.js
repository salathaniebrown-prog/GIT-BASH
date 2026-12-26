(() => {
  if (window.__v670VaultMounted) return;
  window.__v670VaultMounted = true;

  let vaultGroup = null;
  let hsmRing = null;
  let pulseWave = null;
  let lastTxId = null;
  let pulseEnergy = 0;

  // Compact bottom-left single-line vault readout
  const bar = document.createElement("div");
  bar.id = "v670-crypto-vault-bar";
  Object.assign(bar.style, {
    position: "fixed",
    bottom: "10px",
    left: "12px",
    zIndex: "9999",
    padding: "6px 10px",
    borderRadius: "6px",
    fontFamily: "monospace",
    fontSize: "11px",
    color: "#ffd54f",
    background: "rgba(10, 14, 24, 0.88)",
    border: "1px solid rgba(255, 213, 79, 0.5)",
    boxShadow: "0 0 14px rgba(255, 193, 7, 0.2)",
    cursor: "pointer"
  });
  bar.textContent = "VAULT :8370 | CONNECTING...";
  bar.title = "Tap to fire a live ASN.1 DER transaction pulse on :8370";
  document.body.appendChild(bar);

  bar.onclick = async () => {
    bar.textContent = "VAULT :8370 | SIGNING ASN.1 DER...";
    try {
      await fetch("http://localhost:8372/api/crypto/transact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "purchase", amountBTC: 0.001, recipient: "DC-ALPHA-HSM" })
      });
      pollVault();
    } catch (_) {
      bar.textContent = "VAULT :8370 | OFFLINE (TAP BEACON TO HEAL)";
    }
  };

  function buildVault3D(scene) {
    if (!window.THREE || !scene || vaultGroup) return;
    const THREE = window.THREE;
    vaultGroup = new THREE.Group();
    vaultGroup.name = "CRYPTO_VAULT_RACK_8370";
    vaultGroup.position.set(0, 0, 14);

    // Armored gold-trimmed HSM chassis
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 5.4, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x332200, metalness: 0.85, roughness: 0.25 })
    );
    core.position.y = 2.7;
    vaultGroup.add(core);

    // Rotating cryptographic HSM halo ring
    hsmRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.09, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd54f })
    );
    hsmRing.rotation.x = Math.PI / 2;
    hsmRing.position.y = 3.2;
    vaultGroup.add(hsmRing);

    // Optical DER transaction pulse ring
    pulseWave = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.3, 36),
      new THREE.MeshBasicMaterial({ color: 0x00ffcc, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    pulseWave.rotation.x = Math.PI / 2;
    pulseWave.position.y = 0.2;
    vaultGroup.add(pulseWave);

    scene.add(vaultGroup);
  }

  function animateVault() {
    requestAnimationFrame(animateVault);
    if (hsmRing) hsmRing.rotation.z += 0.015;
    if (pulseWave && pulseEnergy > 0.01) {
      pulseWave.position.y += 0.14;
      pulseWave.scale.setScalar(1 + (1 - pulseEnergy) * 1.4);
      pulseWave.material.opacity = pulseEnergy;
      pulseEnergy *= 0.94;
      if (pulseEnergy <= 0.02) {
        pulseWave.position.y = 0.2;
        pulseWave.scale.setScalar(1);
        pulseWave.material.opacity = 0;
      }
    }
  }
  animateVault();

  async function pollVault() {
    const scene = window.scene || window.__ASTRA_SCENE__;
    if (scene) buildVault3D(scene);
    try {
      const r = await fetch("http://localhost:8372/api/crypto/status", { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      const latest = Array.isArray(d.recent) && d.recent.length > 0 ? d.recent[0] : null;
      const txId = latest ? latest[0] : "GENESIS";
      const hashShort = latest ? String(latest[4]).slice(0, 12) : "DER-READY";
      if (txId !== lastTxId) {
        lastTxId = txId;
        pulseEnergy = 1.0;
      }
      bar.textContent = `VAULT :8370 | ${Number(d.balanceBTC).toFixed(6)} BTC | DER:${hashShort} [TAP PULSE]`;
    } catch (_) {
      bar.textContent = "VAULT :8370 | STANDBY";
    }
  }

  setInterval(pollVault, 2500);
  setTimeout(pollVault, 700);
})();
