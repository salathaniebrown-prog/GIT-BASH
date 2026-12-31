(function() {
  function boot652() {
    if (document.getElementById('astra-vgpu-btn')) return true;
    const anchor = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'EXPORT.Z16');
    if (!anchor || !anchor.parentElement) return false;

    const btn = document.createElement('button');
    btn.id = 'astra-vgpu-btn';
    btn.textContent = 'vGPU / SR-IOV';
    btn.style.cssText = 'background:#0c2d48;color:#7dd3fc;border:1px solid #0ea5e9;padding:4px 8px;font:600 10px monospace;margin-left:4px;';
    anchor.parentElement.appendChild(btn);

    btn.onclick = async () => {
      const old = document.getElementById('astra-modal');
      if (old) return old.remove();
      let d = { kernel_flags: 'iommu=pt vfio-pci', partitioning_modes: [] };
      try { d = await (await fetch('/reports/vgpu_passthrough_state.json?t=' + Date.now())).json(); } catch (e) {}

      const box = document.createElement('div');
      box.id = 'astra-modal';
      box.style.cssText = 'position:fixed;inset:42px 12px 46px 12px;background:#050b14;border:1px solid #0ea5e9;color:#e0f2fe;font:11px monospace;z-index:9999;padding:12px;overflow-y:auto;';

      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;';
      const title = document.createElement('strong');
      title.style.color = '#7dd3fc';
      title.textContent = 'PROXMOX VE / ESXi vGPU PROFILE SELECTOR';
      const cls = document.createElement('button');
      cls.textContent = 'CLOSE';
      cls.style.cssText = 'background:#7f1d1d;color:#fecaca;border:none;padding:2px 8px;font:600 10px monospace;';
      cls.onclick = () => box.remove();
      bar.append(title, cls);

      const profRow = document.createElement('div');
      profRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;';
      ['H100-10C', 'H100-20C', 'H100-40C', 'VFIO-1TO1'].forEach(p => {
        const pb = document.createElement('button');
        pb.textContent = p;
        pb.style.cssText = 'background:#0369a1;color:#f0f9ff;border:1px solid #38bdf8;padding:4px 10px;font:600 10px monospace;';
        pb.onclick = () => {
          const input = document.querySelector('input[type="text"], #cmd-input, input');
          const runBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'RUN');
          if (input) input.value = 'python3 ~/projects/GIT-BASH/scripts/gen_vfio_sriov_host.py ' + p + ' && cat ~/projects/GIT-BASH/reports/vfio_sriov_host.conf';
          box.remove();
          if (runBtn) runBtn.click();
        };
        profRow.appendChild(pb);
      });

      const body = document.createElement('pre');
      body.style.cssText = 'white-space:pre-wrap;margin:0;color:#e0f2fe;';
      const modes = d.partitioning_modes.map(m => '  * ' + m.mode + '\n    Isolation: ' + m.isolation + ' | Perf: ' + m.perf + ' | Workload: ' + m.use).join('\n\n');
      body.textContent =
        'TAP A PROFILE ABOVE TO GENERATE HOST VFIO / SR-IOV / vGPU CONFIG:\n' +
        '  - H100-10C  : 8 VFs/GPU (10GB HBM3) -> Multi-Tenant 3D VDI & CAD\n' +
        '  - H100-20C  : 4 VFs/GPU (20GB HBM3) -> AI Image Processing & Render\n' +
        '  - H100-40C  : 2 VFs/GPU (40GB HBM3) -> Heavy UE5 Raytracing & LLM\n' +
        '  - VFIO-1TO1 : Direct PCIe (80GB HBM3) -> Native Bare-Metal Performance\n\n' +
        'ARCHITECTURE MODES:\n' + modes;

      box.append(bar, profRow, body);
      document.body.appendChild(box);
    };
    return true;
  }
  if (!boot652()) {
    const o = new MutationObserver(() => { if (boot652()) o.disconnect(); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
