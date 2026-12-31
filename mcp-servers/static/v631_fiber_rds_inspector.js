(function () {
  if (window.__V631_FIBER_RDS__) return;
  window.__V631_FIBER_RDS__ = true;

  var box = document.createElement('div');
  box.id = 'v631-fr-modal';
  box.style.cssText = 'display:none;position:fixed;top:17%;left:50%;transform:translateX(-50%);width:90%;max-width:390px;z-index:56;background:rgba(2,10,18,0.96);border:1px solid #38bdf8;box-shadow:0 0 22px rgba(56,189,248,0.35);border-radius:6px;padding:10px;font-family:monospace;font-size:11px;color:#9efeff;pointer-events:auto;';

  box.innerHTML = [
    '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #38bdf855;padding-bottom:5px;margin-bottom:7px;">',
    '  <b id="v631-title" style="color:#38bdf8;">FIBER &amp; RDS POD INSPECTOR</b>',
    '  <button id="v631-x" style="background:#062230;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;">X</button>',
    '</div>',
    '<div style="display:flex;gap:6px;margin-bottom:7px;">',
    '  <select id="v631-sel" style="flex:1;background:#051624;color:#00f5d4;border:1px solid #00f5d466;border-radius:3px;padding:4px;font-family:monospace;font-size:10.5px;"></select>',
    '  <button id="v631-swap" style="background:#062230;color:#38bdf8;border:1px solid #38bdf8;border-radius:3px;padding:4px 7px;font-family:monospace;font-size:10px;">FIBER / RDS</button>',
    '</div>',
    '<div id="v631-body" style="line-height:1.45;"></div>'
  ].join('');
  document.body.appendChild(box);

  var mode = 'FIBER';
  var sel = document.getElementById('v631-sel');
  var body = document.getElementById('v631-body');
  var title = document.getElementById('v631-title');

  function populate() {
    sel.innerHTML = '';
    var items = mode === 'FIBER'
      ? Array.of('MPOE-01 (NORTH-WEST VAULT)', 'MPOE-02 (NORTH-EAST VAULT)', 'MPOE-03 (SOUTH-WEST VAULT)', 'MPOE-04 (SOUTH-EAST VAULT)')
      : Array.of('RDS-ZONE-A (COMPUTE CORE)', 'RDS-ZONE-B (DIFFUSION/AE)', 'RDS-ZONE-C (LLM INFERENCE)', 'RDS-COOLING (COMPACT HONEYCOMB)');
    items.forEach(function (label, idx) {
      var opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = label;
      sel.appendChild(opt);
    });
    render();
  }

  function render() {
    var idx = parseInt(sel.value || '0', 10);
    if (mode === 'FIBER') {
      var mNum = idx + 1;
      title.textContent = '3,000-STRAND FIBER // MPOE-0' + mNum;
      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">ENTRY POINT:</span> MPOE-0' + mNum + '/04 (DIVERSE CONDUIT PATH)</div>',
        '<div><span style="color:#00f5d4;">TRUNK SPEC:</span> 3,000 Individual Single-Mode Fiber Strands</div>',
        '<div><span style="color:#38bdf8;">DISTRIBUTION:</span> Building Distribution Frame (BDF) &rarr; Mini-Clusters</div>',
        '<div><span style="color:#ff70a6;">REDUNDANCY:</span> Quad-Path BGP Failover (Zero Single Point of Failure)</div>',
        '<div><span style="color:#00f5d4;">OPTICAL LOAD:</span> 1.6 Tb/s Spine Uplinks | Earth-Scale Aggregate Span</div>'
      ].join('');
    } else {
      var zones = Array.of('ZONE-A // 800 NODES', 'ZONE-B // 800 NODES', 'ZONE-C // 800 NODES', 'CLOSED HONEYCOMB LOOP');
      title.textContent = 'RAPID DEPLOYMENT STRUCTURE // RDS POD';
      body.innerHTML = [
        '<div><span style="color:#ffbe0b;">SUBSYSTEM:</span> ' + zones[idx] + ' (2,400 Total Nodes)</div>',
        '<div><span style="color:#00f5d4;">DENSITY:</span> Floor-to-Ceiling Max Compute Capacity per m&sup2;</div>',
        '<div><span style="color:#38bdf8;">COOLING:</span> Compact Dedicated Honeycomb Evaporative Loop (18.4&deg;C)</div>',
        '<div><span style="color:#ff70a6;">INTERCONNECT:</span> Direct 3,000-Strand BDF &amp; 1.6 Tb/s Fabric Link</div>',
        '<div><span style="color:#00f5d4;">POWER GUARD:</span> Integrated Per-Rack BBU + 90s 20-Gen Busbar</div>'
      ].join('');
    }
  }

  function openInspector(targetMode) {
    mode = targetMode;
    box.style.display = 'block';
    populate();
  }

  document.getElementById('v631-x').onclick = function () { box.style.display = 'none'; };
  document.getElementById('v631-swap').onclick = function () { openInspector(mode === 'FIBER' ? 'RDS' : 'FIBER'); };
  sel.onchange = render;

  function bindFiberRdsCard() {
    Array.from(document.querySelectorAll('div')).forEach(function (el) {
      if (el.children.length > 4 || el.dataset.v631Bound) return;
      var txt = el.textContent || '';
      if (txt.indexOf('3,000-STRAND FIBER') === 0) {
        el.dataset.v631Bound = '1';
        el.style.pointerEvents = 'auto';
        el.style.cursor = 'pointer';
        el.onclick = function () { openInspector('FIBER'); };
      }
    });
  }

  setInterval(bindFiberRdsCard, 600);
  setTimeout(bindFiberRdsCard, 200);
})();
