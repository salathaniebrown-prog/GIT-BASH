(() => {
  if (window.__v668PillMounted) return;
  window.__v668PillMounted = true;
  setInterval(() => {
    const pill = document.getElementById("v665-discovery-pill");
    if (!pill || pill.__v668Bound) return;
    pill.__v668Bound = true;
    pill.onclick = async () => {
      pill.textContent = "SYNCING .USDA...";
      const r = await fetch("http://localhost:8364/api/v668/sync_usda", { method: "POST" });
      const d = await r.json();
      if (d.ok) pill.textContent = `.USDA SYNCED (${d.online_ports} PORTS)`;
    };
  }, 1500);
})();
