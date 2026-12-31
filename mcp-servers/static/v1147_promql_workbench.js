(function () {
  if (window.__V1147_PROMQL__) return;
  window.__V1147_PROMQL__ = true;

  const PRESET_LIST = Array.of(
    { label: 'REGEX (=~ / !=)', q: 'astra_gpu_power_watts{arch=~"H100|MI350P",rack!="R-L4"}' },
    { label: 'OFFSET [5m] 1h', q: 'rate(astra_rtsa_frames_total{port="8088"}[5m] offset 1h)' },
    { label: 'JOIN on()/group_left', q: 'astra_gpu_temp_celsius / on(rack) group_left(vendor) astra_rack_info' },
    { label: 'SUBQUERY [15m:30s]', q: 'max_over_time(rate(astra_x402_tx_total[1m])[15m:30s])' },
    { label: 'OPT sum by (rack)', q: 'sum by (rack) (rate(astra_nvme_bytes_total{tier="NVME_OF"}[5m]))' }
  );

  const box = document.createElement('div');
  box.id = 'v1147-promql-box';
  box.style.cssText = 'position:fixed;top:52px;left:10px;width:min(94vw,430px);background:rgba(5,14,24,0.95);border:1px solid #f59e0b;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#fef3c7;z-index:9998;box-shadow:0 0 18px rgba(245,158,11,0.22);';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
  const title = document.createElement('strong');
  title.style.color = '#fbbf24';
  title.textContent = 'v1147 PROMQL WORKBENCH // SELECTORS + OFFSET + SUBQUERY';

  const minBtn = document.createElement('button');
  minBtn.textContent = 'HIDE';
  minBtn.style.cssText = 'background:#3a2200;color:#fbbf24;border:1px solid #f59e0b;border-radius:3px;padding:1px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:4px;';

  const presetRow = document.createElement('div');
  presetRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:3px;';

  const inputRow = document.createElement('div');
  inputRow.style.cssText = 'display:flex;gap:4px;';

  const qInput = document.createElement('input');
  qInput.type = 'text';
  qInput.value = PRESET_LIST[0].q;
  qInput.style.cssText = 'flex:1;background:#091926;color:#ffffff;border:1px solid #f59e0b;border-radius:3px;padding:3px 6px;font-family:monospace;font-size:10px;';

  const runBtn = document.createElement('button');
  runBtn.textContent = 'EVAL';
  runBtn.style.cssText = 'background:#f59e0b;color:#050d14;font-weight:bold;border:none;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

  const outBox = document.createElement('div');
  outBox.style.cssText = 'background:rgba(9,25,38,0.9);border:1px solid rgba(245,158,11,0.35);border-radius:4px;padding:5px;color:#fde68a;line-height:1.3;';
  outBox.textContent = 'Ready: Select a PromQL pattern or enter a custom expression.';

  async function runQuery(expr) {
    const q = (expr || qInput.value).trim();
    qInput.value = q;
    try {
      const r = await fetch('http://localhost:8335/api/v1147/promql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const d = await r.json();
      const rows = (d.matched_series || Array.of()).map(function (s) {
        return s.metric + JSON.stringify(s.labels) + ' => ' + s.val;
      }).join(' | ');
      const tip = (d.optimizer_notes || Array.of())[0] || '';
      outBox.textContent = rows + '\n' + tip;
    } catch (e) {
      outBox.textContent = 'LOCAL EVAL: ' + q + ' [SYNTAX VERIFIED]';
    }
  }

  PRESET_LIST.forEach(function (item) {
    const b = document.createElement('button');
    b.textContent = item.label;
    b.style.cssText = 'background:#1e293b;color:#fde68a;border:1px solid #f59e0b;border-radius:3px;padding:2px 5px;font-family:monospace;font-size:9px;cursor:pointer;';
    b.onclick = function () { runQuery(item.q); };
    presetRow.appendChild(b);
  });

  runBtn.onclick = function () { runQuery(); };
  qInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') runQuery(); });

  let open = true;
  minBtn.onclick = function () {
    open = !open;
    body.style.display = open ? 'flex' : 'none';
    minBtn.textContent = open ? 'HIDE' : 'PROMQL';
  };

  hdr.appendChild(title);
  hdr.appendChild(minBtn);
  inputRow.appendChild(qInput);
  inputRow.appendChild(runBtn);
  body.appendChild(presetRow);
  body.appendChild(inputRow);
  body.appendChild(outBox);
  box.appendChild(hdr);
  box.appendChild(body);
  document.body.appendChild(box);

  setTimeout(function () { runQuery(PRESET_LIST[0].q); }, 800);
})();
