(function () {
  if (window.__V623__) return;
  window.__V623__ = true;

  var st = {
    cam: 'HALL', mode: 'AE_ENC_DEC', pb: 22.8, cut: 0, gen: 0, bbu: 100.0,
    temp: 18.8, mpoe: 4, rds: 2400, spd: 1.8, mse: 0.0014, ratio: '256:1',
    z: '0.41,-0.28,0.77,-0.19', git: 'main@v623 | clean', imgs: {}
  };
  var files = { HALL: 'dc_hall.jpg', AERIAL: 'dc_aerial.jpg', RACK: 'rack_h100.jpg', FIBER: 'fiber_mpoe.jpg' };
  Object.keys(files).forEach(function (k) {
    var im = new Image();
    im.onload = function () { st.imgs[k] = im; };
    im.src = '/static/renders/' + files[k] + '?v=623';
  });

  function call8330(m) {
    st.mode = m; st.spd = 4.8;
    fetch('http://localhost:8330/api/v547/run', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: m })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.recon_mse !== undefined) {
        st.mse = d.recon_mse; st.ratio = d.compression_ratio || st.ratio;
        if (Array.isArray(d.latent_z16)) st.z = d.latent_z16.slice(0, 4).join(',');
      }
    }).catch(function () {});
    setTimeout(function () { st.spd = st.cut > 0 ? 4.2 : 1.8; }, 1200);
  }

  function pollGit() {
    fetch('http://localhost:8330/api/v563/git_workflow?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.branch) st.git = d.branch + '@' + d.tag + ' | ' + d.diff_stat; })
      .catch(function () {});
  }

  setInterval(function () {
    if (st.cut > 0) {
      st.cut--; st.bbu = Math.max(84, +(st.bbu - 0.16).toFixed(1));
      st.gen = Math.min(20, Math.ceil((90 - st.cut) / 4.5)); st.spd = 4.2;
    } else { st.bbu = Math.min(100, +(st.bbu + 0.2).toFixed(1)); st.gen = 0; }
  }, 1000);
  setInterval(pollGit, 5000);

  var ui = document.createElement('div');
  ui.style.cssText = 'position:fixed;inset:0;z-index:20;pointer-events:none;font-family:monospace;';
  var box = 'background:rgba(2,10,18,0.86);border:1px solid #00f5d477;border-radius:4px;padding:5px 7px;font-size:10px;line-height:1.32;color:#9efeff;';

  var topBar = document.createElement('div');
  topBar.style.cssText = 'position:fixed;top:6px;left:6px;right:6px;' + box;
  var c1 = document.createElement('div'); c1.style.cssText = 'position:fixed;top:38px;left:6px;width:47%;' + box;
  var c2 = document.createElement('div'); c2.style.cssText = 'position:fixed;top:38px;right:6px;width:47%;' + box;
  var c3 = document.createElement('div'); c3.style.cssText = 'position:fixed;top:114px;left:6px;width:47%;' + box;
  var c4 = document.createElement('div'); c4.style.cssText = 'position:fixed;top:114px;right:6px;width:47%;' + box;
  ui.appendChild(topBar); ui.appendChild(c1); ui.appendChild(c2); ui.appendChild(c3); ui.appendChild(c4);

  var dock = document.createElement('div');
  dock.style.cssText = 'position:fixed;bottom:6px;left:6px;right:6px;display:flex;flex-wrap:wrap;gap:4px;pointer-events:auto;' + box;

  var upInp = document.createElement('input');
  upInp.type = 'file'; upInp.accept = 'image/*'; upInp.style.display = 'none';
  document.body.appendChild(upInp);
  upInp.onchange = function () {
    var f = upInp.files && upInp.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      fetch('http://localhost:8330/api/v562/save_render', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: files[st.cam], data_url: rd.result })
      }).then(function () { location.reload(); });
    };
    rd.readAsDataURL(f);
  };

  var cams = Array.of('HALL', 'AERIAL', 'RACK', 'FIBER'); var ci = 0;
  var btns = Array.of(
    { t: 'CAM: HALL', f: function (b) { ci = (ci + 1) % 4; st.cam = cams[ci]; b.textContent = 'CAM: ' + st.cam; } },
    { t: 'LOAD RENDER', f: function () { upInp.click(); } },
    { t: 'AE: ENC->DEC', f: function () { call8330('AE_ENCODE'); } },
    { t: 'DIFFUSION', f: function () { call8330('DIFFUSION'); } },
    { t: 'TRANSFORMER', f: function () { call8330('TRANSFORMER'); } },
    { t: 'LLM INFER', f: function () { call8330('INFERENCE'); } },
    { t: 'GRID TEST (90s)', f: function () { st.cut = 90; st.gen = 0; call8330('GRID_90S'); } },
    { t: 'EXPORT .USDA', f: function () { window.open('/reports/astra_ue5_datacenter_twin.usda', '_blank'); } },
    { t: 'EXPORT .Z16', f: function () { window.open('http://localhost:8330/api/v556/latest_z16', '_blank'); } },
    { t: 'GIT COMMIT', f: function (b) {
      b.textContent = 'SEALING...';
      fetch('http://localhost:8330/api/v565/git_commit?t=' + Date.now()).then(function (r) { return r.json(); })
        .then(function (d) { b.textContent = 'SEALED ' + (d.hash || 'OK'); pollGit(); }).catch(function () { b.textContent = 'OK'; });
      setTimeout(function () { b.textContent = 'GIT COMMIT'; }, 1500);
    }}
  );
  btns.forEach(function (x) {
    var b = document.createElement('button'); b.textContent = x.t;
    b.style.cssText = 'background:#062230;color:#00f5d4;border:1px solid #00f5d488;border-radius:3px;padding:4px 6px;font-family:monospace;font-size:10px;';
    b.onclick = function () { x.f(b); }; dock.appendChild(b);
  });
  ui.appendChild(dock);
  document.body.appendChild(ui);

  setInterval(function () {
    topBar.innerHTML = '<b style="color:#00f5d4;">CHILDRESS SOLUTIONS // TIER-IV AI DATACENTER</b> | <span style="color:#ffbe0b;">GIT-BASH: ' + st.git + '</span> | UV FLOW: ' + st.spd.toFixed(1) + 'x';
    c1.innerHTML = '<b style="color:#00f5d4;">AUTOENCODER // ' + st.mode + '</b><br>ENC(24PB UNLABELED) &rarr; Z(' + st.ratio + ') &rarr; DEC<br>MSE: <b style="color:#ffbe0b;">' + st.mse + '</b> | Z: ' + st.z;
    c2.innerHTML = '<b style="color:#00f5d4;">16x H100 RACK + 1.6Tb/1TB SW</b><br>COMPUTE + I/O TRAYS | NVLINK FABRIC<br>STORAGE: <b style="color:#ffbe0b;">' + st.pb + ' / 24.0 PB</b> REDUNDANT';
    var p = st.cut > 0 ? '<b style="color:#ff70a6;">90s CUT (' + st.cut + 's) GEN ' + st.gen + '/20</b>' : 'SOLAR + GRID | 20x DIESEL (90s)';
    c3.innerHTML = '<b style="color:#ffbe0b;">POWER + HONEYCOMB COOLING</b><br>' + p + ' | BBU: ' + st.bbu + '%<br>LOUVERS &rarr; HONEYCOMB H2O (' + st.temp + '&deg;C)';
    c4.innerHTML = '<b style="color:#38bdf8;">3,000-STRAND FIBER + RDS POD</b><br>MPOE: <b>' + st.mpoe + '/4 REDUNDANT</b> | BDF TRUNK<br>RDS POD: <b>' + st.rds + ' NODES</b> (MAX kW/m&sup2;)';
  }, 300);

  var pts = Array.from({ length: 96 }, function (_, i) { return { l: i % 4, u: (i * 0.13) % 1, p: i % 3 === 0 }; });
  var ph = 0, last = performance.now();
  function draw(now) {
    var dt = Math.min(0.05, (now - last) * 0.001); last = now; ph += dt * st.spd * 0.5;
    var c = document.getElementById('astra-canvas');
    if (c) {
      if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
      var g = c.getContext('2d'), w = c.width, h = c.height, vx = w * 0.5, vy = h * 0.54;
      g.fillStyle = '#02090d'; g.fillRect(0, 0, w, h);
      var im = st.imgs[st.cam];
      if (im && im.complete && im.naturalWidth > 0) {
        var s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.02;
        g.drawImage(im, (w - im.naturalWidth * s) * 0.5, (h - im.naturalHeight * s) * 0.5, im.naturalWidth * s, im.naturalHeight * s);
      } else {
        for (var i = 1; i <= 8; i++) {
          var z = i / 8, sx = 48 + z * w * 0.35, ty = vy - 25 - z * 105, by = vy + 45 + z * 150, rw = 12 + z * 24;
          Array.of(-1, 1).forEach(function (sd) {
            var rx = sd < 0 ? vx - sx - rw : vx + sx, rds = sd > 0 && i > 3 && i < 7;
            g.fillStyle = rds ? 'rgba(65,48,8,0.9)' : 'rgba(8,22,34,0.92)';
            g.fillRect(rx, ty, rw, by - ty);
            g.strokeStyle = rds ? '#ffbe0b' : '#00f5d466'; g.strokeRect(rx, ty, rw, by - ty);
            for (var b = 0; b < 7; b++) {
              g.fillStyle = b === 6 ? '#ffbe0b' : (Math.sin(ph * 3 + i + b) > 0 ? '#00f5d4' : '#093844');
              g.fillRect(rx + 2, ty + 4 + (b / 7) * (by - ty - 8), Math.max(3, rw - 4), 2);
            }
          });
        }
      }
      pts.forEach(function (pt) {
        pt.u = (pt.u + dt * st.spd * 0.65) % 1;
        var sx = pt.l < 2 ? w * 0.08 : w * 0.92, sy = pt.l % 2 ? h * 0.28 : h * 0.82;
        var px = sx + (vx - sx) * pt.u, py = sy + (vy - sy) * pt.u;
        g.fillStyle = pt.p ? '#ffbe0b' : '#00f5d4';
        g.beginPath(); g.arc(px, py, 2.7, 0, 6.28); g.fill();
      });
    }
    requestAnimationFrame(draw);
  }
  call8330('AE_ENCODE'); pollGit(); requestAnimationFrame(draw);
})();
