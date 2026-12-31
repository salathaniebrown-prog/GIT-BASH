(function () {
  var w = document.createElement('div');
  w.id = 'v617-hud';
  w.style.cssText = 'position:fixed;inset:0;z-index:20;pointer-events:none;font-family:monospace;';
  var c = 'background:rgba(2,10,18,0.85);border:1px solid #00f5d477;border-radius:4px;padding:5px 7px;font-size:10px;line-height:1.3;color:#9efeff;';
  var tl = document.createElement('div'); tl.style.cssText = 'position:fixed;top:6px;left:6px;width:46%;' + c;
  var tr = document.createElement('div'); tr.style.cssText = 'position:fixed;top:6px;right:6px;width:46%;' + c;
  var ml = document.createElement('div'); ml.style.cssText = 'position:fixed;top:76px;left:6px;width:46%;' + c;
  var mr = document.createElement('div'); mr.style.cssText = 'position:fixed;top:76px;right:6px;width:46%;' + c;
  w.appendChild(tl); w.appendChild(tr); w.appendChild(ml); w.appendChild(mr);
  document.body.appendChild(w);
  setInterval(function () {
    var d = window.DC617;
    tl.innerHTML = '<b style="color:#00f5d4;">AI // ' + d.pipe + '</b><br>ENC(24PB) &rarr; Z(' + d.ratio + ') &rarr; DEC<br>MSE: <b style="color:#ffbe0b;">' + d.mse + '</b> | DIFFUSION + LLM';
    tr.innerHTML = '<b style="color:#00f5d4;">16x H100 + MI350P + 1.6Tb SW</b><br>COMPUTE + I/O TRAYS | 1TB SW RAM<br>STORAGE: <b style="color:#ffbe0b;">' + d.pb + ' / 24.0 PB</b> REDUNDANT';
    var p = d.cutSec > 0 ? '<b style="color:#ff70a6;">90s CUT (' + d.cutSec + 's) GEN ' + d.gen + '/20</b>' : '15GW SOLAR + 20x DIESEL (90s)';
    ml.innerHTML = '<b style="color:#ffbe0b;">POWER + HONEYCOMB H2O</b><br>' + p + ' | BBU: ' + d.bbu + '%<br>LOUVERS &rarr; HONEYCOMB (' + d.temp + '&deg;C)';
    mr.innerHTML = '<b style="color:#38bdf8;">3000-FIBER + RDS POD</b><br>MPOE: <b>' + d.mpoe + '/4</b> | BDF TRUNK<br>RDS: <b>' + d.rds + ' NODES</b> (MAX kW/m&sup2;)';
  }, 300);
})();
