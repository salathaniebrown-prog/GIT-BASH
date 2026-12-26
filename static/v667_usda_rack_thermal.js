(() => {
  if (window.__v667ThermalMounted) return;
  window.__v667ThermalMounted = true;

  function findRackInstanced(scene) {
    let found = null;
    if (!scene) return null;
    scene.traverse((obj) => {
      if (obj.isInstancedMesh && obj.name === "v665_DualDC_64Racks") found = obj;
    });
    return found;
  }

  async function syncRackColors() {
    const scene = window.scene || window.__ASTRA_SCENE__;
    const racks = findRackInstanced(scene);
    if (!window.THREE || !racks) return;

    let baseLoad = 0.68;
    try {
      const res = await fetch("http://localhost:8345/health", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (typeof d.dwdm_rtt_ms === "number") baseLoad = Math.min(0.95, 0.5 + d.dwdm_rtt_ms * 0.2);
      }
    } catch (_) {}

    const color = new window.THREE.Color();
    const now = Date.now() * 0.0015;
    for (let i = 0; i < 64; i++) {
      const wave = 0.5 + 0.5 * Math.sin(now + i * 0.37);
      const load = Math.min(1, baseLoad * 0.7 + wave * 0.3);
      if (load < 0.72) {
        color.setHex(0x00e5ff); // Cool cyan (<65C)
      } else if (load < 0.88) {
        color.setHex(0x00ff88); // Optimal emerald (65-74C)
      } else {
        color.setHex(0xffab00); // High-compute amber (>75C)
      }
      racks.setColorAt(i, color);
    }
    if (racks.instanceColor) racks.instanceColor.needsUpdate = true;
  }

  setInterval(syncRackColors, 2000);
  setTimeout(syncRackColors, 1200);
})();
