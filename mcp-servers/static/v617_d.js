(function () {
  var pts = Array.from({ length: 88 }, function (_, i) {
    return { l: i % 4, u: (i * 0.13) % 1, p: i % 2 === 0 };
  });
  var ph = 0, last = performance.now();
  function draw(now) {
    var d = window.DC617, dt = Math.min(0.05, (now - last) * 0.001);
    last = now; ph += dt * d.spd * 0.5;
    var c = document.getElementById('astra-canvas');
    if (c) {
      if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
      var g = c.getContext('2d'), w = c.width, h = c.height, vx = w * 0.5, vy = h * 0.52;
      g.fillStyle = '#02090d'; g.fillRect(0, 0, w, h);
      var im = d.imgs[d.view];
      if (im && im.complete && im.naturalWidth > 0) {
        var s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.02;
        g.drawImage(im, (w - im.naturalWidth * s) * 0.5, (h - im.naturalHeight * s) * 0.5, im.naturalWidth * s, im.naturalHeight * s);
      } else {
        for (var i = 1; i <= 8; i++) {
          var z = i / 8, sx = 50 + z * w * 0.35, ty = vy - 30 - z * 110, by = vy + 40 + z * 155, rw = 12 + z * 24;
          Array.of(-1, 1).forEach(function (sd) {
            var rx = sd < 0 ? vx - sx - rw : vx + sx, rds = sd > 0 && i > 3 && i < 7;
            g.fillStyle = rds ? 'rgba(65,48,8,0.9)' : 'rgba(8,22,34,0.92)';
            g.fillRect(rx, ty, rw, by - ty);
            g.strokeStyle = rds ? '#ffbe0b' : '#00f5d466'; g.strokeRect(rx, ty, rw, by - ty);
          });
        }
      }
      pts.forEach(function (pt) {
        pt.u = (pt.u + dt * d.spd * 0.6) % 1;
        var sx = pt.l < 2 ? w * 0.08 : w * 0.92, sy = pt.l % 2 ? h * 0.25 : h * 0.8;
        var px = sx + (vx - sx) * pt.u, py = sy + (vy - sy) * pt.u;
        g.fillStyle = pt.p ? '#ffbe0b' : '#00f5d4';
        g.beginPath(); g.arc(px, py, 2.6, 0, 6.28); g.fill();
      });
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
