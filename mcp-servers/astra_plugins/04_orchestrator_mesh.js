;(function(){
  if (window.__P04) return; window.__P04 = true;
  setInterval(() => {
    const anchor = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'MATRIX');
    if (anchor && anchor.parentElement && !document.getElementById('btn-mesh')) {
      const m = document.createElement('button'); m.id = 'btn-mesh'; m.textContent = 'SSH MESH SYNC'; m.className = anchor.className;
      m.onclick = async () => { m.textContent = 'POOLING...'; const d = await (await fetch('/api/ssh-mesh/sync', {method:'POST'})).json(); m.textContent = d.ok ? d.manifest.active_model.tier : 'SSH MESH SYNC'; };
      anchor.parentElement.appendChild(m);
      const a = document.createElement('button'); a.id = 'btn-elite'; a.textContent = 'AUTOPILOT: ELITE'; a.className = anchor.className;
      a.onclick = async () => { a.textContent = 'HEALING...'; await fetch('/api/heal', {method:'POST'}); a.textContent = 'AUTOPILOT: ELITE'; };
      anchor.parentElement.appendChild(a);
    }
    const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
    const run = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'RUN');
    if (inp && run && !inp.dataset.p04) {
      inp.dataset.p04 = '1';
      const box = document.createElement('div'); box.style.cssText = 'margin-top:5px;padding:5px;border:1px solid #00ffcc;color:#a8ffef;font:10px monospace;';
      box.textContent = '[8088 LLM READY]'; inp.parentElement.insertAdjacentElement('afterend', box);
      const go = async () => {
        if (!inp.value.trim()) return;
        box.textContent = '[8088...]';
        const d = await (await fetch('/api/ask', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({prompt:inp.value})})).json();
        box.textContent = d.ok ? '[' + d.model + '] ' + d.reply : '[ERR]';
      };
      run.addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    }
  }, 1200);
})();
