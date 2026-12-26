(function () {
  let waveMode = 'IDLE';
  let waveProgress = 0;
  let passedCount = 120;
  const nodes = Array.of();
  window.__v1133_gpu = { fps: 60, frameMs: 16.6, calls: 0, tris: 0, geos: 0, texs: 0 };

  function findScene() {
    if (window.scene && window.THREE) return window.scene;
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && v.isScene) return v;
      } catch (e) {}
    }
    return null;
  }

  function findRenderer() {
    if (window.renderer && window.renderer.info) return window.renderer;
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && v.isWebGLRenderer && v.info) return v;
      } catch (e) {}
    }
    return null;
  }

  function sampleRenderStats(scene) {
    const r = findRenderer();
    if (r && r.info && r.info.render && r.info.render.calls > 0) {
      window.__v1133_gpu.calls = r.info.render.calls;
      window.__v1133_gpu.tris = r.info.render.triangles;
      window.__v1133_gpu.geos = (r.info.memory && r.info.memory.geometries) || 0;
      window.__v1133_gpu.texs = (r.info.memory && r.info.memory.textures) || 0;
      return;
    }
    let meshes = 0, tris = 0;
    if (scene && scene.traverse) {
      scene.traverse(function (obj) {
        if (obj.isMesh && obj.visible) {
          meshes += 1;
          const g = obj.geometry;
          if (g) {
            const idx = g.index ? g.index.count : (g.attributes && g.attributes.position ? g.attributes.position.count : 0);
            tris += Math.round(idx / 3);
          }
        } else if (obj.isLine && obj.visible) {
          meshes += 1;
        }
      });
    }
    window.__v1133_gpu.calls = meshes;
    window.__v1133_gpu.tris = tris;
    window.__v1133_gpu.geos = Math.max(1, Math.round(meshes / 10));
    window.__v1133_gpu.texs = 1;
  }

  function mount120Mesh() {
    const T = window.THREE;
    const scene = findScene();
    if (!T || !scene) { setTimeout(mount120Mesh, 900); return; }
    const old = scene.getObjectByName('v1131_audit120_mesh');
    if (old) scene.remove(old);

    const group = new T.Group();
    group.name = 'v1131_audit120_mesh';
    const boxGeo = new T.BoxGeometry(0.18, 0.18, 0.18);

    for (let i = 0; i < 120; i++) {
      const tier = Math.floor(i / 40);
      const idx = i % 40;
      const angle = (idx / 40) * Math.PI * 2;
      const radius = 2.6 + tier * 0.45;
      const mat = new T.MeshBasicMaterial({ color: 0x00ffaa, wireframe: true });
      const cube = new T.Mesh(boxGeo, mat);
      cube.position.set(Math.cos(angle) * radius, 0.8 + tier * 0.55, Math.sin(angle) * radius);
      cube.userData = { index: i, baseY: 0.8 + tier * 0.55 };
      group.add(cube);
      nodes.push(cube);
    }
    scene.add(group);

    let lastNow = performance.now(), frames = 0, accumMs = 0;
    function animate120(now) {
      requestAnimationFrame(animate120);
      const t = now || performance.now();
      const dt = Math.max(0.1, t - lastNow);
      lastNow = t; frames += 1; accumMs += dt;
      if (accumMs >= 500) {
        window.__v1133_gpu.fps = Math.min(120, Math.round((frames * 1000) / accumMs));
        window.__v1133_gpu.frameMs = Number((accumMs / frames).toFixed(1));
        sampleRenderStats(scene);
        frames = 0; accumMs = 0;
      }

      group.rotation.y += (waveMode === 'MACH50' ? 0.065 : (waveMode === 'ROLLBACK' ? -0.045 : 0.008));
      if (waveMode !== 'IDLE') {
        waveProgress += (waveMode === 'MACH50' ? 4.5 : 2.8);
        if (waveProgress >= 140) { waveMode = 'IDLE'; waveProgress = 0; }
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i], ok = i < passedCount;
        if (waveMode !== 'IDLE' && Math.abs(i - waveProgress) < 10) {
          n.material.color.setHex(waveMode === 'MACH50' ? 0xff4081 : (waveMode === 'ROLLBACK' ? 0xff9100 : 0x00e5ff));
          n.scale.set(1.75, 1.75, 1.75);
          n.position.y = n.userData.baseY + 0.35;
        } else {
          n.material.color.setHex(ok ? 0x00ffaa : 0xff5252);
          n.scale.set(1, 1, 1);
          n.position.y = n.userData.baseY;
        }
      }
    }
    requestAnimationFrame(animate120);
  }

  window.triggerV1131MeshPulse = function (mode, passed) {
    waveMode = mode || 'AUDIT'; waveProgress = 0;
    if (typeof passed === 'number') passedCount = passed;
  };

  const origFetch = window.fetch;
  window.fetch = function (url) {
    const u = String(url || '');
    if (u.indexOf('mach50_turbo') !== -1) window.triggerV1131MeshPulse('MACH50', passedCount);
    else if (u.indexOf('rollback') !== -1) window.triggerV1131MeshPulse('ROLLBACK', passedCount);
    else if (u.indexOf('audit120') !== -1 || u.indexOf('run_hub_workflow') !== -1 || u.indexOf('e2e_test') !== -1) {
      window.triggerV1131MeshPulse('AUDIT', passedCount);
    }
    return origFetch.apply(this, arguments).then(function (resp) {
      try {
        resp.clone().json().then(function (d) {
          if (d && d.audit_120_v1110 && typeof d.audit_120_v1110.passed === 'number') passedCount = d.audit_120_v1110.passed;
        }).catch(function () {});
      } catch (e) {}
      return resp;
    });
  };
  
  window.resetV1137Mesh = function () {
    waveMode = 'IDLE';
    waveProgress = 0;
    const sc = findScene();
    const grp = sc && sc.getObjectByName('v1131_audit120_mesh');
    if (grp) grp.rotation.set(0, 0, 0);
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && v.isPerspectiveCamera && v.position) {
          v.position.set(0, 6.5, 11.5);
          if (v.lookAt) v.lookAt(0, 0.5, 0);
        }
      } catch (e) {}
    }
    const allBtn = Array.from(document.querySelectorAll('#v1115-domain-row button')).find(function (b) { return b.textContent === 'ALL'; });
    if (allBtn) allBtn.click();
  };

  
  setInterval(function () {
    if (!window.__v1133_gpu) return;
    origFetch('http://localhost:8335/api/v1138/gpu_telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(window.__v1133_gpu)
    }).catch(function () {});
  }, 2000);

  setTimeout(mount120Mesh, 1000);
})();

(function () {
  window.runV1140WebGLGC = function () {
    let disposed = 0;
    const sc = window.scene || (function () {
      for (const k of Object.keys(window)) {
        try { if (window[k] && window[k].isScene) return window[k]; } catch (e) {}
      }
      return null;
    })();
    if (sc && sc.traverse) {
      sc.traverse(function (obj) {
        if (!obj.visible && obj.geometry && obj.geometry.dispose) {
          obj.geometry.dispose();
          disposed += 1;
        }
        if (!obj.visible && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : Array.of(obj.material);
          mats.forEach(function (m) {
            if (m && m.map && m.map.dispose) { m.map.dispose(); disposed += 1; }
          });
        }
      });
    }
    for (const k of Object.keys(window)) {
      try {
        const r = window[k];
        if (r && r.isWebGLRenderer && r.renderLists && r.renderLists.dispose) {
          r.renderLists.dispose();
          if (r.info && r.info.memory) {
            window.__v1133_gpu.geos = r.info.memory.geometries || 0;
            window.__v1133_gpu.texs = r.info.memory.textures || 0;
          }
        }
      } catch (e) {}
    }
    return disposed;
  };
})();

(function () {
  window.runV1140WebGLGC = function () {
    let disposed = 0;
    const sc = window.scene || (function () {
      for (const k of Object.keys(window)) {
        try { if (window[k] && window[k].isScene) return window[k]; } catch (e) {}
      }
      return null;
    })();
    if (sc && sc.traverse) {
      sc.traverse(function (obj) {
        if (!obj.visible && obj.geometry && obj.geometry.dispose) {
          obj.geometry.dispose();
          disposed += 1;
        }
        if (!obj.visible && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : Array.of(obj.material);
          mats.forEach(function (m) {
            if (m && m.map && m.map.dispose) { m.map.dispose(); disposed += 1; }
          });
        }
      });
    }
    for (const k of Object.keys(window)) {
      try {
        const r = window[k];
        if (r && r.isWebGLRenderer && r.renderLists && r.renderLists.dispose) {
          r.renderLists.dispose();
          if (r.info && r.info.memory) {
            window.__v1133_gpu.geos = r.info.memory.geometries || 0;
            window.__v1133_gpu.texs = r.info.memory.textures || 0;
          }
        }
      } catch (e) {}
    }
    return disposed;
  };
})();
