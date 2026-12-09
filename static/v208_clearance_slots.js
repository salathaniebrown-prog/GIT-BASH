(function () {
  if (window.__ASTRA_V208_ACTIVE) return;
  window.__ASTRA_V208_ACTIVE = true;

  let slot = 1;

  function segDist(ax, az, bx, bz, px, pz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  }

  function checkClearance() {
    const badge = document.getElementById("astra-v208-clr");
    if (!badge) return;
    const q = window.ASTRA_WP_QUEUE || Array.of();
    const tel = window.ASTRA_TELEMETRY || {};
    const hazards = Array.isArray(tel.obstacles) ? tel.obstacles.slice() : Array.of();
    if (tel.anomaly_alert || Number(tel.anomaly_score || 0) > 2.5) {
      hazards.push(tel.anomaly_pos || { x: 0, z: 0 });
    }

    let blocked = false;
    let px = 0;
    let pz = 0;
    q.forEach(function (wp) {
      hazards.forEach(function (h) {
        if (segDist(px, pz, wp.x || 0, wp.z || 0, h.x || 0, h.z || 0) < 0.75) {
          blocked = true;
        }
      });
      px = wp.x || 0;
      pz = wp.z || 0;
    });

    badge.textContent = blocked ? "CLEAR:BLOCKED" : "CLEAR:OK";
    badge.style.color = blocked ? "#ff2a55" : "#00ff99";
    badge.style.borderColor = blocked ? "#ff2a55" : "#00ff99";
  }

  async function slotIo(mode, btn) {
    const fn = "astra_mission_slot_" + slot + ".json";
    const q = window.ASTRA_WP_QUEUE = window.ASTRA_WP_QUEUE || Array.of();
    btn.textContent = mode === "save" ? "SAVING S" + slot : "LOAD S" + slot;
    try {
      if (mode === "save") {
        await fetch("http://localhost:8321/api/save?path=" + fn, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slot: slot, waypoints: q })
        });
      } else {
        const res = await fetch("http://localhost:8321/api/get?path=" + fn, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data.waypoints) ? data.waypoints : Array.of();
          q.length = 0;
          list.forEach(function (pt) { q.push(pt); });
          const clr = document.getElementById("astra-v203-clear");
          if (clr) clr.textContent = "CLEAR WP (" + q.length + ")";
        }
      }
    } catch (e) {}
    setTimeout(function () { btn.textContent = mode === "save" ? "SAVE S" + slot : "LOAD S" + slot; }, 900);
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v208-slot")) return;
    const css = "background:#102232;color:#7cf5ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const badge = document.createElement("span");
    badge.id = "astra-v208-clr";
    badge.textContent = "CLEAR:OK";
    badge.style.cssText = "border:1px solid #00ff99;color:#00ff99;border-radius:4px;padding:1px 5px;font-size:10px";

    const slotBtn = document.createElement("button");
    slotBtn.id = "astra-v208-slot";
    slotBtn.textContent = "SLOT 1";
    slotBtn.style.cssText = css;

    const sBtn = document.createElement("button");
    sBtn.textContent = "SAVE S1";
    sBtn.style.cssText = css;
    sBtn.onclick = function () { slotIo("save", sBtn); };

    const lBtn = document.createElement("button");
    lBtn.textContent = "LOAD S1";
    lBtn.style.cssText = css;
    lBtn.onclick = function () { slotIo("load", lBtn); };

    slotBtn.onclick = function () {
      slot = (slot % 3) + 1;
      slotBtn.textContent = "SLOT " + slot;
      sBtn.textContent = "SAVE S" + slot;
      lBtn.textContent = "LOAD S" + slot;
    };

    bar.appendChild(badge);
    bar.appendChild(slotBtn);
    bar.appendChild(sBtn);
    bar.appendChild(lBtn);
  }

  setInterval(checkClearance, 500);
  setInterval(attachUi, 800);
})();
