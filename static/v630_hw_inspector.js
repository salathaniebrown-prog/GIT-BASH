(function () {
  if (window.__V630_HW__) return;
  window.__V630_HW__ = true;

  var box = document.createElement('div');
  box.id = 'v630-hw-modal';
  box.style.cssText = 'display:none;position:fixed;top:17%;left:50%;transform:translateX(-50%);width:90%;max-width:390px;z-index:55;background:rgba(2,10,18,0.96);border:1px solid #ffbe0b;box-shadow:0 0 22px rgba(255,190,11,0.35);border-radius:6px;padding:10px;font-family:monospace;font-size:11px;color:#9efeff;pointer-events:auto;';

  box.innerHTML = [
    '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ffbe0b55;padding-bottom:5px;margin-bottom:7px;">',
    '  <b id="v630-title" style="color:#ffbe0b;">HARDWARE UNIT INSPECTOR</b>',
    '  <button id="v630-x" style="background:#062230;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;">X</button>',
    '</div>',
    '<div style="display:flex;gap:6px;margin-bottom:7px;">',
    '  <select id="v630-sel" style="flex:1;background:#051624;color:#00f5d4;border:1px solid #00f5d466;border-radius:3px;padding:4px;font-family:monospace;font-size:10.5px;"></select>',
    '  <button id="v630-swap" style="background:#062230;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:4px 7px;font-family:monospace;font-size:10px;">RACK / GEN</button>',
    '</div>',
    '<div id="v630-body" style="line-height:1.45;"></div>'
  ].join('');
  document.body.appendChild(box);

  var mode = 'RACK';
  var sel = document.getElementById('v630-sel');
  var body = document.getElementById('v630-body');
  var title = document.getElementById('v630-title');

  function populateSelect() {
    sel.innerHTML = '';
    var count = mode === 'RACK' ? 32 : 20;
    for (var i = 1; i <= count; i++) {
      var opt = document.createElement('option');
      var pad = i < 10 ? '0' + i : '' + i;
      opt.value = i;
      opt.textContent = mode === 'RACK' ? 'RACK-' + pad + ' (16x NVIDIA H100)' : 'GEN-' + pad + ' (3.2 MW DIESEL)';
      sel.appendChild(opt);
    }
    renderDetails();
  }

  function renderDetails() {
    var idx = parseInt(sel.value || '1', 10);
    var pad = idx < 10 ? '0' + idx : '' + idx;
    var st = window.__ASTRA_V623__ || {};
    if (mode === 'RACK') {
      title.textContent = 'AI TRAINING RACK INSPECTOR // RACK-' + pad;
      var row = idx <= 16 ? 'NORTH ROW (A)' : 'SOUTH ROW (B)';
      var temp = (26.4 + (idx % 5) * 0.4).toFixed(1);
      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">LOCATION:</span> ' + row + ' | SLOT ' + pad + '/32</div>',
        '<div><span style="color:#00f5d4;">COMPUTE:</span> 16x NVIDIA H100 SXM5 (NVLink 900GB/s)</div>',
        '<div><span style="color:#38bdf8;">TRAYS:</span> Compute Dispatch Tray + High-Speed I/O Tray</div>',
        '<div><span style="color:#ff70a6;">SWITCH:</span> 1.6 Tb/s Non-Blocking + 1 TB Onboard RAM</div>',
        '<div><span style="color:#00f5d4;">BBU / COOLING:</span> Per-Rack LFP BBU 100% | Exhaust ' + temp + '&deg;C</div>'
      ].join('');
    } else {
      title.textContent = 'BACKUP GENERATOR INSPECTOR // GEN-' + pad;
      var bank = idx <= 10 ? 'YARD NORTH BANK' : 'YARD SOUTH BANK';
      var active = st.gen && idx <= st.gen;
      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">UNIT / BANK:</span> GEN-' + pad + '/20 (' + bank + ')</div>',
        '<div><span style="color:#00f5d4;">STATE:</span> ' + (active ? '<b style="color:#ff70a6;">ONLINE LOAD-BEARING</b>' : 'AUTO-STANDBY (90s CUTOVER)') + '</div>',
        '<div><span style="color:#38bdf8;">CAPACITY:</span> 3.2 MW Prime (64.0 MW Total N+2 Yard)</div>',
        '<div><span style="color:#ffbe0b;">SOLAR / BBU:</span> 14.8 MW Rooftop Solar + Per-Rack BBU Bridge</div>',
        '<div><span style="color:#00f5d4;">COOLING LOOP:</span> Louvers &rarr; Water-Fed Honeycomb (18.8&deg;C)</div>'
      ].join('');
    }
  }

  function openInspector(targetMode) {
    mode = targetMode;
    box.style.display = 'block';
    populateSelect();
  }

  document.getElementById('v630-x').onclick = function () { box.style.display = 'none'; };
  document.getElementById('v630-swap').onclick = function () { openInspector(mode === 'RACK' ? 'GEN' : 'RACK'); };
  sel.onchange = renderDetails;

  function bindHardwareCards() {
    Array.from(document.querySelectorAll('div')).forEach(function (el) {
      if (el.children.length > 4 || el.dataset.v630Bound) return;
      var txt = el.textContent || '';
      if (txt.indexOf('16x H100 RACK') === 0) {
        el.dataset.v630Bound = '1';
        el.style.pointerEvents = 'auto';
        el.style.cursor = 'pointer';
        el.onclick = function () { openInspector('RACK'); };
      } else if (txt.indexOf('POWER + HONEYCOMB') === 0) {
        el.dataset.v630Bound = '1';
        el.style.pointerEvents = 'auto';
        el.style.cursor = 'pointer';
        el.onclick = function () { openInspector('GEN'); };
      }
    });
  }

  setInterval(bindHardwareCards, 600);
  setTimeout(bindHardwareCards, 200);
})();
