(function () {
  if (window.__ASTRA_V150_ACTIVE) return;
  window.__ASTRA_V150_ACTIVE = true;

  function syncSmartStack() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    const aos = document.getElementById("astra-v143-aos-card");
    if (rpc && aos) {
      const r = rpc.getBoundingClientRect();
      if (r.height > 20) {
        aos.style.top = Math.round(r.bottom + 6) + "px";
      }
    }
  }

  async function patchThroughputText() {
    try {
      const res = await fetch("http://localhost:8321/api/aos_backhaul");
      const d = await res.json();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.includes("pkt/s (OS)")) {
          node.nodeValue = d.cadu_frames_sec + " CADU/s (" + d.backhaul_gbps + " Gbps)";
        }
      }
    } catch (e) {}
  }

  setInterval(syncSmartStack, 250);
  setInterval(patchThroughputText, 2200);
  syncSmartStack();
})();
