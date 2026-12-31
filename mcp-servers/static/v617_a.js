window.DC617 = {
  view: 'HALL', pipe: 'AE_ENC_DEC', pb: 22.8, cutSec: 0, gen: 0,
  bbu: 100.0, temp: 18.8, mpoe: 4, rds: 2400, spd: 1.8,
  mse: 0.0014, ratio: '256:1', imgs: {}
};
(function () {
  var m = { HALL: 'dc_hall.jpg', AERIAL: 'dc_aerial.jpg', RACK: 'rack_h100.jpg', FIBER: 'fiber_mpoe.jpg' };
  Object.keys(m).forEach(function (k) {
    var im = new Image();
    im.onload = function () { window.DC617.imgs[k] = im; };
    im.src = '/static/renders/' + m[k] + '?v=617';
  });
  window.run8330 = function (mode) {
    var d = window.DC617; d.spd = 4.8;
    fetch('http://localhost:8330/api/v547/run', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: mode || d.pipe })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.recon_mse !== undefined) { d.mse = j.recon_mse; d.ratio = j.compression_ratio || d.ratio; }
    }).catch(function () {});
    setTimeout(function () { d.spd = d.cutSec > 0 ? 4.2 : 1.8; }, 1200);
  };
  setInterval(function () {
    var d = window.DC617;
    if (d.cutSec > 0) {
      d.cutSec--; d.bbu = Math.max(84, +(d.bbu - 0.16).toFixed(1));
      d.gen = Math.min(20, Math.ceil((90 - d.cutSec) / 4.5)); d.spd = 4.2;
    } else { d.bbu = Math.min(100, +(d.bbu + 0.2).toFixed(1)); d.gen = 0; }
  }, 1000);
})();
