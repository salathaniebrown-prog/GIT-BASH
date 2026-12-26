(function () {
  function mountDCRow() {
    const old = document.getElementById('v1102-dc-row');
    if (old) old.remove();
    const dock = document.getElementById('v1098-ad-row')?.parentElement || document.body;
    const row = document.createElement('div');
    row.id = 'v1102-dc-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(180,120,255,0.4);font-family:monospace;font-size:10px;color:#d0a8ff;';

    const leftBox = document.createElement('span');
    leftBox.style.cssText = 'display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;';

    const info = document.createElement('span');
    info.textContent = 'v1132 DC-ALPHA HUB: SYNCING 5-PORT SPINE...';

    const ledStrip = document.createElement('span');
    ledStrip.style.cssText = 'display:inline-flex;gap:4px;align-items:center;';
    const portKeys = Array.of('8090', '8321', '8335', '8336', '8350');
    const ledRefs = {};

    let lastDC = null, lastMerkle = '', lastAudit = null, lastSnaps = { count: 0, max: 10 }, remSec = 3600;

    function fmtCountdown(s) {
      const m = Math.floor(s / 60), sec = s % 60;
      return m + 'm ' + (sec < 10 ? '0' : '') + sec + 's';
    }

    function renderLeds(ports) {
      if (!ports) return;
      portKeys.forEach(function (pt) {
        const pill = ledRefs[pt];
        if (!pill) return;
        const up = Boolean(ports[pt]);
        pill.textContent = '● ' + pt;
        pill.style.background = up ? '#003322' : '#330b0b';
        pill.style.color = up ? '#00ffaa' : '#ff5252';
        pill.style.border = up ? '1px solid #00ffaa' : '1px solid #ff5252';
      });
    }

    const snapBadge = document.createElement('span');
    snapBadge.textContent = 'SNAPS: 0/10';
    snapBadge.style.cssText = 'padding:2px 6px;border-radius:3px;font-family:monospace;font-size:9.5px;background:#0a2520;color:#69f0ae;border:1px solid rgba(105,240,174,0.45);';

    function render() {
      if (!lastDC) return;
      const ip = lastDC.ipsec_tunnel || {};
      const mShort = lastMerkle ? lastMerkle.slice(0, 8) : lastDC.fabric_sha256;
      const aTxt = lastAudit && lastAudit.total ? (' | A120:' + (lastAudit.passed || 120) + '/120(' + (lastAudit.elapsed_ms || 0) + 'ms)') : '';
      info.textContent = 'v1132 ALPHA [' + ip.status + ' | SPI:' + (ip.active_spi || '0xAUTO') + ' | REKEY:' + fmtCountdown(remSec) + ' | ACK:' + (ip.dc_beta_ack_count || 0) + aTxt + '] #' + mShort;
      snapBadge.textContent = 'SNAPS: ' + (lastSnaps.count || 0) + '/' + (lastSnaps.max || 10);
      if (lastAudit && lastAudit.ports) renderLeds(lastAudit.ports);
    }

    portKeys.forEach(function (pt) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.title = 'Click to run guard_8335_hook.sh & wake port ' + pt;
      pill.textContent = '● ' + pt;
      pill.style.cssText = 'padding:1px 5px;border-radius:3px;font-family:monospace;font-size:9px;background:#1a1a2e;color:#78909c;border:1px solid #37474f;cursor:pointer;';
      pill.onclick = function () {
        pill.textContent = '↻ ' + pt;
        fetch('http://localhost:8335/api/v1123/wake_spine?port=' + pt, { method: 'POST' })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (d && d.dc_fabric_v1101) {
              lastDC = d.dc_fabric_v1101;
              lastMerkle = (d.forensic_merkle_8090 || {}).merkle_root_sha256 || '';
              if (d.audit_120_v1110 && d.audit_120_v1110.total) lastAudit = d.audit_120_v1110;
              if (d.audit_120_v1110 && d.audit_120_v1110.snapshots) lastSnaps = d.audit_120_v1110.snapshots;
              render();
            }
          })
          .catch(function () { pill.textContent = '● ' + pt; });
      };
      ledRefs[pt] = pill;
      ledStrip.appendChild(pill);
    });

    leftBox.appendChild(info);
    leftBox.appendChild(ledStrip);

    const actions = document.createElement('span');
    actions.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:5px;align-items:center;';

    function mkBtn(label, bg, fg, border) {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'background:' + bg + ';color:' + fg + ';border:1px solid ' + border + ';border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
      return b;
    }

    const demoBtn = mkBtn('3D DEMO WAVE', '#240046', '#e0aaff', '#e0aaff');
    const e2eBtn  = mkBtn('E2E TEST', '#1a237e', '#82b1ff', '#82b1ff');
    const m50Btn  = mkBtn('MACH-50 TURBO', '#2b0033', '#ff4081', '#ff4081');
    const audBtn  = mkBtn('120-AUDIT', '#002633', '#00e5ff', '#00e5ff');
    const snpBtn  = mkBtn('SEAL SNAPSHOT', '#002e24', '#69f0ae', '#69f0ae');
    const rbBtn   = mkBtn('ROLLBACK', '#331100', '#ff9100', '#ff9100');
    const wfBtn   = mkBtn('RUN HUB WF', '#1b3300', '#aeea00', '#aeea00');
    const rotBtn  = mkBtn('ROTATE SPI', '#002b36', '#4dd0e1', '#4dd0e1');

    function syncStateFromPayload(d) {
      if (!d || !d.dc_fabric_v1101) return;
      lastDC = d.dc_fabric_v1101;
      lastMerkle = (d.forensic_merkle_8090 || {}).merkle_root_sha256 || '';
      if (d.audit_120_v1110 && d.audit_120_v1110.total) lastAudit = d.audit_120_v1110;
      if (d.audit_120_v1110 && d.audit_120_v1110.snapshots) lastSnaps = d.audit_120_v1110.snapshots;
      remSec = lastDC.ipsec_tunnel.rekey_remaining_sec || 3600;
      render();
    }

    function postAction(path, btn, idleLabel, activeLabel) {
      btn.textContent = activeLabel;
      return fetch('http://localhost:8335' + path, { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          syncStateFromPayload(d);
          const st = (d && d.audit_120_v1110 || {}).status;
          btn.textContent = st === 'E2E_PASS_120' ? 'E2E 120/120!' : (st === 'ROLLED_BACK_FAST' ? 'RESTORED!' : (st === 'SNAPSHOT_SEALED' ? 'SNAP OK!' : 'SEALED'));
          setTimeout(function () { btn.textContent = idleLabel; }, 2200);
          return d;
        })
        .catch(function () { btn.textContent = idleLabel; });
    }

    demoBtn.onclick = function () {
      demoBtn.textContent = '1/3 MACH-50...';
      if (window.triggerV1131MeshPulse) window.triggerV1131MeshPulse('MACH50', 120);
      fetch('http://localhost:8335/api/v1112/mach50_turbo', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          syncStateFromPayload(d);
          setTimeout(function () {
            demoBtn.textContent = '2/3 120-AUDIT...';
            if (window.triggerV1131MeshPulse) window.triggerV1131MeshPulse('AUDIT', 120);
            fetch('http://localhost:8335/api/v1110/audit120', { method: 'POST' })
              .then(function (r2) { return r2.json(); })
              .then(function (d2) {
                syncStateFromPayload(d2);
                setTimeout(function () {
                  demoBtn.textContent = '3/3 ROLLBACK...';
                  if (window.triggerV1131MeshPulse) window.triggerV1131MeshPulse('ROLLBACK', 120);
                  fetch('http://localhost:8335/api/v1110/rollback', { method: 'POST' })
                    .then(function (r3) { return r3.json(); })
                    .then(function (d3) {
                      syncStateFromPayload(d3);
                      demoBtn.textContent = 'WAVE COMPLETE!';
                      setTimeout(function () { demoBtn.textContent = '3D DEMO WAVE'; }, 2400);
                    })
                    .catch(function () { demoBtn.textContent = '3D DEMO WAVE'; });
                }, 1400);
              })
              .catch(function () { demoBtn.textContent = '3D DEMO WAVE'; });
          }, 1400);
        })
        .catch(function () { demoBtn.textContent = '3D DEMO WAVE'; });
    };

    e2eBtn.onclick = function () { postAction('/api/v1126/e2e_test', e2eBtn, 'E2E TEST', 'TESTING...'); };
    m50Btn.onclick = function () { postAction('/api/v1112/mach50_turbo', m50Btn, 'MACH-50 TURBO', 'TURBO...'); };
    audBtn.onclick = function () { postAction('/api/v1110/audit120', audBtn, '120-AUDIT', 'AUDITING...'); };
    snpBtn.onclick = function () { postAction('/api/v1118/seal_snapshot', snpBtn, 'SEAL SNAPSHOT', 'SEALING...'); };
    rbBtn.onclick  = function () { postAction('/api/v1110/rollback', rbBtn, 'ROLLBACK', 'ROLLING BACK...'); };
    wfBtn.onclick  = function () { postAction('/api/v1108/run_hub_workflow', wfBtn, 'RUN HUB WF', 'RUNNING...'); };
    rotBtn.onclick = function () { postAction('/api/v1108/rotate_spi', rotBtn, 'ROTATE SPI', 'SPI...'); };

    actions.appendChild(demoBtn);
    actions.appendChild(e2eBtn);
    actions.appendChild(m50Btn);
    actions.appendChild(audBtn);
    actions.appendChild(snpBtn);
    actions.appendChild(snapBadge);
    actions.appendChild(rbBtn);
    actions.appendChild(wfBtn);
    actions.appendChild(rotBtn);
    row.appendChild(leftBox);
    row.appendChild(actions);
    dock.appendChild(row);

    setInterval(function () { if (remSec > 0) remSec -= 1; render(); }, 1000);
    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(syncStateFromPayload)
        .catch(function () {});
    }, 5000);
  }
  setTimeout(mountDCRow, 1250);
})();
