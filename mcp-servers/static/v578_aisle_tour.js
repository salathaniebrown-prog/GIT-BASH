(function () {
  if (window.__V578_TOUR__) return;
  window.__V578_TOUR__ = true;

  let touring = false;
  let phase = 0;

  function setCam(px, py, pz, tx, ty, tz) {
    if (!window.ASTRA_CAMERA) return;
    window.ASTRA_CAMERA.position.set(px, py, pz);
    window.ASTRA_CAMERA.lookAt(tx, ty, tz);
    if (window.ASTRA_CONTROLS && window.ASTRA_CONTROLS.target) {
      window.ASTRA_CONTROLS.target.set(tx, ty, tz);
      window.ASTRA_CONTROLS.update();
    }
  }

  function addTourControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v578-tour-row')) return;

    const row = document.createElement('div');
    row.id = 'v578-tour-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    function mkBtn(lbl, fn) {
      const b = document.createElement('button');
      b.textContent = lbl;
      b.style.cssText = 'background:#002633;color:#7ef9ff;border:1px solid #00bfa5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
      b.onclick = fn;
      return b;
    }

    const tourBtn = mkBtn('AUTO-TOUR: OFF', () => {
      touring = !touring;
      tourBtn.textContent = touring ? 'AUTO-TOUR: ON' : 'AUTO-TOUR: OFF';
      tourBtn.style.background = touring ? '#00ffd5' : '#002633';
      tourBtn.style.color = touring ? '#03131a' : '#7ef9ff';
    });

    row.appendChild(tourBtn);
    row.appendChild(mkBtn('CAM: AISLE', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 1.85, 8.5, 0, 1.7, -8); }));
    row.appendChild(mkBtn('CAM: RDS POD', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0.4, 1.9, 3.2, 3.2, 1.5, -1.2); }));
    row.appendChild(mkBtn('CAM: DLC PIPES', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 3.8, 7.0, 0, 4.4, -6.0); }));
    row.appendChild(mkBtn('CAM: NOC MEZZ', () => { touring = false; tourBtn.textContent = 'AUTO-TOUR: OFF'; setCam(0, 4.6, -12.0, 0, 1.6, 4.0); }));

    const body = drawer.children[1];
    if (body) body.appendChild(row);
  }

  function stepTour() {
    if (touring && window.ASTRA_CAMERA) {
      phase += 0.008;
      const z = 8.5 - ((phase * 4.5) % 23);
      const x = Math.sin(phase * 1.4) * 0.45;
      const y = 1.85 + Math.sin(phase * 0.9) * 0.15;
      setCam(x, y, z, x * 0.5, 1.8, z - 6.0);
    }
    requestAnimationFrame(stepTour);
  }

  setTimeout(() => {
    addTourControls();
    stepTour();
  }, 1100);
})();
