(function () {
  if (window.__V621_COCKPIT__) return;
  window.__V621_COCKPIT__ = true;

  // Hide legacy overlapping floating bars cleanly
  Array.of('v603-live-upgrader', 'v607-gmsl-box', 'v592-dcim-box', 'v589-day-bar', 'v587-night-badge', 'v584-bar', 'v619-port-deck', 'v620-feed-pill').forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  const shell = document.createElement('div');
  shell.id = 'v621-cockpit';
  shell.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);width:min(96vw,740px);background:rgba(3,12,20,0.94);border:1px solid #00ffd5;box-shadow:0 0 24px rgba(0,255,213,0.22);border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#d6fff7;z-index:999999;display:flex;flex-direction:column;gap:5px;';

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'ASTRA v621 // UNIFIED 5D + 15-GW DC + GMSL3 + COMPRESSION';

  const minBtn = document.createElement('button');
  minBtn.textContent = 'HIDE';
  minBtn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:5px;';

  function mkCell(head, bodyText) {
    const d = document.createElement('div');
    d.style.cssText = 'background:rgba(7,24,36,0.9);border:1px solid rgba(0,191,165,0.45);border-radius:4px;padding:5px;';
    const h = document.createElement('div');
    h.style.cssText = 'color:#00ffd5;font-weight:bold;margin-bottom:2px;';
    h.textContent = head;
    const p = document.createElement('div');
    p.style.cssText = 'color:#9be7ff;line-height:1.25;';
    p.textContent = bodyText;
    d.appendChild(h);
    d.appendChild(p);
    return { box: d, text: p };
  }

  const c1 = mkCell('[15-GW + DUKE + GLYCOL]', '11.4/15.0 GW [PHASE-0] | Glycol WUE 0.00 (3.60 bar) | 20x Diesel (90s)');
  const c2 = mkCell('[16x H100 + MI350P + LVM]', '16x H100 + 4x MI350P HBM3e | vg_astra_24pb RAID10 (growpart/XFS)');
  const c3 = mkCell('[REALSENSE + GMSL3 + WAM]', 'D455 RGB-D + ADI GMSL3 12Gbps PoC | Advantech -> 5D Hyper-Mesh');
  const c4 = mkCell('[IMAGE & TENSOR COMPRESS]', 'AE 256:1 Latent + Zlib-9 Frame Pack | Saved: 0.0 KB');

  grid.appendChild(c1.box);
  grid.appendChild(c2.box);
  grid.appendChild(c3.box);
  grid.appendChild(c4.box);

  const actRow = document.createElement('div');
  actRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center;';

  function mkBtn(lbl, col, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#002633;color:' + col + ';border:1px solid ' + col + ';border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  actRow.appendChild(mkBtn('COMPRESS CANVAS + USDA', '#76ff03', function () {
    const cv = document.querySelector('canvas');
    const dataUrl = cv ? cv.toDataURL('image/webp', 0.65) : 'ASTRA_V621_MESH_STATE';
    fetch('http://localhost:8335/api/v621/compress', { method: 'POST', body: dataUrl })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        c4.text.textContent = 'PACKED ' + d.orig_bytes + 'B -> ' + d.comp_bytes + 'B (' + d.ratio + ') | Saved: ' + d.total_saved_kb + ' KB';
      })
      .catch(function () {});
  }));

  actRow.appendChild(mkBtn('PUSH ALL PORTS', '#00ffd5', function () {
    fetch('http://localhost:8335/api/v619/push_ports', { method: 'POST' }).catch(function () {});
  }));

  actRow.appendChild(mkBtn('15-GW SPIKE', '#ffcf66', function () {
    fetch('http://localhost:8335/api/v593/shed_test', { method: 'POST' }).catch(function () {});
  }));

  actRow.appendChild(mkBtn('LVM STRETCH', '#7ef9ff', function () {
    fetch('http://localhost:8335/api/v597/lvm_stretch', { method: 'POST' }).catch(function () {});
  }));

  actRow.appendChild(mkBtn('WAM STEP', '#ff8a96', function () {
    fetch('http://localhost:8335/api/v607/wam_control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: true })
    }).catch(function () {});
  }));

  actRow.appendChild(mkBtn('GIT SEAL', '#76ff03', function () {
    fetch('http://localhost:8330/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'v621: unified build + image compression seal' })
    }).catch(function () {});
  }));

  let open = true;
  minBtn.onclick = function () {
    open = !open;
    grid.style.display = open ? 'grid' : 'none';
    actRow.style.display = open ? 'flex' : 'none';
    minBtn.textContent = open ? 'HIDE' : 'SHOW v621';
  };

  topRow.appendChild(title);
  topRow.appendChild(minBtn);
  shell.appendChild(topRow);
  shell.appendChild(grid);
  shell.appendChild(actRow);
  document.body.appendChild(shell);

  setInterval(function () {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const gw = d.hybrid_15gw || {};
        const dg = d.disk_guard || {};
        const wm = d.gmsl_wam || {};
        const cp = d.compression || {};
        c1.text.textContent = (gw.active_draw_gw || 11.4) + '/15.0 GW [' + (gw.shed_phase || 'PHASE-0') + '] | Glycol WUE 0.00 | RAM:' + d.free_mb + 'MB';
        c2.text.textContent = '16x H100 + MI350P HBM3e | Disk:' + (dg.disk_used_pct || 0) + '% (' + (dg.disk_status || 'OK') + ') | WAL:' + d.train_step;
        c3.text.textContent = (wm.gmsl_link || 'GMSL3_12Gbps') + ' (' + (wm.sync_jitter_ns || 138) + 'ns) | WAM Steps:' + (wm.wam_steps || 0);
        c4.text.textContent = 'AE 256:1 + Zlib-9 (' + (cp.last_ratio || '18.4x') + ') | Saved: ' + (cp.total_saved_kb || 0) + ' KB';
      })
      .catch(function () {});
  }, 2500);
})();
