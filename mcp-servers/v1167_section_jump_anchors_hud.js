(function () {
  if (document.getElementById("astra-v1167-jump-bar")) return;

  const ANCHORS = Array.of(
    ["[GLOBE]", null],
    ["[PORTS]", "astra-v1165-port-strip"],
    ["[BINARY]", "astra-v1152-anatomy-bar"],
    ["[ORBITAL]", "astra-v1158-orbital-bar"],
    ["[cFS/DEV]", "astra-v1160-sb-bar"],
    ["[NOS3/MAF]", "astra-v1162-nos3-bar"]
  );

  function mountAnchors() {
    const hdr = document.getElementById("astra-v1166-cmd-header");
    if (!hdr || document.getElementById("astra-v1167-jump-bar")) return !!hdr;

    const grp = document.createElement("span");
    grp.id = "astra-v1167-jump-bar";
    grp.style.cssText = "display:inline-flex;flex-wrap:wrap;gap:4px;margin-left:4px;";

    ANCHORS.forEach(function (pair) {
      const b = document.createElement("button");
      b.textContent = pair[0];
      b.style.cssText = "background:#140d28;color:#c084fc;border:1px solid #a855f7;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
      b.onclick = function () {
        if (!pair[1]) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        const el = document.getElementById(pair[1]);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      grp.appendChild(b);
    });

    hdr.appendChild(grp);
    return true;
  }

  let tries = 0;
  const iv = setInterval(function () {
    if (mountAnchors() || ++tries > 20) clearInterval(iv);
  }, 400);
})();
