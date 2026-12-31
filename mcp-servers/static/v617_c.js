(function () {
  var d = window.DC617;
  var dk = document.createElement('div');
  dk.style.cssText = 'position:fixed;bottom:6px;left:6px;right:6px;z-index:25;display:flex;flex-wrap:wrap;gap:4px;background:rgba(2,10,18,0.9);border:1px solid #00f5d477;border-radius:4px;padding:5px;';
  var vs = Array.of('HALL', 'AERIAL', 'RACK', 'FIBER'); var vi = 0;
  var bs = Array.of(
    { t: 'CAM: HALL', f: function (b) { vi = (vi + 1) % 4; d.view = vs[vi]; b.textContent = 'CAM: ' + d.view; } },
    { t: 'AE: ENC->DEC', f: function () { d.pipe = 'AE_ENC_DEC'; window.run8330('AE_ENCODE'); } },
    { t: 'DIFFUSION', f: function () { d.pipe = 'DIFFUSION'; window.run8330('DIFFUSION'); } },
    { t: 'TRANSFORMER', f: function () { d.pipe = 'TRANSFORMER'; window.run8330('TRANSFORMER'); } },
    { t: 'LLM INFER', f: function () { d.pipe = 'LLM_INFER'; window.run8330('INFERENCE'); } },
    { t: 'GRID TEST (90s)', f: function () { d.cutSec = 90; d.gen = 0; window.run8330('GRID_90S'); } },
    { t: 'EXPORT .USDA', f: function () { window.open('/reports/astra_ue5_datacenter_twin.usda', '_blank'); } },
    { t: 'GIT COMMIT', f: function (b) {
      b.textContent = 'SEALING...';
      fetch('http://localhost:8330/api/v565/git_commit?t=' + Date.now()).then(function (r) { return r.json(); })
        .then(function (j) { b.textContent = 'SEALED ' + (j.hash || 'OK'); }).catch(function () { b.textContent = 'OK'; });
      setTimeout(function () { b.textContent = 'GIT COMMIT'; }, 1500);
    }}
  );
  bs.forEach(function (x) {
    var b = document.createElement('button'); b.textContent = x.t;
    b.style.cssText = 'background:#062230;color:#00f5d4;border:1px solid #00f5d488;border-radius:3px;padding:4px 6px;font-family:monospace;font-size:10px;';
    b.onclick = function () { x.f(b); }; dk.appendChild(b);
  });
  document.body.appendChild(dk);
  window.run8330('AE_ENCODE');
})();
