(function () {
  if (document.getElementById("astra-v1166-cmd-header")) return;
  const MODE_KEY = "astra_v1166_scroll_mode";

  const css = document.createElement("style");
  css.textContent = `
    html.astra-v1166-scroll, html.astra-v1166-scroll body { overflow-y:auto !important; overflow-x:hidden !important; height:auto !important; min-height:100vh !important; }
    html.astra-v1166-scroll canvas { position:fixed !important; inset:0 !important; width:100vw !important; height:100vh !important; z-index:0 !important; }
    #astra-v1166-cmd-header { position:sticky; top:0; z-index:100080; background:rgba(3,10,20,0.96); border-bottom:1px solid #00ffd5; padding:6px 10px; font-family:Calibri,sans-serif; font-size:12px; color:#e0f2fe; display:flex; flex-wrap:wrap; align-items:center; gap:5px; }
    #astra-v1166-cmd-input { background:#061826; color:#00ffd5; border:1px solid #00ffd5; border-radius:4px; padding:3px 7px; font-family:monospace; font-size:12px; min-width:140px; flex:1; }
    .astra-v1166-pill { background:#071e30; color:#38bdf8; border:1px solid rgba(56,189,248,0.55); border-radius:4px; padding:2px 6px; font-family:Calibri,sans-serif; font-size:11px; font-weight:bold; cursor:pointer; }
    #astra-v1166-hero { height:50vh; pointer-events:none; display:flex; align-items:flex-end; justify-content:center; padding-bottom:8px; }
    #astra-v1166-deck { position:relative; z-index:100070; max-width:1280px; margin:0 auto; padding:10px 10px 60px 10px; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:10px; background:linear-gradient(180deg,rgba(2,6,14,0.3) 0%,rgba(2,6,14,0.95) 120px); }
    .astra-v1166-item { position:static !important; inset:auto !important; transform:none !important; width:100% !important; max-width:100% !important; max-height:none !important; overflow:visible !important; margin:0 !important; }
  `;
  document.head.appendChild(css);

  const header = document.createElement("div");
  header.id = "astra-v1166-cmd-header";
  header.innerHTML = "<strong style='color:#00ffd5;'>CMD&gt;</strong>";

  const inp = document.createElement("input");
  inp.id = "astra-v1166-cmd-input";
  inp.placeholder = "NOS3, CFS, WASM, ELF, PE, DEVBOARD, USD, HEAL, 8321...";

  const status = document.createElement("span");
  status.style.cssText = "color:#38bdf8;font-size:11px;";
  status.textContent = "STROLL DECK READY";

  const hero = document.createElement("div");
  hero.id = "astra-v1166-hero";
  const hint = document.createElement("button");
  hint.textContent = "SCROLL DOWN FOR ALL SUBSYSTEMS ▼";
  hint.style.cssText = "pointer-events:auto;background:rgba(4,14,26,0.9);border:1px solid #00ffd5;color:#00ffd5;border-radius:999px;padding:4px 12px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
  hint.onclick = function () { deck.scrollIntoView({ behavior: "smooth" }); };
  hero.appendChild(hint);

  const deck = document.createElement("div");
  deck.id = "astra-v1166-deck";

  const ROUTES = {
    ELF: ["http://127.0.0", "astra-v1152-anatomy-bar"],
    PNG: ["http://127.0.0", "astra-v1153-drill-bar"],
    PE: ["http://127.0.0", "astra-v1154-compiler-bar"],
    WASM: ["http://127.0.0", "astra-v1155-expr-bar"],
    ORBITAL: ["http://127.0.0", "astra-v1158-orbital-bar"],
    CFS: ["http://127.0.0", "astra-v1160-sb-bar"],
    DEVBOARD: ["http://127.0.0", "astra-v1161-devboard-bar"],
    NOS3: ["http://127.0.0", "astra-v1162-nos3-bar"],
    USD: ["http://127.0.0", "astra-v1156-drawer-body"],
    HEAL: ["http://127.0.0", "astra-v1165-port-strip"]
  };

  async function runCmd(raw) {
    const q = (raw || inp.value || "").trim().toUpperCase();
    if (!q) return;
    if (/^\d{4}$/.test(q)) { window.open("http://127.0.0.1:" + q, "_blank"); return; }
    const k = Object.keys(ROUTES).find(function (x) { return q.indexOf(x) !== -1; });
    if (!k) { status.textContent = "UNKNOWN: " + q; return; }
    const el = document.getElementById(ROUTES[k][1]);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    status.textContent = "RUN " + k + "...";
    try {
      const r = await fetch(ROUTES[k][0]);
      const d = await r.json();
      status.textContent = k + " OK (" + (d.version || "LIVE") + ")";
    } catch (e) { status.textContent = k + " ERR"; }
  }

  const execBtn = document.createElement("button");
  execBtn.textContent = "EXEC";
  execBtn.style.cssText = "background:#062e26;color:#00ffd5;border:1px solid #00ffd5;border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
  execBtn.onclick = function () { runCmd(inp.value); };
  inp.addEventListener("keydown", function (e) { if (e.key === "Enter") runCmd(inp.value); });

  header.appendChild(inp);
  header.appendChild(execBtn);

  Array.of("NOS3", "CFS", "DEVBOARD", "WASM", "ELF", "PE", "USD", "HEAL").forEach(function (t) {
    const b = document.createElement("button");
    b.className = "astra-v1166-pill";
    b.textContent = t;
    b.onclick = function () { inp.value = t; runCmd(t); };
    header.appendChild(b);
  });

  const IDS = Array.of(
    "astra-v1165-port-strip", "astra-v1165-left-dock", "astra-v1165-right-dock",
    "astra-v1156-drawer-root", "astra-v1151-chronicle-bar", "astra-v1152-anatomy-bar",
    "astra-v1153-drill-bar", "astra-v1154-compiler-bar", "astra-v1155-expr-bar",
    "astra-v1158-orbital-bar", "astra-v1159-cfs-bar", "astra-v1160-sb-bar",
    "astra-v1161-devboard-bar", "astra-v1162-nos3-bar"
  );

  function collectDeck() {
    IDS.forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.parentElement !== deck) {
        el.classList.add("astra-v1166-item");
        deck.appendChild(el);
      }
    });
    const db = document.getElementById("astra-v1156-drawer-body");
    if (db) { db.style.display = "flex"; db.style.width = "100%"; db.style.maxHeight = "none"; }
  }

  document.documentElement.classList.add("astra-v1166-scroll");
  document.body.insertBefore(header, document.body.firstChild);
  document.body.appendChild(hero);
  document.body.appendChild(deck);
  collectDeck();

  let n = 0;
  const iv = setInterval(function () { collectDeck(); if (++n > 20) clearInterval(iv); }, 500);
})();
