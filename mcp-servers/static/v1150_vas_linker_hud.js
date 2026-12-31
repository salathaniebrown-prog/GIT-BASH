(function () {
  if (window.__V1150_VAS__) return;
  window.__V1150_VAS__ = true;

  function mountVasSection() {
    const elfBox = document.getElementById('v1149-elf-box');
    if (!elfBox || document.getElementById('v1150-vas-sec')) return;

    const sec = document.createElement('div');
    sec.id = 'v1150-vas-sec';
    sec.style.cssText = 'margin-top:5px;padding-top:5px;border-top:1px solid rgba(168,85,247,0.35);display:flex;flex-direction:column;gap:3px;';

    const vmaLine = document.createElement('div');
    vmaLine.style.color = '#76ff03';
    vmaLine.textContent = 'v1150 VAS (/proc/self/maps): WALKING ASLR + DT_NEEDED...';

    const soBox = document.createElement('div');
    soBox.style.cssText = 'background:rgba(12,8,26,0.9);border:1px solid rgba(168,85,247,0.3);border-radius:4px;padding:4px;color:#d8b4fe;font-size:9.5px;line-height:1.25;white-space:pre-line;';

    const walkBtn = document.createElement('button');
    walkBtn.textContent = 'WALK VAS + DT_NEEDED (.SO)';
    walkBtn.style.cssText = 'background:#2e1065;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9px;cursor:pointer;';

    async function walkVas() {
      try {
        const r = await fetch('http://localhost:8335/api/v1150/vas_walk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        });
        const d = await r.json();
        const v = d.vma_summary || {};
        vmaLine.textContent = 'ASLR: ' + d.aslr_base + ' | VMAs: ' + v.total_vmas + ' (R-X:' + v.rx_code_vmas + ' RW-:' + v.rw_data_vmas + ' RWX:' + v.rwx_violations + ')';
        const libs = (d.mapped_so_sample || Array.of()).map(function (s) {
          return s.lib.padEnd(22, ' ') + ' ' + s.base + ' [' + s.perms + ']';
        });
        soBox.textContent = 'PLT/GOT: ' + d.plt_got_binding + '\n' + libs.join('\n');
      } catch (e) {}
    }

    walkBtn.onclick = walkVas;
    sec.appendChild(vmaLine);
    sec.appendChild(soBox);
    sec.appendChild(walkBtn);

    const body = elfBox.querySelector('div:nth-child(2)');
    if (body) body.appendChild(sec);
    walkVas();
  }

  setTimeout(mountVasSection, 1300);
})();
