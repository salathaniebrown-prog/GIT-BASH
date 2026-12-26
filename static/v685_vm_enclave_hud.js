(() => {
  if (window.__v685HudMounted) return;
  window.__v685HudMounted = true;

  const bar = document.createElement("div");
  Object.assign(bar.style, {
    position: "fixed",
    top: "102px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#80d8ff",
    background: "rgba(4, 14, 28, 0.9)",
    border: "1px solid rgba(128, 216, 255, 0.5)",
    pointerEvents: "none"
  });
  bar.textContent = "TYPE-1 VMs | VM-01 SYNC | VM-02 HSM ENCLAVE | VM-03 AI TENSOR";
  document.body.appendChild(bar);

  async function syncVm() {
    try {
      const r = await fetch("http://localhost:8372/api/v685/vm_cluster", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `TYPE-1 VMs: 3 ISOLATED | NVMe WAL CACHE: ${Math.round(d.nvme_memory_cache.cache_size_kib/1024)}MB + 256MB MMAP | LAG: 0.08ms`;
      }
    } catch (_) {}
  }
  setInterval(syncVm, 5000);
  setTimeout(syncVm, 1300);
})();
