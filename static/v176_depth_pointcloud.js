(function () {
  if (window.__ASTRA_V176_ACTIVE) return;
  window.__ASTRA_V176_ACTIVE = true;

  let cloudMesh = null;

  function ensurePointCloud() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE || cloudMesh) return;

    const geo = new window.THREE.BufferGeometry();
    const pos = new Float32Array(48 * 3);
    geo.setAttribute("position", new window.THREE.BufferAttribute(pos, 3));
    const mat = new window.THREE.PointsMaterial({ color: 0xff3b7f, size: 0.065 });
    cloudMesh = new window.THREE.Points(geo, mat);
    cloudMesh.name = "astra_v176_rgbd_pointcloud";
    sc.add(cloudMesh);
  }

  async function pollPointCloud() {
    ensurePointCloud();
    try {
      const res = await fetch("http://localhost:8321/api/depth_obstacles");
      const d = await res.json();
      const pts = d.points || Array.of();
      if (cloudMesh && pts.length > 0) {
        const attr = cloudMesh.geometry.getAttribute("position");
        for (let i = 0; i < pts.length && i < 48; i++) {
          const pt = pts.at(i);
          attr.setXYZ(i, Number(pt.at(0)) || 0, Number(pt.at(1)) || 0, Number(pt.at(2)) || 0);
        }
        attr.needsUpdate = true;
        cloudMesh.material.color.setHex(d.avoidance_active ? 0xff2a2a : 0x00f0ff);
      }
      const r3 = document.querySelector("#astra-v171-cockpit div:nth-child(4)");
      if (r3 && d.avoidance_active) {
        r3.textContent = "AVOID [" + d.obstacle_dist_m + "m] -> vx:" + d.replanned_vx + " az:" + d.replanned_az;
        r3.style.color = "#ff7b7b";
      } else if (r3) {
        r3.style.color = "#b8ff66";
      }
    } catch (e) {}
  }

  setInterval(pollPointCloud, 700);
  pollPointCloud();
})();
