(function(){
  if (window.__ASTRA_V373__) return;
  window.__ASTRA_V373__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let showMeshCode = true, lastOtel = null;

  // Reposition v372 pill cleanly below left rail so CRYPTO // HMAC is 100% uncovered
  const p372 = document.getElementById('astra-v372-unified-pill');
  if (p372) {
    p372.style.top = 'auto';
    p372.style.bottom = '184px';
    p372.style.left = '10px';
  }

  // Add A+ OpenTelemetry / Prometheus / Grafana / Splunk / InfraKode bar at top-left
  const card = document.createElement('div');
  card.id = 'astra-v373-otel-card';
  card.style.cssText = 'position:fixed;top:162px;left:10px;width:198px;z-index:9995;background:rgba(4,12,24,0.95);border:1px solid #50fa7baa;border-radius:6px;padding:4px 7px;font-family:monospace;font-size:7.4px;color:#e6f9ff;box-shadow:0 0 12px rgba(80,250,123,0.22);';
  card.innerHTML = [
    LT+'div style="display:flex;justify-content:space-between;color:#50fa7b;font-weight:bold;"'+GT,
      LT+'span'+GT+'OTEL A+ // PROM // SPLUNK'+LT+'/span'+GT,
      LT+'button id="v373-cod" style="background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:6.8px;padding:0 4px;border-radius:3px;cursor:pointer;"'+GT+'MESH-CODE'+LT+'/button'+GT,
    LT+'/div'+GT,
    LT+'div id="v373-tp" style="color:#ffd280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"'+GT+'W3C: 00-4bf92f35-00f067aa-01'+LT+'/div'+GT,
    LT+'div id="v373-sp" style="color:#8be9fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"'+GT+'NODE-&gt;.NET-&gt;SPLUNK-&gt;GRAFANA:8325'+LT+'/div'+GT
  ].join('');
  document.body.appendChild(card);

  document.getElementById('v373-cod').onclick = () => {
    showMeshCode = !showMeshCode;
    pollOtel();
  };

  async function pollOtel() {
    const d = await fetch('/api/v373/otel_apex', { keepalive: true }).then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    lastOtel = d;
    if (window.ASTRA_BUS) window.ASTRA_BUS.otel = d;
    const tpEl = document.getElementById('v373-tp');
    const spEl = document.getElementById('v373-sp');
    if (tpEl) tpEl.textContent = 'W3C: ' + d.traceparent;
    if (spEl) spEl.textContent = 'NODE->NUGET->SPLUNK | /metrics OK';
  }
  pollOtel();
  setInterval(pollOtel, 3500);

  // Solar-Mesh W3C Parent-Child Span Arcs + Live Coding Overlay (12 FPS crash-safe cap)
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9981;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = Math.round(window.innerWidth * 0.75); cv.height = Math.round(window.innerHeight * 0.75); };
  window.addEventListener('resize', rs); rs();

  const codeLines = Array.of(
    'NodeSDK({ traceExporter: OTLP, autoInstrument: true })',
    'builder.Services.AddOpenTelemetry().WithTracing().WithMetrics()',
    'traceparent: 00-root_span->child_span-01 [W3C-PROPAGATED]',
    'scrape: :8325/metrics -> Prometheus -> Grafana + Splunk HEC',
    'InfraKode.sh: zero-code context propagation across 30 nodes'
  );

  let lastT = 0;
  function drawMeshCode(now) {
    requestAnimationFrame(drawMeshCode);
    if (now - lastT < 82) return;
    lastT = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!showMeshCode) return;

    const w = cv.width, h = cv.height, cx = w * 0.50, cy = h * 0.52;
    ctx.font = 'bold 7.5px monospace';
    codeLines.forEach((line, i) => {
      const a = now * 0.0005 + i * 1.25;
      const x = cx + Math.cos(a) * 112 - 75;
      const y = cy + Math.sin(a) * 78;
      // Parent -> Child Span Tether
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(80,250,123,0.38)' : 'rgba(255,210,128,0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x + 40, y - 3);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? 'rgba(139,233,253,0.82)' : 'rgba(255,210,128,0.82)';
      ctx.fillText(line, x, y);
    });
  }
  requestAnimationFrame(drawMeshCode);
})();