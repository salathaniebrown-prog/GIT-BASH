(function(){
  if (window.__ASTRA_FLEET_PODS_V494) return;
  window.__ASTRA_FLEET_PODS_V494 = true;

  const podMeshes = {}, podLabels = {};

  function getPodLabel(id){
    if (podLabels[id]) return podLabels[id];
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;z-index:9991;pointer-events:none;font-family:monospace;font-size:9px;padding:1px 5px;background:rgba(2,12,18,0.82);border:1px solid #55efc4;color:#55efc4;transform:translate(-50%,-140%);white-space:nowrap;';
    document.body.appendChild(el);
    podLabels[id] = el;
    return el;
  }

  async function syncFleetPods(){
    try {
      const host = window.location.hostname || 'localhost';
      const r = await fetch('http://' + host + ':8355/api/cluster/nodes');
      const d = await r.json();
      const nodes = d.nodes || {};
      const keys = Object.keys(nodes);
      window.__ASTRA_FLEET_COUNT = keys.length;

      const strip = document.getElementById('astra-sovereign-strip');
      if (strip && !document.getElementById('astra-fleet-badge')) {
        const badge = document.createElement('span');
        badge.id = 'astra-fleet-badge';
        badge.style.cssText = 'color:#ffeaa7;font-weight:bold;margin-left:6px;';
        strip.appendChild(badge);
      }
      const badge = document.getElementById('astra-fleet-badge');
      if (badge) badge.textContent = '| FLEET: ' + keys.length + '/30';

      if (!window.scene || !window.THREE) return;
      const THREE = window.THREE;
      const now = Date.now() / 1000;

      keys.forEach((nid, idx) => {
        const info = nodes[nid];
        const fresh = (now - (info.ts || 0)) < 25;
        if (!podMeshes[nid]) {
          const m = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.55, 1),
            new THREE.MeshBasicMaterial({ color: fresh ? 0x55efc4 : 0xff7675, wireframe: true })
          );
          window.scene.add(m);
          podMeshes[nid] = m;
        }
        const angle = (idx / Math.max(1, keys.length)) * Math.PI * 2;
        const radius = 6.8 + (idx % 3) * 1.1;
        podMeshes[nid].position.set(
          Math.cos(angle) * radius,
          1.6 + Math.sin(idx * 1.3) * 0.9,
          -48.0 + Math.sin(angle) * radius
        );
        podMeshes[nid].material.color.setHex(fresh ? 0x55efc4 : 0xff7675);
        const lbl = getPodLabel(nid);
        lbl.textContent = nid + ' (' + (info.free_mb || 0) + 'MB)';
        lbl.style.borderColor = fresh ? '#55efc4' : '#ff7675';
        lbl.style.color = fresh ? '#55efc4' : '#ff7675';
      });
    } catch(e) {}
  }

  function animPods(){
    const cam = window.camera || (window.scene && window.scene.children.find(c => c.isCamera));
    Object.keys(podMeshes).forEach(nid => {
      const m = podMeshes[nid];
      m.rotation.y += 0.025;
      m.rotation.x += 0.012;
      const lbl = podLabels[nid];
      if (lbl && cam && window.THREE) {
        const v = m.position.clone().project(cam);
        if (v.z > 1) {
          lbl.style.display = 'none';
        } else {
          lbl.style.display = 'block';
          lbl.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
          lbl.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        }
      }
    });
    requestAnimationFrame(animPods);
  }

  syncFleetPods();
  setInterval(syncFleetPods, 4000);
  requestAnimationFrame(animPods);
})();
