(function(){
  if (window.__ASTRA_CLUSTER_PODS_V493) return;
  window.__ASTRA_CLUSTER_PODS_V493 = true;

  const podMeshes = {}, podLabels = {};

  function getPodLabel(id){
    if (podLabels[id]) return podLabels[id];
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;z-index:9991;pointer-events:none;font-family:monospace;font-size:9px;padding:2px 5px;background:rgba(2,12,18,0.82);border:1px solid #55efc4;color:#55efc4;transform:translate(-50%,-140%);white-space:nowrap;';
    document.body.appendChild(el);
    podLabels[id] = el;
    return el;
  }

  async function syncClusterPods(){
    if (!window.scene || !window.THREE) return;
    const THREE = window.THREE;
    const host = window.location.hostname || 'localhost';
    try {
      const r = await fetch('http://' + host + ':8355/api/cluster/nodes');
      const d = await r.json();
      const nodes = d.nodes || {};
      const keys = Object.keys(nodes);
      const nowSec = Date.now() / 1000;

      keys.forEach((nid, idx) => {
        const info = nodes[nid];
        const fresh = (nowSec - (info.ts || 0)) < 20;
        const col = fresh ? 0x55efc4 : 0xffeaa7;
        if (!podMeshes[nid]) {
          const grp = new THREE.Group();
          const core = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.65, 1),
            new THREE.MeshBasicMaterial({ color: col, wireframe: true })
          );
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.85, 1.05, 24),
            new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
          );
          halo.rotation.x = Math.PI / 2;
          grp.add(core);
          grp.add(halo);
          window.scene.add(grp);
          podMeshes[nid] = { grp: grp, core: core, halo: halo, info: info, fresh: fresh };
        } else {
          podMeshes[nid].info = info;
          podMeshes[nid].fresh = fresh;
          podMeshes[nid].core.material.color.setHex(col);
          podMeshes[nid].halo.material.color.setHex(col);
        }
        const total = Math.max(keys.length, 1);
        const angle = (idx / total) * Math.PI * 2;
        const radius = 6.8 + (idx % 3) * 1.1;
        podMeshes[nid].grp.position.set(
          Math.cos(angle) * radius,
          1.4 + Math.sin(idx * 1.3) * 1.1,
          -48.0 + Math.sin(angle) * radius
        );
      });
    } catch(e) {}
  }

  function animatePods(){
    const cam = window.camera || (window.scene && window.scene.children.find(c => c.isCamera));
    const t = performance.now() * 0.001;
    Object.keys(podMeshes).forEach((nid, idx) => {
      const p = podMeshes[nid];
      p.core.rotation.y += 0.025;
      p.grp.position.y = 1.4 + Math.sin(t * 1.8 + idx) * 0.45;
      if (cam && window.THREE) {
        const v = p.grp.position.clone().project(cam);
        const el = getPodLabel(nid);
        if (v.z > 1) { el.style.display = 'none'; return; }
        el.style.display = 'block';
        el.style.borderColor = p.fresh ? '#55efc4' : '#ffeaa7';
        el.style.color = p.fresh ? '#55efc4' : '#ffeaa7';
        el.textContent = nid + ' | ' + p.info.ip + ' | ' + p.info.free_mb + 'MB | L:' + p.info.load1;
        el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      }
    });
    requestAnimationFrame(animatePods);
  }

  syncClusterPods();
  setInterval(syncClusterPods, 3500);
  requestAnimationFrame(animatePods);
})();
