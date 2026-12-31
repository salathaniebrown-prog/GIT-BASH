(function() {
  function boot639() {
    if (document.getElementById('astra-v639-btn')) return true;
    const docs = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!docs || !docs.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-v639-btn';
    btn.textContent = 'NEURAL 4-CHIP';
    btn.style.cssText = 'background:#1e1b4b;color:#c4b5fd;border:1px solid #8b5cf6;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    docs.parentElement.appendChild(btn);

    btn.onclick = () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #8b5cf6;color:#e2e8f0;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;white-space:pre-line;';
      box.textContent =
        'HETEROGENEOUS AI SUPERCOMPUTING PLATFORM (TAP TO CLOSE)\n\n' +
        '1. ENTERPRISE RACKS: Tempered Glass Doors | Addressable Cyan/Amber LED Telemetry Strips\n' +
        '2. FOUR NEURAL CHIPS:\n' +
        '   - CPU (Control/Orchestration): Dynamic Compiler IR & Graph Scheduling\n' +
        '   - GPU (16x H100 SXM): Dense FP8 Training, Molecular Sim & Diffusion\n' +
        '   - AI ASIC (Systolic Tensor): High-Throughput Market Graph & LLM Inference\n' +
        '   - NEUROMORPHIC (Spiking SNN): Ultra-Low-Power Edge & Sensory Inference\n' +
        '3. HYBRID BENCHMARK & ENERGY GOVERNANCE:\n' +
        '   - Dynamic Compiler Dispatch: Routes subgraphs by latency/sparsity\n' +
        '   - Peak Efficiency: 48.6 GFLOPS/W (Hybrid) | Neuromorphic Edge: < 15W/node\n' +
        '   - Energy & ROI Governance: Solar + 90s Diesel Cutover | +3.4x Perf/TCO';
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    };

    const rackHud = document.createElement('div');
    rackHud.style.cssText = 'position:fixed;top:154px;left:12px;right:12px;background:rgba(15,23,42,0.85);border:1px solid #8b5cf6;box-shadow:0 0 12px rgba(139,92,246,0.35);padding:4px 8px;color:#ddd6fe;font:10px monospace;pointer-events:none;z-index:50;';
    rackHud.textContent = 'RACKS: GLASS DOORS + LED TELEMETRY | 4-CHIP: CPU + GPU + AI ASIC + NEUROMORPHIC | 48.6 GFLOPS/W';
    document.body.appendChild(rackHud);
    return true;
  }
  if (!boot639()) {
    const o = new MutationObserver(() => { if (boot639()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
