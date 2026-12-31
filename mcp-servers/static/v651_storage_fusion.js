(function() {
  function boot651() {
    if (document.getElementById('astra-fusion-btn')) return true;
    const anchor = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!anchor || !anchor.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-fusion-btn';
    btn.textContent = 'FUSION SOVEREIGN';
    btn.style.cssText = 'background:#31102f;color:#f5d0fe;border:1px solid #d946ef;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    anchor.parentElement.appendChild(btn);

    btn.onclick = async () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      let st = { sovereignty: { build_seal_sha256: 'LOCAL' }, storage: '24PB HCI' };
      try { st = await (await fetch('/reports/storage_fusion_sovereign.json?t=' + Date.now())).json(); } catch (e) {}

      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #d946ef;color:#f5d0fe;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;white-space:pre-line;';
      box.textContent =
        'STORAGE FUSION HCI + SOVEREIGN AI AGENT GOVERNANCE (TAP TO CLOSE)\n\n' +
        '1. HYPERCONVERGED DATA SERVICE (COMPUTE + STORAGE + NETWORK):\n' +
        '   - Compute : ' + st.compute + '\n' +
        '   - Storage : ' + st.storage + ' (Global Data Platform + CQRS WAL)\n' +
        '   - Network : ' + st.network + '\n\n' +
        '2. SOVEREIGNTY ENHANCEMENTS FOR MODELS & CODE-BUILDING AGENTS:\n' +
        '   - Egress Guard   : ' + st.sovereignty.airgap_egress_lock + ' (Zero off-device push)\n' +
        '   - Agent Runtime  : ' + st.sovereignty.local_model_runtime + '\n' +
        '   - Deterministic Build Gate: AST + Syntax Check + SHA-256 Seal [' + st.sovereignty.build_seal_sha256 + ']';
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    };
    return true;
  }
  if (!boot651()) {
    const o = new MutationObserver(() => { if (boot651()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
