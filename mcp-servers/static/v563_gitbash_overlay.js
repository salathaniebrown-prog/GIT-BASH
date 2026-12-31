// --- ASTRA v563 LIVE ~/projects/GIT-BASH CODING & GIT WORKFLOW HUD ---
(function () {
  if (window.__V563_GITBASH__) return;
  window.__V563_GITBASH__ = true;

  const gitState = {
    repo: '~/projects/GIT-BASH',
    branch: 'main',
    tag: 'v563',
    diff: 'clean working tree',
    py: 0,
    js: 0,
    commits: ['loading git-bash log...']
  };
  window.__ASTRA_GIT__ = gitState;

  async function pollGitBash() {
    try {
      const res = await fetch('http://localhost:8330/api/v563/git_workflow?t=' + Date.now());
      const d = await res.json();
      if (d && d.repo) {
        gitState.repo = d.repo;
        gitState.branch = d.branch || 'main';
        gitState.tag = d.tag || 'v563';
        gitState.diff = d.diff_stat || 'clean';
        gitState.py = d.py_servers || 0;
        gitState.js = d.js_modules || 0;
        if (Array.isArray(d.commits) && d.commits.length) gitState.commits = d.commits;
      }
    } catch (e) {}
  }

  function drawGitWorkflowCard() {
    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const bx = w * 0.5 - 155;
        const by = h * 0.72 + 24;

        ctx.save();
        ctx.fillStyle = 'rgba(3, 12, 22, 0.88)';
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 68);
        ctx.strokeRect(bx, by, 310, 68);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#00f5d4';
        ctx.fillText(`GIT-BASH [${gitState.branch}@${gitState.tag}] // PY:${gitState.py} JS:${gitState.js}`, bx + 8, by + 14);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillText(`STATUS: ${gitState.diff}`, bx + 8, by + 28);

        ctx.fillStyle = '#8efcff';
        const c0 = (gitState.commits[0] || '').slice(0, 46);
        const c1 = (gitState.commits[1] || '').slice(0, 46);
        ctx.fillText(`$ ${c0}`, bx + 8, by + 44);
        ctx.fillText(`$ ${c1}`, bx + 8, by + 58);
        ctx.restore();
      }
    }
    requestAnimationFrame(drawGitWorkflowCard);
  }

  setInterval(pollGitBash, 5000);
  setTimeout(pollGitBash, 500);
  requestAnimationFrame(drawGitWorkflowCard);
})();
