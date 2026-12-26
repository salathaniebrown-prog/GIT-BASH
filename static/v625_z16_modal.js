(function () {
  if (window.__V625_MODAL__) return;
  window.__V625_MODAL__ = true;

  var modal = document.createElement('div');
  modal.id = 'v625-modal';
  modal.style.cssText = 'display:none;position:fixed;top:15%;left:50%;transform:translateX(-50%);width:90%;max-width:390px;z-index:50;background:rgba(2,10,18,0.96);border:1px solid #00f5d4;box-shadow:0 0 22px rgba(0,245,212,0.35);border-radius:6px;padding:10px;font-family:monospace;font-size:11px;color:#9efeff;pointer-events:auto;';

  modal.innerHTML = [
    '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #00f5d455;padding-bottom:5px;margin-bottom:7px;">',
    '  <b style="color:#00f5d4;">AUTOENCODER ENC &rarr; Z &rarr; DEC VIEWER</b>',
    '  <button id="v625-x" style="background:#062230;color:#ff70a6;border:1px solid #ff70a6;border-radius:3px;padding:2px 7px;font-family:monospace;">X</button>',
    '</div>',
    '<div id="v625-info" style="line-height:1.4;word-break:break-all;">Loading .z16.json...</div>',
    '<div style="display:flex;gap:5px;margin-top:9px;">',
    '  <button id="v625-enc" style="flex:1;background:#062230;color:#00f5d4;border:1px solid #00f5d4;border-radius:3px;padding:5px;font-family:monospace;">ENCODE</button>',
    '  <button id="v625-dec" style="flex:1;background:#072230;color:#38bdf8;border:1px solid #38bdf8;border-radius:3px;padding:5px;font-family:monospace;">RE-DECODE</button>',
    '  <button id="v625-dl" style="flex:1;background:#241904;color:#ffbe0b;border:1px solid #ffbe0b;border-radius:3px;padding:5px;font-family:monospace;">SAVE .Z16</button>',
    '</div>'
  ].join('');
  document.body.appendChild(modal);

  var latestPayload = null;

  function fetchZ16(runNew) {
    var info = document.getElementById('v625-info');
    modal.style.display = 'block';
    info.textContent = runNew ? 'Encoding vault file on :8330...' : 'Decoding latent Z16 on :8330...';

    var step = runNew
      ? fetch('http://localhost:8330/api/v547/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'AE_ENCODE' })
        })
      : Promise.resolve();

    step.then(function () {
      return Promise.all([
        fetch('http://localhost:8330/api/v556/latest_z16?t=' + Date.now()).then(function (r) { return r.json(); }),
        fetch('http://localhost:8330/api/v629/decode?t=' + Date.now()).then(function (r) { return r.json(); })
      ]);
    }).then(function (pair) {
      var d = pair[0], dec = pair[1];
      latestPayload = d;
      var zArr = Array.isArray(d.latent_z16) ? d.latent_z16 : Array.of();
      info.innerHTML = [
        '<div><span style="color:#ffbe0b;">ARTIFACT:</span> ' + (d._download_name || 'latest.z16.json') + '</div>',
        '<div><span style="color:#00f5d4;">SOURCE / MSE:</span> ' + (d.source_file || 'vault') + ' | MSE ' + (d.recon_mse ?? 0) + ' (' + (d.compression_ratio || '256:1') + ')</div>',
        '<div style="margin-top:6px;color:#ff70a6;">ENCODER LATENT Z[0..15]:</div>',
        '<div style="background:#051522;border:1px solid #00f5d444;border-radius:3px;padding:4px;margin-top:2px;color:#8efcff;">' + zArr.join(', ') + '</div>',
        '<div style="margin-top:6px;color:#38bdf8;">DECODER RECONSTRUCTED BYTES (HEX / ASCII):</div>',
        '<div style="background:#051522;border:1px solid #38bdf844;border-radius:3px;padding:4px;margin-top:2px;color:#ffd166;">' + (dec.preview_hex || '') + '<br><span style="color:#9efeff;">' + (dec.preview_ascii || '') + '</span></div>'
      ].join('');
    }).catch(function () {
      info.textContent = 'Could not reach :8330. Verify astra_177b_8330.py is running.';
    });
  }

  document.getElementById('v625-x').onclick = function () { modal.style.display = 'none'; };
  document.getElementById('v625-enc').onclick = function () { fetchZ16(true); };
  document.getElementById('v625-dec').onclick = function () { fetchZ16(false); };
  document.getElementById('v625-dl').onclick = function () {
    if (!latestPayload) return;
    var blob = new Blob([JSON.stringify(latestPayload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = latestPayload._download_name || 'astra_latent.z16.json';
    a.click();
  };

  function bindAutoencoderCard() {
    var divs = Array.from(document.querySelectorAll('div'));
    var card = divs.find(function (el) {
      return el.children.length <= 4 && (el.textContent || '').indexOf('AUTOENCODER //') === 0;
    });
    if (card && !card.dataset.v625Bound) {
      card.dataset.v625Bound = '1';
      card.style.pointerEvents = 'auto';
      card.style.cursor = 'pointer';
      card.onclick = function () { fetchZ16(false); };
    }
  }

  setInterval(bindAutoencoderCard, 600);
  setTimeout(bindAutoencoderCard, 200);
})();
