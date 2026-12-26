// --- ASTRA v567 ONE-TAP LOCAL GIT TAG INPUT & BUTTON ON :8321 DOCK ---
(function () {
  if (window.__V567_TAG_BTN__) return;
  window.__V567_TAG_BTN__ = true;

  async function stampLocalTag(inp, btn) {
    const orig = btn.textContent;
    const tagVal = (inp.value || '').trim() || 'v567-checkpoint';
    btn.textContent = 'TAGGING...';
    try {
      const res = await fetch('http://localhost:8330/api/v567/git_tag?tag=' + encodeURIComponent(tagVal));
      const data = await res.json();
      if (data && data.ok) {
        btn.textContent = 'TAGGED ' + data.tag;
        inp.value = data.tag;
        if (window.__ASTRA_GIT__) window.__ASTRA_GIT__.tag = data.tag;
      } else {
        btn.textContent = 'TAG ERR';
      }
    } catch (e) {
      btn.textContent = '8330 OFFLINE';
    }
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }

  function injectTagControls() {
    if (document.getElementById('v567-git-tag-btn')) return;
    const commitBtn = document.getElementById('v565-git-commit-btn');
    if (!commitBtn || !commitBtn.parentElement) return;

    const inp = document.createElement('input');
    inp.id = 'v567-git-tag-input';
    inp.type = 'text';
    inp.placeholder = 'v567-tag';
    inp.style.cssText = 'margin-left:4px;width:78px;background:#04121e;color:#00f5d4;border:1px solid #00f5d466;border-radius:3px;padding:2px 4px;font-family:Calibri,monospace;font-size:10px;';

    const btn = document.createElement('button');
    btn.id = 'v567-git-tag-btn';
    btn.textContent = 'GIT TAG';
    btn.style.cssText = commitBtn.style.cssText || '';
    btn.style.marginLeft = '3px';
    btn.style.borderColor = '#00f5d4';
    btn.style.color = '#00f5d4';
    btn.onclick = () => stampLocalTag(inp, btn);

    commitBtn.insertAdjacentElement('afterend', inp);
    inp.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectTagControls, 800);
  setTimeout(injectTagControls, 300);
})();
