(function () {
  if (document.getElementById("astra-v1168-scan-badge")) return;

  const PORTS = Array.of(8090, 8310, 8321, 8325, 8330, 8335, 8336, 8350, 8360, 8370, 8375, 8380, 8395, 8415);

  function ensureMetaBadge(strip) {
    let meta = document.getElementById("astra-v1168-scan-badge");
    if (!meta) {
      meta = document.createElement("span");
      meta.id = "astra-v1168-scan-badge";
      meta.style.cssText = "color:#38bdf8;font-size:11px;font-weight:bold;padding:2px 6px;border:1px solid rgba(56,189,248,0.45);border-radius:4px;background:#051524;";
      strip.appendChild(meta);
    }
    return meta;
  }

  async function silentPollPorts() {
    const strip = document.getElementById("astra-v1165-port-strip");
    if (!strip) return;
    try {
      const r = await fetch("http://127.0.0", { cache: "no-store" });
      const d = await r.json();
      const pmap = d.ports || {};
      let upCount = 0;

      PORTS.forEach(function (p) {
        const up = !!pmap[String(p)];
        if (up) upCount++;
        let link = strip.querySelector('a[data-astra-port="' + p + '"]');
        if (!link) {
          link = Array.from(strip.querySelectorAll("a")).find(function (a) {
            return (a.textContent || "").indexOf(":" + p) === 0;
          });
          if (link) link.setAttribute("data-astra-port", String(p));
        }
        if (link) {
          link.className = up ? "up" : "down";
          link.textContent = ":" + p + (up ? "✓" : "×");
          link.style.borderColor = up ? "rgba(0,255,213,0.55)" : "#fb7185";
          link.style.color = up ? "#00ffd5" : "#fb7185";
          link.style.background = up ? "#061826" : "#280a12";
        }
      });

      const meta = ensureMetaBadge(strip);
      const now = new Date().toTimeString().slice(0, 8);
      meta.textContent = "LIVE " + upCount + "/" + PORTS.length + " UP (" + now + ")";
    } catch (e) {
      const meta = ensureMetaBadge(strip);
      meta.textContent = "POLL RETRY (:8335)";
    }
  }

  let waitTries = 0;
  const boot = setInterval(function () {
    if (document.getElementById("astra-v1165-port-strip") || ++waitTries > 20) {
      clearInterval(boot);
      silentPollPorts();
      setInterval(silentPollPorts, 15000);
    }
  }, 500);
})();
