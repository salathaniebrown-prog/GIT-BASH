(function () {
  if (window.__V575_VM__) return;
  window.__V575_VM__ = true;

  let state = { train_vms: 16, infer_vms: 16, profile: 'BALANCED_1.6TB' };

  const dock = document.createElement('div');
  dock.id = 'v575-vm-dock';
  dock.style.cssText = 'position:fixed;top:98px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.94);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:11px;color:#d6fff7;z-index:99998;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;';

  const statusSpan = document.createElement('span');
  statusSpan.style.color = '#00ffd5';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';

  function mkBtn(label, fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#003344;color:#00ffd5;border:1px solid #00ffd5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    b.onclick = fn;
    return b;
  }

  function render() {
    const gpus = (state.train_vms + state.infer_vms) * 8;
    const kw = (18.6 + (state.train_vms * 0.14) + (state.infer_vms * 0.09)).toFixed(1);
    statusSpan.textContent = 'KVM-TRAIN: ' + state.train_vms + ' | KVM-INFER: ' + state.infer_vms + ' | H100s: ' + gpus + ' | DLC RETURN: ' + kw + 'C';
  }

  function pushScale(dTrain, dInfer, prof) {
    state.train_vms = Math.max(0, Math.min(64, state.train_vms + dTrain));
    state.infer_vms = Math.max(0, Math.min(64, state.infer_vms + dInfer));
    if (prof) state.profile = prof;
    render();
    fetch('http://localhost:8330/api/v575/vm_scale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    }).catch(() => {});
  }

  btnRow.appendChild(mkBtn('+4 TRAIN-H100', () => pushScale(4, 0, 'DDP_AUTOENCODER')));
  btnRow.appendChild(mkBtn('-4 TRAIN', () => pushScale(-4, 0, null)));
  btnRow.appendChild(mkBtn('+4 INFER-VLLM', () => pushScale(0, 4, 'TRITON_LOW_LAT')));
  btnRow.appendChild(mkBtn('-4 INFER', () => pushScale(0, -4, null)));
  btnRow.appendChild(mkBtn('BURST 32/32', () => { state.train_vms = 32; state.infer_vms = 32; pushScale(0, 0, 'MAX_64VM_1.6TB'); }));

  dock.appendChild(statusSpan);
  dock.appendChild(btnRow);
  document.body.appendChild(dock);

  fetch('http://localhost:8330/')
    .then(r => r.json())
    .then(d => {
      if (typeof d.train_vms === 'number') state.train_vms = d.train_vms;
      if (typeof d.infer_vms === 'number') state.infer_vms = d.infer_vms;
      render();
    })
    .catch(() => render());
  render();
})();
