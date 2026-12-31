(function() {
  function mountPipe() {
    if (document.getElementById('astra-pipe-btn')) return true;
    const docs = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!docs || !docs.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-pipe-btn';
    btn.textContent = 'GPU PIPELINE';
    btn.style.cssText = 'background:#0b2538;color:#6ee7b7;border:1px solid #10b981;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    docs.parentElement.appendChild(btn);

    btn.onclick = () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #10b981;color:#e2e8f0;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;';

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;margin-bottom:8px;';
      const title = document.createElement('strong');
      title.style.color = '#6ee7b7';
      title.textContent = 'GPU PIPELINE (TP x PP x DP)';
      const cls = document.createElement('button');
      cls.textContent = 'CLOSE';
      cls.style.cssText = 'background:#7f1d1d;color:#fecaca;border:none;padding:2px 8px;';
      cls.onclick = () => box.remove();
      top.append(title, cls);

      const out = document.createElement('pre');
      out.style.cssText = 'background:#0f172a;border:1px solid #1e293b;padding:8px;color:#38bdf8;white-space:pre-wrap;';

      const state = { tp: 8, pp: 8, dp: 32, mb: 32 };
      const sliders = document.createElement('div');
      const calc = () => {
        const gpus = state.tp * state.pp * state.dp;
        const peak = gpus * 1.979;
        const bubble = state.pp > 1 ? ((state.pp - 1) / (state.mb + state.pp - 1)) * 100 : 0;
        const mfu = Math.max(35, (100 - bubble) * (state.tp <= 8 ? 0.96 : 0.88));
        const eff = peak * (mfu / 100);
        out.textContent =
          'TOPOLOGY : ' + state.tp + 'x TP (NVLink 900GB/s) | ' + state.pp + 'x PP (1F1B) | ' + state.dp + 'x DP (1.6Tb/s)\n' +
          'CLUSTER  : ' + gpus + ' H100 GPUs (' + Math.ceil(gpus / 16) + ' Racks)\n' +
          'PEAK FP8 : ' + peak.toFixed(1) + ' PFLOPS | EFFECTIVE: ' + eff.toFixed(1) + ' PFLOPS\n' +
          'BUBBLE   : ' + bubble.toFixed(1) + '% | REAL-TIME MFU: ' + mfu.toFixed(1) + '%';
      };

      [['tp','TP (1-16)',1,16],['pp','PP (1-16)',1,16],['dp','DP (1-64)',1,64],['mb','MicroBatch',4,64]].forEach(([k,lbl,mn,mx]) => {
        const row = document.createElement('div');
        row.style.marginBottom = '6px';
        const span = document.createElement('span');
        span.textContent = lbl + ': ' + state[k] + ' ';
        const inp = document.createElement('input');
        inp.type = 'range'; inp.min = mn; inp.max = mx; inp.value = state[k]; inp.style.width = '100%';
        inp.oninput = () => { state[k] = +inp.value; span.textContent = lbl + ': ' + state[k] + ' '; calc(); };
        row.append(span, inp);
        sliders.appendChild(row);
      });

      calc();
      box.append(top, sliders, out);
      document.body.appendChild(box);
    };
    return true;
  }
  if (!mountPipe()) {
    const o = new MutationObserver(() => { if (mountPipe()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
