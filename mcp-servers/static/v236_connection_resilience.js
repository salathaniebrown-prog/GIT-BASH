/**
 * ASTRA SPATIAL CORE // v236_connection_resilience.js
 * Auto-reconnects frontend telemetry stream if Termux/System UI restarts :8321
 */
(function initConnectionGuard() {
  const BADGE_ID = 'astra-conn-guard';
  if (document.getElementById(BADGE_ID)) return;

  const badge = document.createElement('div');
  badge.id = BADGE_ID;
  badge.style.cssText = `
    position: fixed; bottom: 8px; right: 12px; padding: 3px 8px;
    background: rgba(4, 11, 20, 0.9); border: 1px solid #00ff8855;
    color: #00ff88; font-family: monospace; font-size: 9px; z-index: 10000;
    pointer-events: none; transition: all 0.25s ease;
  `;
  badge.textContent = 'LINK: LOCKED [:8321]';
  document.body.appendChild(badge);

  let offline = false;
  setInterval(async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1800);
      const r = await fetch('/api/cockpit_bundle', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (r.ok && offline) {
        offline = false;
        badge.style.borderColor = '#00ff8855';
        badge.style.color = '#00ff88';
        badge.textContent = 'LINK: RECOVERED [:8321]';
      }
    } catch (_) {
      offline = true;
      badge.style.borderColor = '#ff3366';
      badge.style.color = '#ff3366';
      badge.textContent = 'LINK: RECONNECTING [:8321]...';
    }
  }, 3000);
})();
