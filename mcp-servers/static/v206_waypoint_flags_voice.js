(function () {
  if (window.__ASTRA_V206_ACTIVE) return;
  window.__ASTRA_V206_ACTIVE = true;

  let flagGroup = null;
  let lastSig = "";

  function syncFlags(scene) {
    if (!window.THREE) return;
    if (!flagGroup) {
      flagGroup = new THREE.Group();
      flagGroup.name = "astra_v206_wp_flags";
      scene.add(flagGroup);
    }
    const q = window.ASTRA_WP_QUEUE || Array.of();
    const sig = JSON.stringify(q);
    if (sig === lastSig) return;
    lastSig = sig;

    while (flagGroup.children.length > 0) {
      const child = flagGroup.children.at(0);
      flagGroup.remove(child);
    }

    q.forEach(function (wp, idx) {
      const h = 0.35 + idx * 0.12;
      const geo = new THREE.CylinderGeometry(0.03, 0.03, h, 8);
      const mat = new THREE.MeshBasicMaterial({ color: idx === q.length - 1 ? 0xffd166 : 0x00f0ff });
      const post = new THREE.Mesh(geo, mat);
      post.position.set(wp.x, h * 0.5, wp.z);
      flagGroup.add(post);
    });
  }

  function routeMissionVoice(raw) {
    const cmd = String(raw || "").toLowerCase();
    const map = Array.of(
      { key: "run", id: "astra-v204-run" },
      { key: "stop", id: "astra-v204-run" },
      { key: "save", id: "astra-v205-save" },
      { key: "load", id: "astra-v205-load" },
      { key: "clear", id: "astra-v203-clear" }
    );
    map.forEach(function (item) {
      if (cmd.indexOf(item.key) !== -1) {
        const el = document.getElementById(item.id);
        if (el) el.click();
      }
    });
  }

  window.ASTRA_VOICE_HOOKS = window.ASTRA_VOICE_HOOKS || Array.of();
  window.ASTRA_VOICE_HOOKS.push(routeMissionVoice);

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      syncFlags(scene);
    });
  }
})();
