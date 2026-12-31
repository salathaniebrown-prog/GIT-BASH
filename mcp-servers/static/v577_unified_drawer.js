(function () {
  if (window.__V577_DRAWER__) return;
  window.__V577_DRAWER__ = true;

  let st = { train: 16, infer: 16, gridCut: false, timer: 0, open: true };

  const wrap = document.createElement('div');
  wrap.id = 'v577-drawer';
  wrap.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.95);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99999;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';

  const title = document.createElement('strong');
  title.style.color = '#00ffd5';
  title.textContent = 'SUPERVISOR // DLC LIQUID + KVM H100 + 20x DIESEL';

  const tog = document.createElement('button');
  tog.textContent = 'HIDE';
  tog.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:6px;';

  const vmLine = document.createElement('div');
  const pwrLine = document.createElement('div');
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function mkBtn(lbl, warn, fn) {
    const b = document.createElement('button');
    b.textContent = lbl;
    b.style.cssText = warn
      ? 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;'
      : 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function sync8330() {
    fetch('http://localhost:8330/api/v575/vm_scale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ train_vms: st.train, infer_vms: st.infer, profile: 'V577_UNIFIED' })
    }).catch(() => {});
  }

  function update() {
    const gpus = (st.train + st.infer) * 8;
    const retC = +(18.6 + st.train * 0.14 + st.infer * 0.09).toFixed(1);
    const boost = retC >= 24.5;
    const lpm = boost ? 3200 : 1850;

    vmLine.textContent = 'KVM-TRAIN: ' + st.train + ' | KVM-INFER: ' + st.infer + ' | H100s: ' + gpus + ' | DLC: 18.6C->' + retC + 'C (' + lpm + ' L/m)';

    if (st.gridCut) {
      if (st.timer > 0) {
        st.timer -= 1;
        const up = Math.min(20, Math.floor(((90 - st.timer) / 90) * 20));
        pwrLine.textContent = 'GRID LOST -> RACK BBU BRIDGE | DIESEL SPIN-UP: ' + up + '/20 (T-' + st.timer + 's)';
      } else {
        pwrLine.textContent = '20/20 DIESEL ONLINE | N+2 FULL FACILITY LOAD LOCKED';
      }
    } else {
      pwrLine.textContent = boost
        ? 'CDU BOOST 100% | ALERT: 20x DIESEL PRE-WARM + RACK BBU ARMED'
        : 'GRID + SOLAR LOCKED | 20x DIESEL STANDBY (90s CUTOVER) | RACK BBU 100%';
    }

    const alertMode = st.gridCut || boost;
    wrap.style.borderColor = alertMode ? '#ffaa00' : '#00ffd5';
    pwrLine.style.color = alertMode ? '#ffcf66' : '#8ef7e4';
  }

  row.appendChild(mkBtn('+4 TRAIN-H100', false, () => { st.train = Math.min(64, st.train + 4); sync8330(); update(); }));
  row.appendChild(mkBtn('-4 TRAIN', false, () => { st.train = Math.max(0, st.train - 4); sync8330(); update(); }));
  row.appendChild(mkBtn('+4 INFER-VLLM', false, () => { st.infer = Math.min(64, st.infer + 4); sync8330(); update(); }));
  row.appendChild(mkBtn('BURST 32/32', false, () => { st.train = 32; st.infer = 32; sync8330(); update(); }));
  row.appendChild(mkBtn('GRID CUT (90S)', true, () => { st.gridCut = !st.gridCut; st.timer = st.gridCut ? 90 : 0; update(); }));

  tog.onclick = () => {
    st.open = !st.open;
    body.style.display = st.open ? 'flex' : 'none';
    tog.textContent = st.open ? 'SHOW' : 'HIDE';
    tog.textContent = st.open ? 'HIDE' : 'SHOW';
  };

  hdr.appendChild(title);
  hdr.appendChild(tog);
  body.appendChild(vmLine);
  body.appendChild(pwrLine);
  body.appendChild(row);
  wrap.appendChild(hdr);
  wrap.appendChild(body);
  document.body.appendChild(wrap);

  update();
  setInterval(update, 1000);
})();
