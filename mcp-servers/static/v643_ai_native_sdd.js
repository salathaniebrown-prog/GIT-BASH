(function() {
  function boot643() {
    if (document.getElementById('astra-sdd-btn')) return true;
    const docs = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!docs || !docs.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-sdd-btn';
    btn.textContent = 'AI-NATIVE SDD';
    btn.style.cssText = 'background:#064e3b;color:#a7f3d0;border:1px solid #34d399;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    docs.parentElement.appendChild(btn);

    btn.onclick = async () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      let idx = { py_files: 0, ast_symbols: 0, sample: [] };
      try { idx = await (await fetch('/reports/ast_sdd_index.json?t=' + Date.now())).json(); } catch (e) {}

      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #34d399;color:#e2e8f0;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;';

      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;';
      const title = document.createElement('strong');
      title.style.color = '#34d399';
      title.textContent = 'AI-NATIVE SDD // AST ORCHESTRATOR';

      const actions = document.createElement('div');
      const reindex = document.createElement('button');
      reindex.textContent = 'RE-INDEX AST';
      reindex.style.cssText = 'background:#065f46;color:#ecfdf5;border:1px solid #34d399;padding:2px 8px;font:600 10px monospace;margin-right:4px;';
      reindex.onclick = () => {
        const input = document.querySelector('input[type="text"], #cmd-input, input');
        const runBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'RUN');
        if (input) input.value = 'python3 ~/projects/GIT-BASH/scripts/ast_sdd_orchestrator.py';
        box.remove();
        if (runBtn) runBtn.click();
      };

      const cls = document.createElement('button');
      cls.textContent = 'CLOSE';
      cls.style.cssText = 'background:#7f1d1d;color:#fecaca;border:none;padding:2px 8px;font:600 10px monospace;';
      cls.onclick = () => box.remove();
      actions.append(reindex, cls);
      bar.append(title, actions);

      const body = document.createElement('pre');
      body.style.cssText = 'white-space:pre-wrap;margin:0;color:#e2e8f0;';
      const topSymbols = idx.sample.slice(0, 14).map(s => '  - [' + s.type + '] ' + s.name + ' (' + s.file + ':' + s.line + ')').join('\n');
      body.textContent =
        '1. SPEC-DRIVEN AGENTIC EXECUTION (SDD):\n' +
        '   - High-level architectural specs -> deterministic AST-verified code diffs\n' +
        '   - Closed-loop syntax validation (node --check / py_compile) + local Git VCS\n\n' +
        '2. AST-LEVEL CONTEXT ENGINEERING (LIVE INDEX):\n' +
        '   - Python Files: ' + idx.py_files + ' | AST Symbols: ' + idx.ast_symbols + '\n' +
        (topSymbols || '   - Tap RE-INDEX AST above to scan ~/projects/GIT-BASH') + '\n\n' +
        '3. MULTI-AGENT & DOMAIN-SPECIFIC LANGUAGE MODELS (DSL):\n' +
        '   - Architect Agent -> AST Patcher -> Build-Loop Verifier -> USDA Twin Sync\n' +
        '   - Execution Plane: Local Termux + :8321 Cockpit + :8330 Vault Ledger';

      box.append(bar, body);
      document.body.appendChild(box);
    };
    return true;
  }
  if (!boot643()) {
    const o = new MutationObserver(() => { if (boot643()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
