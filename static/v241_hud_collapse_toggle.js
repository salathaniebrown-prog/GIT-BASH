(function () {
  const BTN_ID = 'astra-hud-master-toggle';
  if (document.getElementById(BTN_ID)) document.getElementById(BTN_ID).remove();

  const cardIds = [
    'astra-singularity-telemetry',
    'astra-sim2real-omniverse',
    'astra-isaac-cosmos-v234',
    'astra-genesis-vla-v238',
    'astra-edge-gpu-v239',
    'astra-uvm-cxl-v240',
    'astra-cuda-nsight-v243',
    'astra-elite-ram-v246',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-elite-ram-v246',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-elite-ram-v246',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-orbital-cv-v249',
    'astra-orbital-cv-v249',
    'astra-elite-ram-v246',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-orbital-exo-v248',
    'astra-orbital-cv-v249',
    'astra-orbital-cv-v249',
    'astra-orbital-cv-v249'
  ];

  let minimized = false;
  const btn = document.createElement('button');
  btn.id = BTN_ID;
  btn.textContent = '[MINIMIZE HUD]';
  btn.style.cssText = 'position:fixed;bottom:8px;left:12px;padding:4px 9px;background:rgba(4,11,20,0.94);border:1px solid #00f0ff88;color:#00ffcc;font-family:monospace;font-size:9.5px;font-weight:bold;z-index:10001;cursor:pointer;box-shadow:0 0 10px rgba(0,240,255,0.25);';

  btn.onclick = () => {
    minimized = !minimized;
    cardIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = minimized ? 'none' : '';
    });
    btn.textContent = minimized ? '[EXPAND HUD]' : '[MINIMIZE HUD]';
    btn.style.borderColor = minimized ? '#ff9d00' : '#00f0ff88';
    btn.style.color = minimized ? '#ff9d00' : '#00ffcc';
  };

  document.body.appendChild(btn);
})();
