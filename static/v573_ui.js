(function () {
  if (window.__V573_UI__) return;
  window.__V573_UI__ = true;

  const box = document.createElement('div');
  box.id = 'v573-ins';
  box.style.cssText = 'display:none;position:fixed;bottom:135px;left:50%;transform:translateX(-50%);width:min(92vw,520px);background:rgba(5,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:9px 12px;font-family:monospace;font-size:11px;color:#e0fff9;z-index:99999;';

  const top = document.createElement('div');
  top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';

  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'SUBSYSTEM INSPECTOR';

  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'X';
  closeBtn.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;padding:1px 6px;cursor:pointer;';
  closeBtn.onclick = function () { box.style.display = 'none'; };

  const body = document.createElement('div');
  body.textContent = 'Tap any 3D rack, RDS pod, or coolant pipe.';

  top.appendChild(title);
  top.appendChild(closeBtn);
  box.appendChild(top);
  box.appendChild(body);
  document.body.appendChild(box);

  const ray = new THREE.Raycaster();
  const pt = new THREE.Vector2();
  window.addEventListener('pointerdown', function (e) {
    if (!window.ASTRA_CAMERA || !window.__V573_TARGETS__) return;
    if (e.target.tagName !== 'CANVAS') return;
    pt.x = (e.clientX / window.innerWidth) * 2 - 1;
    pt.y = -(e.clientY / window.innerHeight) * 2 + 1;
    ray.setFromCamera(pt, window.ASTRA_CAMERA);
    const hits = ray.intersectObjects(window.__V573_TARGETS__, false);
    if (hits.length > 0 && hits[0].object.userData.title) {
      title.textContent = hits[0].object.userData.title;
      body.textContent = hits[0].object.userData.info;
      box.style.display = 'block';
    }
  });

  function sync8330() {
    fetch('http://localhost:8330/')
      .then(r => r.json())
      .then(() => {
        document.querySelectorAll('*').forEach(el => {
          if (el.childNodes.length === 1 && el.textContent.includes('8330 OFFLINE')) {
            el.textContent = el.textContent.replace('8330 OFFLINE', '8330 ONLINE // SEALED');
            el.style.color = '#00ffd5';
          }
        });
      })
      .catch(() => {});
  }

  sync8330();
  setInterval(sync8330, 4000);
})();
