(function () {
  if (window.__V627_CRYPTO__) return;
  window.__V627_CRYPTO__ = true;

  function mountCryptoRow() {
    const dock = document.getElementById('v623-4pillar-dock');
    if (!dock || document.getElementById('v627-crypto-line')) return;

    const line = document.createElement('div');
    line.id = 'v627-crypto-line';
    line.style.cssText = 'color:#ffcf66;font-size:10px;padding-top:4px;border-top:1px solid rgba(255,207,102,0.25);';
    line.textContent = 'CRYPTO / x402 [5-WALLET VDC]: SYNCING MERKLE HEAD...';

    const btn = document.createElement('button');
    btn.textContent = '+100 x402 SETTLE';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(c) {
      if (!c) return;
      line.textContent = 'CRYPTO [' + c.wallets_active + ' WALLETS | ' + c.chains + '] | x402 TX:' + c.x402_settled + ' | CREDITS:' + c.credits_pool + ' | ' + c.pqc_algo + ' #' + c.merkle_head;
    }

    btn.onclick = function () {
      btn.textContent = 'SEALING...';
      fetch('http://localhost:8335/api/v627/x402_settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credits: 100 })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.crypto_x402) render(d.crypto_x402);
          btn.textContent = 'SETTLED OK';
          setTimeout(function () { btn.textContent = '+100 x402 SETTLE'; }, 2000);
        })
        .catch(function () { btn.textContent = '+100 x402 SETTLE'; });
    };

    const hdr = dock.querySelector('div:first-child');
    if (hdr) hdr.appendChild(btn);
    dock.appendChild(line);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.crypto_x402) render(d.crypto_x402); })
        .catch(function () {});
    }, 3000);
  }

  setTimeout(mountCryptoRow, 900);
})();
