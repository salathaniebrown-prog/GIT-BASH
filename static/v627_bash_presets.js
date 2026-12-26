(function () {
  if (window.__V627_PRESETS__) return;
  window.__V627_PRESETS__ = true;

  var presets = Array.of(
    { label: 'git status', cmd: 'git status -s && git log -n 3 --oneline' },
    { label: 'ae vault', cmd: 'ls -lh vault/ae_compressed/ | head -n 12' },
    { label: 'usda check', cmd: 'wc -l reports/astra_ue5_datacenter_twin.usda && grep -c "def " reports/astra_ue5_datacenter_twin.usda' },
    { label: 'ports', cmd: 'pgrep -af "host_8321|astra_177b_8330|watchdog_8330"' }
  );

  function mountPresets() {
    var bar = document.getElementById('v626-bash-bar');
    var inp = document.getElementById('v626-cmd');
    var runBtn = document.getElementById('v626-run');
    if (!bar || !inp || !runBtn || document.getElementById('v627-chip-row')) return;

    var row = document.createElement('div');
    row.id = 'v627-chip-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;';

    presets.forEach(function (p) {
      var chip = document.createElement('button');
      chip.textContent = p.label;
      chip.style.cssText = 'background:#072230;color:#00f5d4;border:1px solid #00f5d455;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
      chip.onclick = function () {
        inp.value = p.cmd;
        runBtn.click();
      };
      row.appendChild(chip);
    });

    var outPre = document.getElementById('v626-out');
    if (outPre) {
      bar.insertBefore(row, outPre);
    } else {
      bar.appendChild(row);
    }
  }

  function adjustCardOffsets() {
    Array.from(document.querySelectorAll('div')).forEach(function (el) {
      if (!el.style) return;
      if (el.style.top === '72px' || el.style.top === '38px') el.style.top = '96px';
      if (el.style.top === '148px' || el.style.top === '114px') el.style.top = '172px';
    });
  }

  setInterval(function () {
    mountPresets();
    adjustCardOffsets();
  }, 500);
  setTimeout(function () {
    mountPresets();
    adjustCardOffsets();
  }, 200);
})();
