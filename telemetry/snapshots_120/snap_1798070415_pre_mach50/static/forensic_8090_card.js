(function () {
  function mountForensicCard() {
    if (document.getElementById('v1112-forensic-8090-card')) return;
    const wrap = document.createElement('div');
    wrap.id = 'v1112-forensic-8090-card';
    wrap.style.cssText = 'margin:10px auto;max-width:960px;padding:10px 14px;background:rgba(10,18,32,0.94);border:1px solid #00e5ff;border-radius:6px;font-family:monospace;font-size:11px;color:#e0f7fa;box-shadow:0 0 14px rgba(0,229,255,0.22);display:flex;flex-direction:column;gap:8px;';

    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;';

    const leftGroup = document.createElement('span');
    leftGroup.style.cssText = 'display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px;';

    const gradeBadge = document.createElement('span');
    gradeBadge.id = 'v1128-health-badge';
    gradeBadge.textContent = 'HEALTH: --% SYNCING';
    gradeBadge.style.cssText = 'padding:3px 8px;border-radius:4px;font-weight:bold;font-size:10.5px;background:#003322;color:#00ffaa;border:1px solid #00ffaa;';

    const info = document.createElement('span');
    info.textContent = 'FORENSIC MERKLE 8090: CROSS-VERIFYING JSONL <-> SQLITE...';

    leftGroup.appendChild(gradeBadge);
    leftGroup.appendChild(info);

    const copyBtn = document.createElement('button');
    copyBtn.textContent = 'COPY MERKLE PROOF';
    copyBtn.style.cssText = 'background:#003344;color:#00e5ff;border:1px solid #00e5ff;border-radius:4px;padding:4px 10px;font-family:monospace;font-size:10.5px;cursor:pointer;';

    const diffBox = document.createElement('div');
    diffBox.id = 'v1121-sdn-diff-viewer';
    diffBox.style.cssText = 'padding:6px 8px;background:rgba(0,0,0,0.45);border-top:1px solid rgba(255,179,0,0.35);font-size:10px;color:#ffd54f;line-height:1.45;white-space:pre-wrap;';
    diffBox.textContent = 'SDN SHADOW-MODE POLICY DIFF VIEWER: LOADING SGT FLOW VERDICTS...';

    let latestProofJson = '';

    copyBtn.onclick = function () {
      if (!latestProofJson) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(latestProofJson).catch(function () {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = latestProofJson;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      copyBtn.textContent = 'COPIED SHA!';
      setTimeout(function () { copyBtn.textContent = 'COPY MERKLE PROOF'; }, 2200);
    };

    topRow.appendChild(leftGroup);
    topRow.appendChild(copyBtn);
    wrap.appendChild(topRow);
    wrap.appendChild(diffBox);
    document.body.prepend(wrap);

    function poll8090() {
      fetch('http://localhost:8335/api/v1127/full_status_card')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          const card = d && d.full_status_card_v1127;
          const fm = d && d.forensic_merkle_8090;
          const sdn = d && d.sdn_microseg_v1120;
          if (card) {
            const pct = card.overall_health_pct || 100;
            const ok = pct >= 95;
            gradeBadge.textContent = pct + '% ' + (card.grade || 'OPTIMAL');
            gradeBadge.style.background = ok ? '#003322' : '#331a00';
            gradeBadge.style.color = ok ? '#00ffaa' : '#ffab40';
            gradeBadge.style.border = ok ? '1px solid #00ffaa' : '1px solid #ffab40';
          }
          if (fm) {
            latestProofJson = JSON.stringify({ full_status_card_v1127: card, forensic_merkle_8090: fm, sdn_microseg_v1120: sdn }, null, 2);
            const md = fm.multi_domain || {};
            const sat = (md.orbital_satellites || {}).locked_sats || 20;
            const rad = (md.radar_phased_array || {}).tracks || 16;
            const sub = (md.subsea_acoustic_nodes || {}).active_uuv_links || 6;
            info.textContent = 'DC-ALPHA X-VERIFY [' + fm.xverify_status + ' | JSONL:' + fm.xverify_jsonl_blocks + '<->DB:' + fm.xverify_sqlite_blocks + ' | RADAR:' + rad + ' SAT:' + sat + ' SUB:' + sub + '] | MERKLE: ' + fm.merkle_root_sha256;
          }
          if (sdn) {
            const mf = sdn.manifests || {};
            const lines = Array.of('SDN MANIFESTS [NSX-TF #' + (mf.nsx_tf_sha || 'N/A') + ' | ACI-COBRA #' + (mf.aci_json_sha || 'N/A') + ' | MODE: ' + sdn.enforcement_mode + ']');
            (sdn.recent_diffs || []).slice(-4).forEach(function (ev) {
              lines.push('  • ' + ev.ts + ' | ' + ev.src_sgt + ' -> ' + ev.dst_sgt + ' :' + ev.port + ' [' + ev.rule + '] => ' + ev.verdict);
            });
            diffBox.textContent = lines.join('\n');
          }
        })
        .catch(function () {});
    }
    poll8090();
    setInterval(poll8090, 3000);
  }
  setTimeout(mountForensicCard, 800);
})();
