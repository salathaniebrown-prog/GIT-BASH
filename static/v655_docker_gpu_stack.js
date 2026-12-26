;(function() {
  function mountV655() {
    if (document.getElementById('astra-v655-bar')) return true;
    const anchor = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!anchor || !anchor.parentElement) return false;
    const dock = anchor.parentElement;
    const mark = document.createElement('span');
    mark.id = 'astra-v655-bar';
    dock.appendChild(mark);

    const mk = (txt, bg, fg, bd, fn) => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.style.cssText = `background:${bg};color:${fg};border:1px solid ${bd};padding:4px 8px;font:600 10px monospace;margin-left:4px;cursor:pointer;`;
      b.onclick = fn;
      dock.appendChild(b);
    };

    const runCmd = (cmd) => {
      const inp = document.querySelector('input[type="text"], #cmd-input, input');
      const run = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'RUN');
      if (inp) inp.value = cmd;
      if (run) run.click();
    };

    mk('GPU DOCKER AI', '#052e16', '#86efac', '#22c55e', async () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      let st = { services: [], gpu_fabric: '16x H100 SXM5', last_cmd: 'status' };
      try { st = await (await fetch('/reports/docker_gpu_stack_state.json?t=' + Date.now())).json(); } catch (e) {}

      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #22c55e;color:#dcfce7;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;';

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;';
      const title = document.createElement('strong');
      title.style.color = '#4ade80';
      title.textContent = 'PROGRAMMED GPU DOCKER AI STACK (LIVE ENGINE)';

      const btns = document.createElement('div');
      [
        ['SYNC STACK', 'python3 ~/projects/GIT-BASH/scripts/docker_gpu_stack_engine.py status'],
        ['RECYCLE CONTAINERS', 'python3 ~/projects/GIT-BASH/scripts/docker_gpu_stack_engine.py restart'],
        ['INSPECT COMPOSE', 'cat ~/projects/GIT-BASH/docker-compose.gpu-ai.yml']
      ].forEach(([lbl, c]) => {
        const ab = document.createElement('button');
        ab.textContent = lbl;
        ab.style.cssText = 'background:#14532d;color:#bbf7d0;border:1px solid #22c55e;padding:2px 7px;font:600 10px monospace;margin-right:4px;';
        ab.onclick = () => { box.remove(); runCmd(c); };
        btns.appendChild(ab);
      });
      const cls = document.createElement('button');
      cls.textContent = 'CLOSE';
      cls.style.cssText = 'background:#7f1d1d;color:#fecaca;border:none;padding:2px 8px;font:600 10px monospace;';
      cls.onclick = () => box.remove();
      btns.appendChild(cls);
      top.append(title, btns);

      const body = document.createElement('pre');
      body.style.cssText = 'white-space:pre-wrap;margin:0;color:#dcfce7;';
      const rows = (st.services || []).map(s => `  * ${s.name.padEnd(26)} | ${s.port.padEnd(10)} | ${s.gpu.padEnd(10)} | [${s.status}]`).join('\n');
      body.textContent =
        'GPU FABRIC   : ' + st.gpu_fabric + '\n' +
        'COMPOSE FILE : ~/projects/GIT-BASH/docker-compose.gpu-ai.yml\n' +
        'LAST ACTION  : ' + st.last_cmd + ' (Synced to UE5 .usda Twin)\n\n' +
        'CONTAINERIZED AI SERVICES:\n' + rows;

      box.append(top, body);
      document.body.appendChild(box);
    });
    return true;
  }
  if (!mountV655()) {
    const o = new MutationObserver(() => { if (mountV655()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
