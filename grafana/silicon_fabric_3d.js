(function(){
  if (window.__ASTRA_SILICON_3D_V495) return;
  window.__ASTRA_SILICON_3D_V495 = true;

  const chipMeshes = {}, chipLabels = {};
  const palette = { NPU: 0x00f0ff, TPU: 0x55efc4, LPU: 0xffeaa7, ASIC: 0xff7675, PHOTONIC: 0x74b9ff, FPGA: 0xfd79a8, QPU: 0xa29bfe, TSU: 0x00cec9 };

  function getChipTag(code){
    if (chipLabels[code]) return chipLabels[code];
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;z-index:9992;pointer-events:none;font-family:monospace;font-size:9px;padding:2px 5px;background:rgba(2,10,16,0.85);border:1px solid #00f0ff;color:#dff9ff;transform:translate(-50%,-135%);white-space:nowrap;';
    document.body.appendChild(el);
    chipLabels[code] = el;
    return el;
  }

  async function syncSilicon(){
    if (!window.scene || !window.THREE) return;
    const THREE = window.THREE;
    const host = window.location.hostname || 'localhost';
    try {
      const r = await fetch('http://' + host + ':8355/api/silicon/fabric');
      const d = await r.json();
      const units = d.units || Array.of();
      units.forEach((u, idx) => {
        const col = palette[u.code] || 0x00f0ff;
        if (!chipMeshes[u.code]) {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.35, 0.95),
            new THREE.MeshBasicMaterial({ color: col, wireframe: true })
          );
          window.scene.add(m);
          chipMeshes[u.code] = { mesh: m, data: u, colHex: '#' + col.toString(16).padStart(6, '0') };
        } else {
          chipMeshes[u.code].data = u;
        }
        const ang = (idx / units.length) * Math.PI * 2;
        chipMeshes[u.code].mesh.position.set(Math.cos(ang) * 4.8, 3.6, -48.0 + Math.sin(ang) * 4.8);
      });
    } catch(e) {}
  }

  function animSilicon(){
    const cam = window.camera || (window.scene && window.scene.children.find(c => c.isCamera));
    Object.keys(chipMeshes).forEach(code => {
      const item = chipMeshes[code];
      item.mesh.rotation.y += 0.018;
      if (cam && window.THREE) {
        const v = item.mesh.position.clone().project(cam);
        const el = getChipTag(code);
        if (v.z > 1) { el.style.display = 'none'; return; }
        el.style.display = 'block';
        el.style.borderColor = item.colHex;
        el.style.color = item.colHex;
        el.textContent = code + ' // ' + item.data.metric + ' ' + item.data.unit + ' (' + item.data.util_pct + '%)';
        el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      }
    });
    requestAnimationFrame(animSilicon);
  }

  syncSilicon();
  setInterval(syncSilicon, 3000);
  requestAnimationFrame(animSilicon);
})();
