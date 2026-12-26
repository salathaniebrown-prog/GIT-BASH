(function () {
  if (document.getElementById("astra-v1156-drawer-root")) return;

  const KEY = "astra_v1156_drawer_open";
  const IDS = Array.of(
    "astra-v1151-chronicle-bar",
    "astra-v1152-anatomy-bar",
    "astra-v1153-drill-bar",
    "astra-v1154-compiler-bar",
    "astra-v1155-expr-bar"
  );

  const root = document.createElement("div");
  root.id = "astra-v1156-drawer-root";
  root.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:100050;font-family:Calibri,sans-serif;";

  const toggle = document.createElement("button");
  toggle.id = "astra-v1156-drawer-toggle";
  toggle.style.cssText = "background:rgba(6,16,28,0.96);color:#00ffd5;border:1px solid #00ffd5;border-radius:6px;padding:5px 10px;font-family:Calibri,sans-serif;font-size:12px;font-weight:bold;cursor:pointer;box-shadow:0 0 10px rgba(0,255,213,0.28);";

  const drawer = document.createElement("div");
  drawer.id = "astra-v1156-drawer-body";
  drawer.style.cssText = "display:none;margin-bottom:6px;width:min(94vw,680px);max-height:56vh;overflow-y:auto;background:rgba(4,10,20,0.97);border:1px solid #00ffd5;border-radius:8px;padding:8px;box-shadow:0 6px 24px rgba(0,0,0,0.75);display:flex;flex-direction:column;gap:6px;";

  const hdr = document.createElement("div");
  hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,255,213,0.25);padding-bottom:4px;color:#00ffd5;font-size:12px;font-weight:bold;";
  hdr.innerHTML = "<span>UNIFIED BINARY / ELF / PE / COMPILER / WASM LAB (v1151–v1156)</span><span style='color:#94a3b8;font-size:11px;'>:8335 ACTIVE</span>";
  drawer.appendChild(hdr);

  function adoptBars() {
    let adopted = 0;
    IDS.forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.parentElement !== drawer) {
        el.style.position = "static";
        el.style.left = "auto";
        el.style.right = "auto";
        el.style.bottom = "auto";
        el.style.width = "100%";
        el.style.boxSizing = "border-box";
        drawer.appendChild(el);
        adopted++;
      }
    });
    return adopted;
  }

  function setOpen(open) {
    adoptBars();
    drawer.style.display = open ? "flex" : "none";
    toggle.textContent = open ? "BIN/COMPILER LAB ▼" : "BIN/COMPILER LAB ▲";
    try { localStorage.setItem(KEY, open ? "1" : "0"); } catch (e) {}
  }

  toggle.onclick = function () {
    const isOpen = drawer.style.display !== "none";
    setOpen(!isOpen);
  };

  root.appendChild(drawer);
  root.appendChild(toggle);
  document.body.appendChild(root);

  let saved = false;
  try { saved = localStorage.getItem(KEY) === "1"; } catch (e) {}
  setOpen(saved);

  let tries = 0;
  const timer = setInterval(function () {
    adoptBars();
    if (++tries > 15) clearInterval(timer);
  }, 500);
})();
