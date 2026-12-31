// --- ASTRA v571: HYPERSCALE AI DATACENTER & AUTOENCODER / DIFFUSION / TRANSFORMER TELEMETRY ---
(function () {
  if (window.__V571__) return;
  window.__V571__ = true;

  const STATE = {
    gridOnline: true,
    failoverTimer: 0,
    genOnlineCount: 0,
    bbuLoadPct: 0,
    storagePB: 22.4,
    autoencoderRatio: 48.2,
    autoencoderLoss: 0.0014,
    diffusionStep: 28,
    transformerTps: 148200,
    inferenceMs: 11.4,
    honeycombFlowLpm: 1420,
    intakeTempC: 19.2,
    rdsDensityKwSqm: 68.5,
    activeView: 'HALL'
  };

  function injectStyles() {
    if (document.getElementById('v571-style')) return;
    const s = document.createElement('style');
    s.id = 'v571-style';
    s.textContent = `
      #v571-hud {
        position: fixed;
        top: 68px;
        left: 50%;
        transform: translateX(-50%);
        width: min(94vw, 680px);
        background: rgba(5, 14, 22, 0.88);
        border: 1px solid rgba(0, 255, 200, 0.45);
        box-shadow: 0 0 24px rgba(0, 255, 200, 0.16);
        border-radius: 6px;
        padding: 8px 10px;
        font-family: monospace;
        font-size: 11px;
        color: #b8fff0;
        z-index: 9998;
        backdrop-filter: blur(6px);
      }
      #v571-hud .v571-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 5px;
      }
      #v571-hud .v571-card {
        flex: 1 1 145px;
        background: rgba(10, 26, 38, 0.85);
        border: 1px solid rgba(0, 220, 255, 0.25);
        padding: 5px 7px;
        border-radius: 4px;
      }
      #v571-hud .v571-title {
        color: #00ffd5;
        font-weight: bold;
        font-size: 10px;
        letter-spacing: 0.5px;
        margin-bottom: 2px;
      }
      #v571-hud .v571-val {
        color: #ffffff;
        font-size: 11px;
      }
      #v571-hud .v571-sub {
        color: #79c7d9;
        font-size: 9.5px;
      }
      #v571-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 4px;
      }
      .v571-btn {
        background: rgba(0, 45, 58, 0.9);
        color: #00ffd5;
        border: 1px solid #00ffd5;
        border-radius: 3px;
        padding: 3px 7px;
        font-family: monospace;
        font-size: 10px;
        cursor: pointer;
      }
      .v571-btn.warn {
        border-color: #ffaa00;
        color: #ffcf66;
      }
      .v571-btn.active {
        background: #00ffd5;
        color: #03131a;
        font-weight: bold;
      }
    `;
    document.head.appendChild(s);
  }

  function createHud() {
    if (document.getElementById('v571-hud')) return;
    const hud = document.createElement('div');
    hud.id = 'v571-hud';
    hud.innerHTML = `
      <div class="v571-row">
        <div class="v571-card">
          <div class="v571-title">[DEEP LEARNING PIPELINE]</div>
          <div class="v571-val" id="v571-dl">AE: 48.2x | LOSS: 0.0014</div>
          <div class="v571-sub" id="v571-dl2">DIFF: 28/30 | XFORM: 148.2k tok/s</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[RACK: 16x H100 + 1.6Tb SW]</div>
          <div class="v571-val" id="v571-rack">COMPUTE + I/O TRAY | 1TB BUF</div>
          <div class="v571-sub" id="v571-inf">INFERENCE: 11.4ms | STOR: 22.4/24 PB</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[POWER: SOLAR + 20x DIESEL]</div>
          <div class="v571-val" id="v571-pwr">GRID: LOCKED | BBU: STANDBY</div>
          <div class="v571-sub" id="v571-pwr2">GEN_01..20: READY (90s CUTOVER)</div>
        </div>
        <div class="v571-card">
          <div class="v571-title">[COOLING + 3K FIBER + RDS]</div>
          <div class="v571-val" id="v571-cool">HONEYCOMB: 1420 L/m | 19.2°C</div>
          <div class="v571-sub" id="v571-net">MPOE: 4/4 | 3000-STRAND BDF | RDS: ON</div>
        </div>
      </div>
      <div id="v571-bar">
        <button class="v571-btn active" data-cam="HALL">DC HALL + RDS</button>
        <button class="v571-btn" data-cam="RACK">16x H100 TRAY INSPECT</button>
        <button class="v571-btn" data-cam="COOL">HONEYCOMB LOUVERS</button>
        <button class="v571-btn" data-cam="FIBER">4x MPOE + 3000-STRAND BDF</button>
        <button class="v571-btn warn" id="v571-failover-btn">SIMULATE GRID CUT (90S)</button>
        <button class="v571-btn" id="v571-toggle-btn">HIDE SPEC HUD</button>
      </div>
    `;
    document.body.appendChild(hud);

    hud.querySelectorAll('[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        hud.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        STATE.activeView = btn.getAttribute('data-cam');
        window.dispatchEvent(new CustomEvent('astra:camera_preset', { detail: { preset: STATE.activeView } }));
      });
    });

    document.getElementById('v571-failover-btn').addEventListener('click', () => {
      STATE.gridOnline = !STATE.gridOnline;
      if (!STATE.gridOnline) {
        STATE.failoverTimer = 90;
        STATE.bbuLoadPct = 100;
        STATE.genOnlineCount = 0;
      } else {
        STATE.failoverTimer = 0;
        STATE.bbuLoadPct = 0;
        STATE.genOnlineCount = 0;
      }
    });

    let collapsed = false;
    document.getElementById('v571-toggle-btn').addEventListener('click', (e) => {
      collapsed = !collapsed;
      hud.querySelector('.v571-row').style.display = collapsed ? 'none' : 'flex';
      e.target.textContent = collapsed ? 'SHOW SPEC HUD' : 'HIDE SPEC HUD';
    });
  }

  function tickTelemetry() {
    const jitter = (Math.random() - 0.5) * 0.4;
    STATE.autoencoderRatio = +(48.2 + jitter).toFixed(1);
    STATE.autoencoderLoss = +(0.0014 + Math.abs(jitter) * 0.0002).toFixed(4);
    STATE.diffusionStep = (STATE.diffusionStep % 30) + 1;
    STATE.transformerTps = Math.round(148200 + (Math.random() - 0.5) * 4200);
    STATE.inferenceMs = +(11.4 + (Math.random() - 0.5) * 0.9).toFixed(1);
    STATE.storagePB = +(22.4 + (Math.random() - 0.5) * 0.05).toFixed(2);

    if (!STATE.gridOnline) {
      if (STATE.failoverTimer > 0) {
        STATE.failoverTimer = Math.max(0, STATE.failoverTimer - 1);
        STATE.genOnlineCount = Math.min(20, Math.floor(((90 - STATE.failoverTimer) / 90) * 20));
        STATE.bbuLoadPct = Math.max(15, 100 - STATE.genOnlineCount * 4);
      } else {
        STATE.genOnlineCount = 20;
        STATE.bbuLoadPct = 0;
      }
    }

    const dl = document.getElementById('v571-dl');
    const dl2 = document.getElementById('v571-dl2');
    const inf = document.getElementById('v571-inf');
    const pwr = document.getElementById('v571-pwr');
    const pwr2 = document.getElementById('v571-pwr2');

    if (dl) dl.textContent = `AE ENC->DEC: ${STATE.autoencoderRatio}x | LOSS: ${STATE.autoencoderLoss}`;
    if (dl2) dl2.textContent = `DIFF: ${STATE.diffusionStep}/30 | XFORM: ${(STATE.transformerTps / 1000).toFixed(1)}k tok/s`;
    if (inf) inf.textContent = `INFERENCE: ${STATE.inferenceMs}ms | STOR: ${STATE.storagePB}/24 PB`;

    if (pwr && pwr2) {
      if (STATE.gridOnline) {
        pwr.textContent = `GRID + SOLAR: LOCKED | RACK BBU: 100%`;
        pwr2.textContent = `GEN_01..20: STANDBY (90s CUTOVER)`;
      } else if (STATE.failoverTimer > 0) {
        pwr.textContent = `GRID LOST -> RACK BBU BRIDGE (${STATE.bbuLoadPct}%)`;
        pwr2.textContent = `DIESEL SPIN-UP: ${STATE.genOnlineCount}/20 | T-${STATE.failoverTimer}s`;
      } else {
        pwr.textContent = `20/20 DIESEL GENERATORS ONLINE`;
        pwr2.textContent = `FULL N+2 LOAD | RACK BBU RECHARGING`;
      }
    }
  }

  injectStyles();
  createHud();
  setInterval(tickTelemetry, 1000);
})();
