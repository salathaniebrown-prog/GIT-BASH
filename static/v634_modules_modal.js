(function() {
  function boot() {
    if (document.getElementById('astra-v637')) return true;
    const docs = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!docs || !docs.parentElement) return false;
    const dock = docs.parentElement;
    const flag = document.createElement('span');
    flag.id = 'astra-v637';
    dock.appendChild(flag);

    const addBtn = (txt, col, fn) => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.style.cssText = 'background:#0b2538;color:' + col + ';border:1px solid ' + col + ';padding:4px 8px;font:600 10px monospace;margin-left:4px;';
      b.onclick = fn;
      dock.appendChild(b);
    };

    addBtn('MODULES (155)', '#38bdf8', async () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      const d = await (await fetch('/reports/enterprise_modules_manifest.json?t=' + Date.now())).json();
      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #38bdf8;color:#e2e8f0;font:11px monospace;z-index:9999;overflow-y:auto;padding:10px;';
      box.textContent = 'MODULES (' + d.total_modules + '): ' + d.modules.join(' | ');
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    });

    addBtn('NET+SEC PoE/WPA2', '#fcd34d', () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #f59e0b;color:#fde68a;font:11px monospace;z-index:9999;overflow-y:auto;padding:12px;white-space:pre-line;';
      box.textContent = 'UNIFIED NETWORK + SECURITY ECOSYSTEM (TAP TO CLOSE)\n\n' +
        '1. ROUTERS & SWITCHES: Dual BGP/OSPF Routers + 48-Port PoE+ Switches\n' +
        '2. PORT INTERFACE: 1x Gigabit Ethernet + 1x PoE Output (Passthrough)\n' +
        '3. WI-FI ACCESS POINTS: 24x Ceiling Mesh APs | Security: WPA2-Enterprise AES\n' +
        '4. SECURITY CAMERAS: 64x 4K IR/PTZ Cams powered via 1x PoE Out -> 24PB Vault\n' +
        '5. ACCESS CONTROL: 16x Biometric/NFC Door Controllers -> Ledger (:8330)';
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    });

    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;bottom:52px;left:12px;right:12px;background:rgba(5,11,20,0.88);border:1px solid #f59e0b;padding:4px 8px;color:#fde68a;font:10px monospace;pointer-events:none;z-index:50;';
    hud.textContent = 'NET/SEC: 24x Wi-Fi AP [WPA2] | RTR + SW-PoE+ | 1x GbE + 1x PoE OUT | 64x CAM | 16x ACCESS CTRL';
    document.body.appendChild(hud);
    return true;
  }
  if (!boot()) {
    const o = new MutationObserver(() => { if (boot()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
