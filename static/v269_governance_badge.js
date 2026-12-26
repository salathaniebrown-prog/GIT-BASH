(function () {
  Array.of("astra-gov-badge", "astra-gov-drawer").forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const badge = document.createElement("div");
  badge.id = "astra-gov-badge";
  badge.style.cssText = Array.of(
    "position:fixed", "top:10px", "right:12px", "z-index:10000",
    "background:rgba(5,10,16,0.95)", "border:1px solid #00ff9d",
    "color:#00ff9d", "font-family:monospace", "font-size:11px",
    "padding:5px 9px", "border-radius:4px", "cursor:pointer", "user-select:none",
    "box-shadow:0 0 10px rgba(0,255,157,0.22)"
  ).join(";");
  badge.textContent = "GOV: GOV-V261.1 [DRAWER]";
  document.body.appendChild(badge);

  const drawer = document.createElement("div");
  drawer.id = "astra-gov-drawer";
  drawer.style.cssText = Array.of(
    "position:fixed", "top:40px", "right:12px", "width:340px", "max-height:330px",
    "overflow-y:auto", "z-index:9999", "display:none", "background:rgba(4,8,14,0.97)",
    "border:1px solid #00ff9d", "color:#d8f8ff", "font-family:monospace",
    "font-size:10px", "padding:8px", "border-radius:4px",
    "box-shadow:0 6px 20px rgba(0,0,0,0.85)"
  ).join(";");
  document.body.appendChild(drawer);

  let activeTab = "LEDGER";

  async function runCtrl(query) {
    const r = await fetch("http://localhost:8321/api/governance_control?" + query, { cache: "no-store" });
    return await r.json();
  }

  async function renderDrawer() {
    try {
      const ctrlData = await runCtrl("action=status");
      const pol = ctrlData.policy || {};
      const floor = pol.ram_floor_mb || 450;
      const avail = ctrlData.avail_mb || 0;
      const ramColor = avail < floor ? "#ff3b5c" : "#00ff9d";

      const navHtml = "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #163244;padding-bottom:6px;margin-bottom:6px'>" +
        "<div>" + Array.of("LEDGER", "HASHES", "CONTROLS").map(function (t) {
          const on = activeTab === t;
          return "<button data-gtab='" + t + "' style='background:" + (on ? "#00ff9d" : "#071824") +
            ";color:" + (on ? "#02060c" : "#7fd8ff") +
            ";border:1px solid #00ff9d;font-family:monospace;font-size:9px;padding:2px 6px;margin-right:4px;cursor:pointer'>" + t + "</button>";
        }).join("") + "</div>" +
        "<span style='color:" + ramColor + "'>AVAIL:" + avail + "MB</span></div>";

      let bodyHtml = "";
      if (activeTab === "LEDGER") {
        const lRes = await fetch("http://localhost:8321/api/governance_ledger", { cache: "no-store" });
        const lData = await lRes.json();
        const events = (lData.events || Array.of()).slice(0, 10);
        bodyHtml = events.map(function (ev) {
          const dt = new Date((ev.ts || 0) * 1000).toTimeString().slice(0, 8);
          return "<div style='border-bottom:1px solid #10202b;padding:4px 0'>" +
            "<span style='color:#00ff9d'>[" + dt + "] " + (ev.status || "OK") + "</span> <b>" + (ev.action || "") + "</b><br>" +
            "<span style='color:#7fd8ff'>Target:</span> " + (ev.target || "-") + "<br>" +
            "<span style='color:#6c8899'>SHA256: " + (ev.hash || "").slice(0, 16) + "...</span></div>";
        }).join("") || "<div>No ledger records yet.</div>";
      } else if (activeTab === "HASHES") {
        const hRes = await fetch("http://localhost:8321/api/governance_hashes", { cache: "no-store" });
        const hData = await hRes.json();
        const hashes = hData.hashes || {};
        const keys = Object.keys(hashes).reverse();
        bodyHtml = "<div style='color:#00f0ff;margin-bottom:4px'><b>SEALED MODULE MANIFEST (" + keys.length + "):</b></div>" +
          keys.map(function (k) {
            return "<div style='border-bottom:1px solid #0d1b24;padding:2px 0'>" + k + ": <span style='color:#00ff9d'>" + hashes[k] + "</span></div>";
          }).join("");
      } else {
        bodyHtml = Array.of(
          "<div style='margin-bottom:6px'><b>ACTIVE POLICY:</b> " + (pol.version || "GOV-V261.1") + " | MAX PM2: " + (pol.max_pm2_procs || 4) + "</div>",
          "<div style='margin-bottom:8px'><b>RAM FLOOR GUARD:</b> <span style='color:#00f0ff'>" + floor + " MB</span> (Live Free: <span style='color:" + ramColor + "'>" + avail + " MB</span>)</div>",
          "<div style='display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px'>",
          "<button id='gov-flr-400' style='background:#06283d;color:#7fd8ff;border:1px solid #00d8ff;font-size:9px;padding:3px 6px;cursor:pointer'>FLOOR 400MB</button>",
          "<button id='gov-flr-450' style='background:#06283d;color:#00ff9d;border:1px solid #00ff9d;font-size:9px;padding:3px 6px;cursor:pointer'>FLOOR 450MB</button>",
          "<button id='gov-flr-550' style='background:#06283d;color:#ffbe0b;border:1px solid #ffbe0b;font-size:9px;padding:3px 6px;cursor:pointer'>FLOOR 550MB</button>",
          "</div>",
          "<div style='display:flex;gap:6px'>",
          "<button id='gov-seal-now' style='background:#063d28;color:#00ff9d;border:1px solid #00ff9d;font-size:9px;padding:4px 8px;cursor:pointer'>RE-SEAL SHA-256</button>",
          "<button id='gov-eco-lock' style='background:#06283d;color:#00f0ff;border:1px solid #00f0ff;font-size:9px;padding:4px 8px;cursor:pointer'>LOCK 1x DPR / 24FPS</button>",
          "</div>"
        ).join("");
      }

      drawer.innerHTML = navHtml + bodyHtml;

      Array.of.apply(null, drawer.querySelectorAll("button[data-gtab]")).forEach(function (b) {
        b.onclick = function () {
          activeTab = b.getAttribute("data-gtab");
          renderDrawer();
        };
      });

      const b400 = document.getElementById("gov-flr-400");
      const b450 = document.getElementById("gov-flr-450");
      const b550 = document.getElementById("gov-flr-550");
      const bSeal = document.getElementById("gov-seal-now");
      const bEco = document.getElementById("gov-eco-lock");

      if (b400) b400.onclick = async function () { await runCtrl("action=floor&mb=400"); renderDrawer(); };
      if (b450) b450.onclick = async function () { await runCtrl("action=floor&mb=450"); renderDrawer(); };
      if (b550) b550.onclick = async function () { await runCtrl("action=floor&mb=550"); renderDrawer(); };
      if (bSeal) bSeal.onclick = async function () {
        bSeal.textContent = "SEALING...";
        await runCtrl("action=seal");
        activeTab = "LEDGER";
        renderDrawer();
      };
      if (bEco) bEco.onclick = function () {
        window.devicePixelRatio = 1;
        bEco.textContent = "1x DPR LOCKED";
      };
    } catch (e) {
      drawer.innerHTML = "<div style='color:#ff3b5c'>Governance controller reconnecting...</div>";
    }
  }

  badge.addEventListener("click", function () {
    const show = drawer.style.display !== "block";
    drawer.style.display = show ? "block" : "none";
    if (show) renderDrawer();
  });
})();
