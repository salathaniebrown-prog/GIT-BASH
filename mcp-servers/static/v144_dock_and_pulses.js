(function () {
  if (window.__ASTRA_V144_ACTIVE) return;
  window.__ASTRA_V144_ACTIVE = true;

  function addCollapseAndPosition() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    const aos = document.getElementById("astra-v143-aos-card");

    if (rpc && !rpc.dataset.v144Docked) {
      rpc.dataset.v144Docked = "1";
      rpc.style.cssText = "position:fixed;top:44px;left:50%;transform:translateX(-50%);width:min(90vw,410px);z-index:10001;background:rgba(4,12,22,0.92);border:1px solid #00ffa6;color:#c9ffea;font:10px monospace;padding:5px 9px;border-radius:6px;";
      const hSpan = rpc.querySelector("span");
      const outEl = document.getElementById("astra-v140-out");
      if (hSpan && outEl) {
        const minBtn = document.createElement("button");
        minBtn.textContent = "–";
        minBtn.style.cssText = "background:#082436;color:#fff;border:1px solid #00ffa6;font:9px monospace;padding:1px 5px;margin-left:3px;";
        minBtn.addEventListener("click", function () {
          const hidden = outEl.style.display === "none";
          outEl.style.display = hidden ? "block" : "none";
          minBtn.textContent = hidden ? "–" : "+";
        });
        hSpan.appendChild(minBtn);
      }
    }

    if (aos && !aos.dataset.v144Docked) {
      aos.dataset.v144Docked = "1";
      aos.style.cssText = "position:fixed;top:148px;left:50%;transform:translateX(-50%);width:min(90vw,410px);z-index:10000;background:rgba(4,12,24,0.88);border:1px solid #00e5ff;color:#bff8ff;font:10px monospace;padding:5px 9px;border-radius:6px;";
      const head = aos.querySelector("div");
      const body = document.getElementById("v143-aos-body");
      if (head && body) {
        const minAos = document.createElement("button");
        minAos.textContent = "–";
        minAos.style.cssText = "background:#082436;color:#fff;border:1px solid #00e5ff;font:9px monospace;padding:1px 5px;margin-left:4px;";
        minAos.addEventListener("click", function () {
          const hidden = body.style.display === "none";
          body.style.display = hidden ? "block" : "none";
          minAos.textContent = hidden ? "–" : "+";
        });
        head.appendChild(minAos);
      }
    }
  }

  let pulseDot = null;
  function animateEthernetPulse() {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || !window.THREE) return;
    if (!pulseDot) {
      const g = new window.THREE.SphereGeometry(0.11, 10, 10);
      const m = new window.THREE.MeshBasicMaterial({ color: 0x00ffaa });
      pulseDot = new window.THREE.Mesh(g, m);
      pulseDot.name = "aos_eth_packet_pulse";
      sc.add(pulseDot);
    }
    const waypoints = Array.of(
      Array.of(0, 1.8, 0),
      Array.of(-2.4, 0.4, 1.6),
      Array.of(2.4, 0.4, 1.6),
      Array.of(2.0, -1.1, -1.9),
      Array.of(-2.0, -1.1, -1.9)
    );
    const t = (Date.now() * 0.0018) % waypoints.length;
    const idx = Math.floor(t);
    const frac = t - idx;
    const a = waypoints.at(idx);
    const b = waypoints.at((idx + 1) % waypoints.length);
    pulseDot.position.set(
      a.at(0) + (b.at(0) - a.at(0)) * frac,
      a.at(1) + (b.at(1) - a.at(1)) * frac,
      a.at(2) + (b.at(2) - a.at(2)) * frac
    );
  }

  async function syncThroughputReadout() {
    try {
      const res = await fetch("http://localhost:8321/api/aos_backhaul");
      const d = await res.json();
      const spans = Array.from(document.querySelectorAll("div, span"));
      for (let i = 0; i < spans.length; i++) {
        const el = spans.at(i);
        if (el && el.children.length === 0 && (el.textContent || "").includes("pkt/s (OS)")) {
          el.textContent = d.cadu_frames_sec + " CADU/s (" + d.backhaul_gbps + " Gbps)";
        }
      }
    } catch (e) {}
  }

  setInterval(addCollapseAndPosition, 700);
  setInterval(animateEthernetPulse, 50);
  setInterval(syncThroughputReadout, 2000);
  addCollapseAndPosition();
})();
