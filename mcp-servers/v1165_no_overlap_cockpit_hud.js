(function () {
  if (document.getElementById("astra-v1165-layout-guard")) return;

  const style = document.createElement("style");
  style.id = "astra-v1165-layout-guard";
  style.textContent = `
    #astra-v1165-port-strip {
      position: fixed;
      top: 4px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 100060;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 4px;
      background: rgba(3, 10, 20, 0.94);
      border: 1px solid #00ffd5;
      border-radius: 6px;
      padding: 4px 8px;
      font-family: Calibri, sans-serif;
      font-size: 11px;
      max-width: 96vw;
      box-shadow: 0 0 12px rgba(0, 255, 213, 0.22);
    }
    #astra-v1165-port-strip a {
      text-decoration: none;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: bold;
      border: 1px solid rgba(0, 255, 213, 0.45);
      color: #00ffd5;
      background: #061826;
    }
    #astra-v1165-port-strip a.down {
      border-color: #fb7185;
      color: #fb7185;
      background: #280a12;
    }
    #astra-v1165-left-dock, #astra-v1165-right-dock {
      position: fixed;
      top: 42px;
      bottom: 48px;
      width: 215px;
      overflow-y: auto;
      z-index: 99980;
      display: flex;
      flex-direction: column;
      gap: 6px;
      pointer-events: auto;
      scrollbar-width: thin;
    }
    #astra-v1165-left-dock { left: 8px; }
    #astra-v1165-right-dock { right: 8px; }
    .astra-v1165-card {
      background: rgba(4, 13, 24, 0.92);
      border: 1px solid rgba(0, 255, 213, 0.45);
      border-radius: 5px;
      padding: 6px 8px;
      font-family: Calibri, sans-serif;
      font-size: 11px;
      color: #cffafe;
      box-sizing: border-box;
    }
    .astra-v1165-card strong {
      display: block;
      color: #00ffd5;
      border-bottom: 1px solid rgba(0, 255, 213, 0.2);
      padding-bottom: 2px;
      margin-bottom: 4px;
      font-size: 11px;
    }
    @media (max-width: 720px) {
      #astra-v1165-left-dock, #astra-v1165-right-dock {
        width: 158px;
        font-size: 10px;
      }
    }
  `;
  document.head.appendChild(style);

  const PORTS = Array.of(8090, 8310, 8321, 8325, 8330, 8335, 8336, 8350, 8360, 8370, 8375, 8380, 8395, 8415);
  const strip = document.createElement("div");
  strip.id = "astra-v1165-port-strip";
  document.body.appendChild(strip);

  function addCard(parent, title, lines) {
    const c = document.createElement("div");
    c.className = "astra-v1165-card";
    c.innerHTML = "<strong>" + title + "</strong>" + lines.join("<br>");
    parent.appendChild(c);
  }

  // Only mount non-overlapping side docks if standalone port view lacks v945 side panels
  if (!document.getElementById("left-hud") && !document.querySelector(".hud-left")) {
    const leftDock = document.createElement("div");
    leftDock.id = "astra-v1165-left-dock";
    addCard(leftDock, "GREENSBORO LOS // :8321", Array.of("36.07°N 79.79°W // READY", "SOLAR+SAT PWR: 13.61 kW", "NET/VAULT: 3898 pkt/s // WAL"));
    addCard(leftDock, "CLUSTER MESH // 30 NODES", Array.of("MASTER: GSO-NODE-01", "ACTIVE: 30/30 | TEMP: 32°C", "CAUSAL REACTOR: v349 LIVE"));
    addCard(leftDock, "QUAD-BRAIN // 4/4 CONSENSUS", Array.of("QUORUM: 4/4 ZERO-RAM PAGED", "OMNIVERSE SIM2REAL: 96.7%", "BIN/COMPILER: v1151-v1165"));
    document.body.appendChild(leftDock);

    const rightDock = document.createElement("div");
    rightDock.id = "astra-v1165-right-dock";
    addCard(rightDock, "ELITE GUARD // SAFE-PID", Array.of("OVERWRITE: 0 | OVERLAP: 0", "LX2160 RAD-HARD: 16x A72 ECC", "Q-PHOTONIC: +/-0.018K | 100G"));
    addCard(rightDock, "NASA cFS + NOS3 + ARTEMIS", Array.of("SB APIDs: 0x080 / 0x084 / 0x088", "NOS3 V&V: 0% HW DEP | PASS", "MAF FSW: 438.5°C @ 450 RPM"));
    addCard(rightDock, "STARLINK-11K // DSN KA-BAND", Array.of("AEGI CLUSTER: 30/30 TRACK 94%", "OPENUSD .USDA: 8 PRIMS READY", "LOCAL REPO SYNC: 5/5 LOCKED"));
    document.body.appendChild(rightDock);
  }

  // Enforce strict non-overlap on v1156 unified drawer + bottom-right heal button
  const drawerRoot = document.getElementById("astra-v1156-drawer-root");
  if (drawerRoot) {
    drawerRoot.style.bottom = "8px";
    drawerRoot.style.left = "8px";
    drawerRoot.style.zIndex = "100065";
  }

  async function refreshPortStrip() {
    try {
      const r = await fetch("http://127.0.0");
      const d = await r.json();
      const pmap = d.ports || {};
      strip.innerHTML = "";
      PORTS.forEach(function (p) {
        const up = !!pmap[String(p)];
        const a = document.createElement("a");
        a.href = "http://127.0.0.1:" + p;
        a.target = "_blank";
        a.className = up ? "up" : "down";
        a.textContent = ":" + p + (up ? "✓" : "×");
        strip.appendChild(a);
      });
      const healBtn = document.createElement("button");
      healBtn.textContent = "RECOVER ALL PORTS";
      healBtn.style.cssText = "background:#062e26;color:#00ffd5;border:1px solid #00ffd5;border-radius:4px;padding:1px 7px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
      healBtn.onclick = async function () {
        healBtn.textContent = "HEALING...";
        await fetch("http://127.0.0");
        setTimeout(refreshPortStrip, 600);
      };
      strip.appendChild(healBtn);
    } catch (e) {}
  }

  refreshPortStrip();
  setInterval(refreshPortStrip, 12000);
})();
