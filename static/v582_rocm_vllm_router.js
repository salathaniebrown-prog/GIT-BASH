(function () {
  if (window.__V582_ROUTER__) return;
  window.__V582_ROUTER__ = true;

  const MODES = Array.of(
    { id: 'SPLIT_HBM3E_H100', label: 'SPLIT: MI350P(SGLang/AE) + H100(DIFF)', ctx: '128K KV', tps: '4,820 tok/s' },
    { id: 'VLLM_MAX_INFER', label: 'VLLM CONTINUOUS BATCH (MI350P HBM3e)', ctx: '256K KV', tps: '6,410 tok/s' },
    { id: 'SGLANG_RADIX_AE', label: 'SGLANG RADIX + 24PB AUTOENCODER', ctx: '512K KV', tps: '5,190 tok/s' }
  );
  let idx = 0;

  function addDataflowArcs() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v582_route_beams');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v582_route_beams';

    const amdCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-2.8, 2.2, 6.2),
      new THREE.Vector3(-1.4, 3.8, 2.5),
      new THREE.Vector3(0.0, 4.85, -1.0)
    );
    const amdTube = new THREE.Mesh(
      new THREE.TubeGeometry(amdCurve, 24, 0.045, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );

    const nvCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(2.8, 2.6, 1.9),
      new THREE.Vector3(1.4, 3.9, 0.2),
      new THREE.Vector3(0.0, 4.85, -1.0)
    );
    const nvTube = new THREE.Mesh(
      new THREE.TubeGeometry(nvCurve, 24, 0.045, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5 })
    );

    g.add(amdTube, nvTube);
    s.add(g);
  }

  function injectRouterRow() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v582-route-row')) return;

    const row = document.createElement('div');
    row.id = 'v582-route-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    const info = document.createElement('span');
    info.style.cssText = 'color:#7ef9ff;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'SWITCH ROCm7 / vLLM / SGLang';
    btn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const m = MODES[idx];
      info.textContent = 'ROCm 7 ROUTER: ' + m.label + ' | ' + m.ctx + ' | ' + m.tps;
    }

    btn.onclick = function () {
      idx = (idx + 1) % MODES.length;
      render();
      fetch('http://localhost:8330/api/v582/route_policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: MODES[idx].id })
      }).catch(() => {});
    };

    row.appendChild(info);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    addDataflowArcs();
    injectRouterRow();
  }, 1500);
})();
