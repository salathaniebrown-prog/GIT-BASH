// --- ASTRA v565 ONE-TAP LOCAL GIT COMMIT BUTTON ON :8321 DOCK ---
(function () {
  if (window.__V565_GIT_BTN__) return;
  window.__V565_GIT_BTN__ = true;

  async function runLocalCommit(btn) {
    const orig = btn.textContent;
    btn.textContent = 'COMMITTING...';
    try {
      const res = await fetch('http://localhost:8330/api/v565/git_commit?t=' + Date.now());
      const data = await res.json();
      if (data && data.ok) {
        btn.textContent = 'SEALED ' + (data.hash || 'OK');
        if (window.__ASTRA_GIT__) {
          window.__ASTRA_GIT__.diff = 'clean (' + (data.hash || 'HEAD') + ')';
        }
      } else {
        btn.textContent = 'COMMIT ERR';
      }
    } catch (e) {
      btn.textContent = '8330 OFFLINE';
    }
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }

  function injectCommitButton() {
    if (document.getElementById('v565-git-commit-btn')) return;
    const anchor = document.getElementById('v562-upload-btn') ||
      document.getElementById('v556-export-z16-btn') ||
      Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('EXPORT'));
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.id = 'v565-git-commit-btn';
    btn.textContent = 'GIT COMMIT';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#38bdf8';
    btn.onclick = () => runLocalCommit(btn);

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectCommitButton, 800);
  setTimeout(injectCommitButton, 300);
})();
