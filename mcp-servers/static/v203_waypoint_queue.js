(function () {
  if (window.__ASTRA_V203_ACTIVE) return;
  window.__ASTRA_V203_ACTIVE = true;

  const queue = window.ASTRA_WP_QUEUE = window.ASTRA_WP_QUEUE || Array.of();
  let polyLine = null;
  let activeCam = null;

  function ensureLine(scene) {
    if (!window.THREE || polyLine) return;
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({ color: 0x00f0ff });
    polyLine = new THREE.Line(geo, mat);
    polyLine.name = "astra_v203_wp_chain";
    scene.add(polyLine);
  }

  function redrawChain() {
    if (!window.THREE || !polyLine) return;
    const pts = Array.of(new THREE.Vector3(0, 0.06, 0));
    queue.forEach(function (wp) {
      pts.push(new THREE.Vector3(wp.x, 0.06, wp.z));
    });
    polyLine.geometry.dispose();
    polyLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  }

  window.addEventListener("pointerdown", function (ev) {
    const wpBtn = document.getElementById("astra-v201-wp");
    const isOn = wpBtn && wpBtn.textContent === "WAYPOINT: ON";
    if (!isOn || !window.THREE || !activeCam || ev.target.tagName !== "CANVAS") return;

    const rect = document.body.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, activeCam);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) {
      queue.push({ x: Number(hit.x.toFixed(2)), z: Number(hit.z.toFixed(2)) });
      redrawChain();
      const clr = document.getElementById("astra-v203-clear");
      if (clr) clr.textContent = "CLEAR WP (" + queue.length + ")";
    }
  });

  function attachClearBtn() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v203-clear")) return;
    const btn = document.createElement("button");
    btn.id = "astra-v203-clear";
    btn.textContent = "CLEAR WP (0)";
    btn.style.cssText = "background:#102232;color:#00f0ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    btn.onclick = function () {
      queue.length = 0;
      redrawChain();
      btn.textContent = "CLEAR WP (0)";
    };
    bar.appendChild(btn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene, camera) {
      activeCam = camera;
      ensureLine(scene);
    });
  }

  setInterval(attachClearBtn, 800);
})();
