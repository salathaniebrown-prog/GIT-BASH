(() => {
  if (window.__v666ClickHealMounted) return;
  window.__v666ClickHealMounted = true;

  const toast = document.createElement("div");
  Object.assign(toast.style, {
    position: "fixed",
    top: "38px",
    right: "12px",
    zIndex: "10000",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#e0f7fa",
    background: "rgba(6, 18, 36, 0.9)",
    border: "1px solid rgba(0, 229, 255, 0.45)",
    display: "none",
    pointerEvents: "none"
  });
  document.body.appendChild(toast);

  function showToast(msg, color = "#7ef9ff") {
    toast.textContent = msg;
    toast.style.color = color;
    toast.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.display = "none"; }, 3500);
  }

  function findBeacons(scene) {
    const list = [];
    if (!scene) return list;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.userData && typeof obj.userData.port === "number") {
        list.push(obj);
      }
    });
    return list;
  }

  async function triggerHeal(mesh) {
    const info = mesh.userData;
    mesh.material.color.setHex(0x00e5ff);
    showToast(`HEALING :${info.port} (${info.role})...`, "#00e5ff");
    try {
      const res = await fetch("http://localhost:8364/api/v666/heal_port", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port: info.port })
      });
      const out = await res.json();
      if (out.ok) {
        mesh.material.color.setHex(0x00ff88);
        showToast(`HEALED :${info.port} -> ${out.message}`, "#00ff88");
      } else {
        showToast(`:${info.port} -> ${out.message || "EXTERNAL/UNMAPPED"}`, "#ffaa00");
      }
    } catch (_) {
      showToast(`:8364 HEAL BRIDGE OFFLINE`, "#ff5252");
    }
  }

  function getHit(clientX, clientY) {
    const scene = window.scene || window.__ASTRA_SCENE__;
    const camera = window.camera || window.__ASTRA_CAMERA__;
    if (!window.THREE || !scene || !camera) return null;
    const beacons = findBeacons(scene);
    if (beacons.length === 0) return null;

    const mouse = new window.THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    const raycaster = new window.THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(beacons, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  window.addEventListener("pointermove", (e) => {
    const hit = getHit(e.clientX, e.clientY);
    if (hit) {
      document.body.style.cursor = "pointer";
      const d = hit.userData;
      showToast(`:${d.port} ${d.role} [${d.online ? "ONLINE" : "OFFLINE - TAP TO HEAL"}]`);
    } else if (document.body.style.cursor === "pointer") {
      document.body.style.cursor = "default";
    }
  });

  window.addEventListener("click", (e) => {
    const hit = getHit(e.clientX, e.clientY);
    if (hit) triggerHeal(hit);
  });
})();
