(function(){
  if(document.getElementById("v459-jump-bar")) return;
  var bar = document.createElement("div");
  bar.id = "v459-jump-bar";
  bar.style.cssText = "position:sticky;top:0;z-index:99999;background:rgba(4,9,20,0.96);border:1px solid #38bdf8;border-radius:6px;padding:6px 8px;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:5px;font-family:Calibri,sans-serif;";

  var targets = Array.of(
    { label: "PORTS", id: "port-list" },
    { label: "SQL-DB", id: "db-tables" },
    { label: "AI-DRV", id: "drv-name" },
    { label: "AGENTS", id: "v445-agent-card" },
    { label: "HW-CLK", id: "v446-hw-card" },
    { label: "K8S-GPU", id: "v447-k8s-card" },
    { label: "RAM-GOV", id: "v448-gov-card" },
    { label: "TERMUX", id: "v449-surv-card" },
    { label: "IBM-GIT", id: "v450-edge-card" },
    { label: "FRANCHISE", id: "v451-fran-card" },
    { label: "SATELLITES", id: "v453-eagle-card" },
    { label: "CAUSAL", id: "v454-causal-card" },
    { label: "PROOF 5/5", id: "v456-proof-card" },
    { label: "NAVAL-7G", id: "v458-naval-card" }
  );

  targets.forEach(function(t){
    var b = document.createElement("button");
    b.textContent = t.label;
    b.style.cssText = "background:#0c4a6e;color:#e0f2fe;border:1px solid #38bdf8;border-radius:4px;padding:3px 7px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;";
    b.onclick = function(){
      var el = document.getElementById(t.id);
      if(el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    bar.appendChild(b);
  });

  var topbar = document.querySelector(".topbar");
  if(topbar && topbar.parentNode){
    topbar.parentNode.insertBefore(bar, topbar.nextSibling);
  } else {
    document.body.prepend(bar);
  }
})();
