(function () {
  if (window.__V1148_PROMLENS__) return;
  window.__V1148_PROMLENS__ = true;

  let infraMode = 'CHERRY_BARE_METAL';

  const dock = document.createElement('div');
  dock.id = 'v1148-promlens-dock';
  dock.style.cssText = 'position:fixed;bottom:10px;left:10px;width:min(94vw,440px);background:rgba(4,12,22,0.96);border:1px solid #38bdf8;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#e0f2fe;z-index:9999;box-shadow:0 0 20px rgba(56,189,248,0.25);';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
  const title = document.createElement('strong');
  title.style.color = '#38bdf8';
  title.textContent = 'v1148 PROMLENS AST + CORTEX CACHE + CHERRY BENCH';

  const minBtn = document.createElement('button');
  minBtn.textContent = 'HIDE';
  minBtn.style.cssText = 'background:#0c2d48;color:#38bdf8;border:1px solid #38bdf8;border-radius:3px;padding:1px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:4px;';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;';

  function mkBtn(lbl, col, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = 'background:#091e32;color:' + col + ';border:1px solid ' + col + ';border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  const cortexLine = document.createElement('div');
  cortexLine.style.color = '#76ff03';
  const astBox = document.createElement('div');
  astBox.style.cssText = 'background:rgba(8,22,36,0.92);border:1px solid rgba(56,189,248,0.35);border-radius:4px;padding:5px;color:#bae6fd;line-height:1.3;white-space:pre-line;';
  const benchLine = document.createElement('div');
  benchLine.style.color = '#fbbf24';

  async function inspectAst(customQ) {
    const qInput = document.querySelector('#v1147-promql-box input');
    const q = customQ || (qInput && qInput.value) || 'sum by (rack) (rate(astra_gpu_power_watts{arch=~"H100|MI350P"}[5m]))';
    try {
      const r = await fetch('http://localhost:8335/api/v1148/promlens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, infra: infraMode })
      });
      const d = await r.json();
      const cx = d.cortex_frontend || {};
      const cg = d.cardinality_guard || {};
      const bm = d.infra_benchmark || {};

      cortexLine.style.color = cg.status === 'BOMB_BLOCKED_REWRITE' ? '#ff8a96' : '#76ff03';
      cortexLine.textContent = 'CORTEX [' + (cx.cache_hit ? 'CACHE_HIT' : 'SHARD_EXEC x' + cx.parallel_shards) + ' ' + cx.exec_ms + 'ms] | CARDINALITY: ' + cg.status + ' (RISK ' + cg.risk_score + '/100)';

      const treeLines = (d.promlens_ast || Array.of()).map(function (n) {
        return '  '.repeat(n.depth) + '└─ ' + n.node + '(' + n.op + ') [' + n.est_series + ' ser | ' + n.eval_ms + 'ms]';
      });
      astBox.textContent = treeLines.join('\n');

      const ch = bm.cherry_bare_metal || {};
      const vm = bm.virtual_cloud_vm || {};
      benchLine.textContent = 'CHERRY BARE-METAL: p99 ' + ch.p99_ms + 'ms (' + (ch.ingest_samples_sec / 1e6).toFixed(2) + 'M/s) vs VM: p99 ' + vm.p99_ms + 'ms [' + (bm.speedup_factor || '4.5x') + ']';
    } catch (e) {}
  }

  btnRow.appendChild(mkBtn('INSPECT AST + CACHE', '#38bdf8', function () { inspectAst(); }));
  btnRow.appendChild(mkBtn('TEST CARDINALITY BOMB', '#ff8a96', function () {
    inspectAst('sum(rate(astra_gpu_power_watts{pod=~".*"}[24h:1s]))');
  }));
  btnRow.appendChild(mkBtn('TOGGLE CHERRY / VM', '#fbbf24', function () {
    infraMode = infraMode === 'CHERRY_BARE_METAL' ? 'VIRTUAL_CLOUD_VM' : 'CHERRY_BARE_METAL';
    inspectAst();
  }));

  let open = true;
  minBtn.onclick = function () {
    open = !open;
    body.style.display = open ? 'flex' : 'none';
    minBtn.textContent = open ? 'HIDE' : 'PROMLENS';
  };

  hdr.appendChild(title);
  hdr.appendChild(minBtn);
  body.appendChild(btnRow);
  body.appendChild(cortexLine);
  body.appendChild(astBox);
  body.appendChild(benchLine);
  dock.appendChild(hdr);
  dock.appendChild(body);
  document.body.appendChild(dock);

  setTimeout(function () { inspectAst(); }, 1100);
})();
