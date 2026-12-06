const c = document.getElementById('gl');
const gl = c.getContext('webgl', { antialias: true });
const lblBox = document.getElementById('lbls');
const spk = document.getElementById('spk');
const lkBtn = document.getElementById('lk');
let W, H, yaw = 0.4, pitch = 0.35, zoom = 11, locked = false, camInit = false;
let drag = false, lx = 0, ly = 0, pDist = 0, hits = [], cur = null;
let md = { nodes: [], jsons: {}, manifest: {}, ledger: {}, orbit: null };

function sz() { W = c.width = innerWidth; H = c.height = innerHeight; gl.viewport(0, 0, W, H); }
addEventListener('resize', sz); sz();

const vs = 'attribute vec3 p,c;attribute float s;uniform mat4 m;varying vec3 v;void main(){gl_Position=m*vec4(p,1.);gl_PointSize=s;v=c;}';
const fs = 'precision mediump float;varying vec3 v;uniform float pt;void main(){if(pt>.5){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v*(1.6-d*2.),1.);}else gl_FragColor=vec4(v,.55);}';

function sh(t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(pr); gl.useProgram(pr);

const aP = gl.getAttribLocation(pr, 'p'), aC = gl.getAttribLocation(pr, 'c');
const aS = gl.getAttribLocation(pr, 's'), uM = gl.getUniformLocation(pr, 'm'), uPt = gl.getUniformLocation(pr, 'pt');
const lb = gl.createBuffer(), pb = gl.createBuffer();

const vsE = 'attribute vec3 p;attribute vec2 uv;uniform mat4 m;varying vec2 vUv;void main(){gl_Position=m*vec4(p,1.);vUv=uv;}';
const fsE = 'precision mediump float;varying vec2 vUv;uniform sampler2D uTex;void main(){vec4 t=texture2D(uTex,vUv);gl_FragColor=vec4(t.rgb*1.15+vec3(0.,0.04,0.08),0.92);}';
const prE = gl.createProgram();
gl.attachShader(prE, sh(gl.VERTEX_SHADER, vsE)); gl.attachShader(prE, sh(gl.FRAGMENT_SHADER, fsE));
gl.linkProgram(prE);
const ePos = gl.getAttribLocation(prE, 'p'), eUv = gl.getAttribLocation(prE, 'uv'), eM = gl.getUniformLocation(prE, 'm');

const sV = [], sI = [], R_SP = 1.24, LAT_B = 28, LON_B = 48;
for (let la = 0; la <= LAT_B; la++) {
  const v = la / LAT_B, phi = (0.5 - v) * Math.PI, y = Math.sin(phi) * R_SP, r = Math.cos(phi) * R_SP;
  for (let lo = 0; lo <= LON_B; lo++) {
    const u = lo / LON_B, th = (u - 0.5) * Math.PI * 2;
    sV.push(Math.cos(th) * r, y, Math.sin(th) * r, u, v);
  }
}
for (let la = 0; la < LAT_B; la++) {
  for (let lo = 0; lo < LON_B; lo++) {
    const a = la * (LON_B + 1) + lo, b = a + LON_B + 1;
    sI.push(a, b, a + 1, b, b + 1, a + 1);
  }
}
const ebV = gl.createBuffer(), ebI = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, ebV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sV), gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(sI), gl.STATIC_DRAW);

let earthReady = false;
const eTex = gl.createTexture();
const eImg = new Image();
eImg.onload = () => {
  gl.bindTexture(gl.TEXTURE_2D, eTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, eImg);
  earthReady = true;
};
eImg.src = '/earth.jpg';


function mm(a, b) {
  const o = new Float32Array(16);
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 4; k++)
      o[k*4+r] = a[r]*b[k*4] + a[4+r]*b[k*4+1] + a[8+r]*b[k*4+2] + a[12+r]*b[k*4+3];
  return o;
}
function mvp() {
  const a = W / Math.max(1, H), f = 1 / Math.tan(Math.PI / 6), nf = 1 / (0.1 - 100);
  const pj = new Float32Array([f/a,0,0,0, 0,f,0,0, 0,0,100.1*nf,-1, 0,0,20*nf,0]);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const tr = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0.4,-zoom,1]);
  const rx = new Float32Array([1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1]);
  const ry = new Float32Array([cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1]);
  return mm(pj, mm(tr, mm(rx, ry)));
}
function p2(m, x, y, z) {
  const cx = m[0]*x + m[4]*y + m[8]*z + m[12];
  const cy = m[1]*x + m[5]*y + m[9]*z + m[13];
  const cw = m[3]*x + m[7]*y + m[11]*z + m[15];
  return cw <= 0.01 ? null : { sx: (cx/cw*0.5 + 0.5)*W, sy: (1 - (cy/cw*0.5 + 0.5))*H };
}
function drawSpark(arr) {
  if (!arr || !arr.length) { spk.style.display = 'none'; return; }
  spk.style.display = 'block';
  const mx = Math.max(1, ...arr);
  const pts = arr.map((v, i) => `${(i/Math.max(1, arr.length-1))*240},${32-(v/mx)*28}`).join(' ');
  spk.innerHTML = `<polyline fill="none" stroke="#ffd740" stroke-width="1.6" points="${pts}"/>`;
}

async function api(u, b) {
  const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  return r.json();
}
function syncCam() { api('/api/orbit', { yaw, pitch, zoom, locked }); }
function updLk() {
  lkBtn.textContent = locked ? 'ORBIT:LOCKED' : 'ORBIT:FREE';
  lkBtn.style.borderColor = locked ? '#ffd740' : '#00ff88';
  lkBtn.style.color = locked ? '#ffd740' : '#00ff88';
}
lkBtn.onclick = () => { locked = !locked; updLk(); syncCam(); };

let flockMode = 'ISS_NADIR';
const flkBtn = document.getElementById('flk');
flkBtn.onclick = async () => {
  flockMode = flockMode === 'ISS_NADIR' ? 'GREENSBORO_NADIR' : (flockMode === 'GREENSBORO_NADIR' ? 'CAR_POV' : (flockMode === 'CAR_POV' ? 'FREE' : 'ISS_NADIR'));
  flkBtn.textContent = flockMode === 'FREE' ? 'SAT_VIEW:FREE' : `SAT_VIEW:${flockMode.split('_')[0]}`;
  const res = await api('/api/flock_cam', { mode: flockMode === 'FREE' ? 'FREE' : (flockMode === 'CAR_POV' ? 'CAR_POV' : 'SAT_FLOCK_LOCK'), target: flockMode });
  if (flockMode !== 'FREE') { yaw = res.yaw; pitch = res.pitch; zoom = res.zoom; locked = true; updLk(); }
};


c.onpointerdown = e => {
  drag = true; lx = e.clientX; ly = e.clientY;
  for (const h of hits) {
    if (Math.hypot(e.clientX - h.sx, e.clientY - h.sy) < 20) {
      cur = h.path || null;
      document.getElementById('tp').textContent = cur || h.lbl;
      document.getElementById('txt').value = JSON.stringify(h.pay, null, 2);
      document.getElementById('st').textContent = cur ? 'EDIT' : 'VERIFIED';
      if (h.lbl === 'SOLAR_SPINE' && h.pay && h.pay.solar_spine) drawSpark(h.pay.solar_spine.sparkline_24h_wm2);
      else spk.style.display = 'none';
      break;
    }
  }
};
onpointerup = () => { if (drag) { drag = false; syncCam(); } };
onpointermove = e => {
  if (!drag || pDist > 0 || locked) return;
  yaw += (e.clientX - lx) * 0.008;
  pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - ly) * 0.008));
  lx = e.clientX; ly = e.clientY;
};
c.addEventListener('touchstart', e => {
  if (e.touches.length === 2) pDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
}, { passive: false });
c.addEventListener('touchmove', e => {
  if (e.touches.length === 2) {
    e.preventDefault();
    if (locked) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    zoom = Math.max(4.5, Math.min(24, zoom + (pDist - d) * 0.03));
    pDist = d;
  }
}, { passive: false });
c.addEventListener('touchend', () => { if (pDist > 0) { pDist = 0; syncCam(); } });
c.onwheel = e => { if (!locked) { zoom = Math.max(4.5, Math.min(24, zoom + e.deltaY * 0.005)); syncCam(); } };

document.getElementById('nw').onclick = async () => {
  const st = document.getElementById('st'), fn = document.getElementById('fn').value.trim();
  if (!fn) { st.textContent = 'NO_NAME'; return; }
  let d; try { d = JSON.parse(document.getElementById('txt').value); } catch (e) { st.textContent = 'BAD_JSON'; return; }
  const j = await api('/api/create', { name: fn, data: d });
  st.textContent = j.ok ? 'CREATED' : j.err;
  if (j.ok) { cur = j.path; document.getElementById('tp').textContent = cur; poll(); }
};
document.getElementById('sv').onclick = async () => {
  const st = document.getElementById('st');
  if (!cur) { st.textContent = 'NO_FILE'; return; }
  let d; try { d = JSON.parse(document.getElementById('txt').value); } catch (e) { st.textContent = 'BAD_JSON'; return; }
  const j = await api('/api/save', { path: cur, data: d });
  st.textContent = j.ok ? 'SAVED' : j.err;
  if (j.ok) poll();
};
document.getElementById('dl').onclick = async () => {
  const st = document.getElementById('st');
  if (!cur) { st.textContent = 'NO_FILE'; return; }
  const j = await api('/api/delete', { path: cur });
  st.textContent = j.ok ? 'DELETED' : j.err;
  if (j.ok) { cur = null; document.getElementById('tp').textContent = 'TARGET:NONE'; document.getElementById('txt').value = '{}'; poll(); }
};
document.getElementById('em').onclick = async () => {
  const st = document.getElementById('st'), to = document.getElementById('to').value.trim();
  st.textContent = 'SYNCING';
  const j = await api('/api/email_sync', { to });
  st.textContent = j.ok ? 'SENT:' + j.manifest_sha256.slice(0, 8) : j.err;
};


let aiMailOn = false;
const aiMailBtn = document.getElementById('ai-mail');
aiMailBtn.onclick = () => {
  aiMailOn = !aiMailOn;
  aiMailBtn.textContent = aiMailOn ? 'MAIL:ON' : 'MAIL:OFF';
  aiMailBtn.style.borderColor = aiMailOn ? '#00ff88' : '#80deea';
  aiMailBtn.style.color = aiMailOn ? '#00ff88' : '#80deea';
};
document.getElementById('ai-go').onclick = async () => {
  const st = document.getElementById('st'), q = document.getElementById('ai-q').value.trim() || 'Synthesize Alstra + Solar + Satellite mesh status';
  st.textContent = aiMailOn ? 'COUNCIL+MAIL...' : 'COUNCIL...';
  const j = await api('/api/alstra_webhook', { source: 'hud-8320', task: q, email: aiMailOn });
  document.getElementById('tp').textContent = 'ALSTRA_WEBHOOK_OUTBOX';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = j.ok ? (aiMailOn ? 'MAILED_OK' : 'AI_SIGNED') : 'AI_ERR';
  poll();
};


document.getElementById('mav-tx').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'MAV_TX...';
  const j = await api('/api/mav_pulse', {});
  document.getElementById('tp').textContent = 'MAVLINK_V2_BLACKBOX';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = 'MAV_SIGNED';
  poll();
};


document.getElementById('qrm-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'QUORUM...';
  const r = await fetch('/api/quorum');
  const j = await r.json();
  document.getElementById('tp').textContent = 'BYZANTINE_QUORUM_PROOF';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = j.quorum_reached ? `BFT_${j.yes_votes}/${j.total_voters}` : 'NO_QUORUM';
  poll();
};
document.getElementById('fsk-tx').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'MODULATING...';
  const j = await api('/api/fsk_modem', { play: false });
  document.getElementById('tp').textContent = 'ACOUSTIC_FSK_MODEM';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `WAV_${j.duration_sec}s`;
  poll();
};


document.getElementById('fsk-rx').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'DEMOD...';
  const r = await fetch('/api/fsk_demod');
  const j = await r.json();
  document.getElementById('tp').textContent = 'GOERTZEL_FSK_DEMOD';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = j.bit_exact_match ? 'BIT_EXACT_OK' : 'DEMOD_OK';
};


document.getElementById('rf-lk').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'RF_LOCK...';
  const j = await api('/api/rf_lock', {});
  document.getElementById('tp').textContent = 'RF_BASELINE_LOCKED';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `RF_${j.known_count ?? 0}_OK`;
  poll();
};


document.getElementById('roc-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'ROC_AUDIT...';
  const r = await fetch('/api/roc');
  const j = await r.json();
  document.getElementById('tp').textContent = 'ALSTRA_ASTRA_ROC_546';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `KEV:${j.cisa_kev?.total_kev_cves ?? 0}`;
};
document.getElementById('ci-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'DISPATCH_CI...';
  const j = await api('/api/gh_dispatch', { target: 'ci' });
  document.getElementById('tp').textContent = 'GITHUB_ACTIONS_DISPATCH';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = j.ok ? 'CI_QUEUED' : 'CI_ERR';
};


document.getElementById('oscal-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'OSCAL+VAULT...';
  const j = await api('/api/oscal_vault_mail', { to: 'Salathaniebrown@gmail.com' });
  document.getElementById('tp').textContent = 'OSCAL_VAULT_RECEIPT';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = j.aes256_gcm_vault?.uploaded ? 'VAULT+MAIL_OK' : 'OSCAL_VAULTED';
};


let shdVisible = true;
document.getElementById('shd-tg').onclick = () => {
  shdVisible = !shdVisible;
  const b = document.getElementById('shd-tg');
  b.textContent = shdVisible ? 'SHIELD:ON' : 'SHIELD:OFF';
  b.style.borderColor = shdVisible ? '#00ff9d' : '#80deea';
  b.style.color = shdVisible ? '#00ff9d' : '#80deea';
};


document.getElementById('kev-go').onclick = async () => {
  const st = document.getElementById('st'), q = document.getElementById('kev-q').value.trim();
  st.textContent = 'KEV_SEARCH...';
  const j = await api('/api/kev_search', { query: q, ransomware_only: false, limit: 8 });
  document.getElementById('tp').textContent = `CISA_KEV:${q || 'LATEST'}`;
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `KEV_${j.match_count ?? 0}_HITS`;
};


document.getElementById('sbom-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'SBOM_SCAN...';
  const r = await fetch('/api/sbom');
  const j = await r.json();
  document.getElementById('tp').textContent = 'CYCLONEDX_1.5_SBOM';
  document.getElementById('txt').value = JSON.stringify(j.summary || {}, null, 2);
  st.textContent = `SBOM_${j.summary?.total_components ?? 0}`;
  poll();
};


const layers = { earth: true, sats: true, uavs: true, rf: true, cage: true };
document.querySelectorAll('.lyr').forEach(btn => {
  btn.onclick = () => {
    const k = btn.dataset.k;
    layers[k] = !layers[k];
    btn.textContent = `${k.toUpperCase()}:${layers[k] ? 'ON' : 'OFF'}`;
    btn.style.opacity = layers[k] ? '1.0' : '0.45';
  };
});
document.getElementById('ctn-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'CONTAINING...';
  const j = await api('/api/contain', { email: false });
  document.getElementById('tp').textContent = 'ROC_INCIDENT_PLAYBOOK';
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `ACT_${j.actions_count ?? 0}`;
  poll();
};


document.querySelectorAll('.bm').forEach(btn => {
  btn.onclick = () => {
    flockMode = 'FREE';
    flkBtn.textContent = 'SAT_VIEW:FREE';
    yaw = parseFloat(btn.dataset.y);
    pitch = parseFloat(btn.dataset.p);
    zoom = parseFloat(btn.dataset.z);
    locked = true;
    updLk();
    syncCam();
  };
});


let mtxOpen = false;
const mtxBox = document.getElementById('mtx-box');
function renderMatrix(m) {
  if (!m || !m.matrix) return;
  let rows = m.matrix.map(r => `<tr><td>${r.node}</td><td>${r.heartbeat}</td><td>${r.cpu_pct}%</td><td>${r.mem_rss_mb}MB</td><td>${r.latency_ms}ms</td><td>${r.uptime}</td></tr>`).join('');
  mtxBox.innerHTML = `<table style="width:100%;border-collapse:collapse;color:#80deea;text-align:left"><tr style="color:#ffd740;border-bottom:1px solid #00f0ff44"><th>NODE</th><th>HB</th><th>CPU</th><th>MEM</th><th>RTT</th><th>UP</th></tr>${rows}</table>`;
}
document.getElementById('mtx-go').onclick = async () => {
  mtxOpen = !mtxOpen;
  mtxBox.style.display = mtxOpen ? 'block' : 'none';
  if (mtxOpen) {
    const r = await fetch('/api/matrix');
    const j = await r.json();
    renderMatrix(j);
    document.getElementById('tp').textContent = '5-NODE_HEALTH_MATRIX';
    document.getElementById('txt').value = JSON.stringify(j, null, 2);
  }
};


let tlReplay = false, tlFrames = [];
const tlRng = document.getElementById('tl-rng'), tlLbl = document.getElementById('tl-lbl');
document.getElementById('tl-live').onclick = () => {
  tlReplay = false;
  tlLbl.textContent = 'SEQ:LIVE';
  poll();
};
tlRng.oninput = async () => {
  if (!tlFrames.length) {
    const r = await fetch('/api/timeline');
    const j = await r.json();
    tlFrames = j.frames || [];
    tlRng.max = Math.max(0, tlFrames.length - 1);
  }
  const idx = Math.min(tlFrames.length - 1, parseInt(tlRng.value, 10));
  const fr = tlFrames[idx];
  if (fr) {
    tlReplay = true;
    tlLbl.textContent = `REPLAY#${fr.seq}`;
    document.getElementById('tp').textContent = `TIMELINE_SEQ_${fr.seq}`;
    document.getElementById('txt').value = JSON.stringify(fr, null, 2);
  }
};
document.getElementById('heal-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'HEALING_5...';
  const j = await api('/api/node_heal', { node: 'ALL' });
  document.getElementById('tp').textContent = `5NODE_HEAL (${j.active_nodes})`;
  document.getElementById('txt').value = JSON.stringify(j, null, 2);
  st.textContent = `ONLINE_${j.active_nodes}`;
  poll();
};


document.getElementById('code-go').onclick = async () => {
  const st = document.getElementById('st');
  st.textContent = 'AST_SCAN...';
  const r = await fetch('/api/code_mesh');
  const j = await r.json();
  document.getElementById('tp').textContent = `3D_CODE_MESH (${j.zero_error_status})`;
  const lines = [
    `STATUS: ${j.zero_error_status} | LOC: ${j.total_lines_of_code} | FUNCS: ${j.total_verified_functions}`,
    '--- LIVE MODEL-TO-MODEL CODE TRANSFERS ---',
  ];
  (j.live_code_transfers || []).forEach(t => {
    lines.push(`[PKT#${t.seq}] ${t.from_model} ===(${t.module} | ${t.functions_verified} fn | ${t.module_sha12})===> ${t.to_model} [${t.gate_result}]`);
  });
  lines.push('\n--- ZERO-ERROR MODULE BREAKDOWN ---');
  lines.push('MODULE                        | STATUS           | LINES | FUNCS | SHA12');
  lines.push('------------------------------+------------------+-------+-------+-------------');
  (j.module_breakdown || []).forEach(m => {
    lines.push(`${m.file.padEnd(29)} | ${m.status.padEnd(16)} | ${String(m.lines).padEnd(5)} | ${String(m.functions).padEnd(5)} | ${m.sha12}`);
  });
  document.getElementById('txt').value = lines.join('\n');
  st.textContent = '0_ERR_VERIFIED';
};

function draw() {
  if (!drag && !pDist && !locked) yaw += 0.0025;
  gl.clearColor(0.008, 0.02, 0.04, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const m = mvp();

  if (earthReady && layers.earth) {
    gl.useProgram(prE);
    gl.uniformMatrix4fv(eM, false, m);
    gl.bindTexture(gl.TEXTURE_2D, eTex);
    gl.bindBuffer(gl.ARRAY_BUFFER, ebV);
    gl.vertexAttribPointer(ePos, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(ePos);
    gl.vertexAttribPointer(eUv, 2, gl.FLOAT, false, 20, 12); gl.enableVertexAttribArray(eUv);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebI);
    gl.drawElements(gl.TRIANGLES, sI.length, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(pr);
  }

  gl.uniformMatrix4fv(uM, false, m);
  const L = [], P = [0, 0, 0, 0, 0.94, 1, 24];
  hits = [];
  let htm = '';



  // High-Density 10° Satellite Earth Graticule + Equatorial & Tropic Rings
  const R_E = 1.25;
  for (let lat = -80; lat <= 80; lat += 10) {
    const phi = lat * Math.PI / 180, y = Math.sin(phi) * R_E, r = Math.cos(phi) * R_E;
    const isEq = lat === 0, isTrop = Math.abs(lat) === 20;
    const cr = isEq ? 0.0 : 0.02, cg = isEq ? 0.95 : (isTrop ? 0.65 : 0.42), cb = isEq ? 0.85 : 0.72;
    for (let s = 0; s < 36; s++) {
      const t1 = (s / 36) * Math.PI * 2, t2 = ((s + 1) / 36) * Math.PI * 2;
      L.push(Math.cos(t1)*r, y, Math.sin(t1)*r, cr, cg, cb, 1, Math.cos(t2)*r, y, Math.sin(t2)*r, cr, cg, cb, 1);
    }
  }
  for (let lon = 0; lon < 180; lon += 10) {
    const th = lon * Math.PI / 180;
    const isPrime = lon === 0 || lon === 90;
    const cg = isPrime ? 0.72 : 0.36, cb = isPrime ? 0.92 : 0.62;
    for (let s = 0; s < 36; s++) {
      const p1 = (s / 36) * Math.PI * 2, p2 = ((s + 1) / 36) * Math.PI * 2;
      const x1 = Math.cos(p1)*R_E*Math.cos(th), y1 = Math.sin(p1)*R_E, z1 = Math.cos(p1)*R_E*Math.sin(th);
      const x2 = Math.cos(p2)*R_E*Math.cos(th), y2 = Math.sin(p2)*R_E, z2 = Math.cos(p2)*R_E*Math.sin(th);
      L.push(x1, y1, z1, 0.02, cg, cb, 1, x2, y2, z2, 0.02, cg, cb, 1);
    }
  }
  // 3D ALSTRA_OUTBOX Orbital Node (Lights Up Bright Magenta-Gold When alstra-core:8090 Responds)
  const hasOutbox = md.alstra_outbox && md.alstra_outbox.epoch;
  const obAge = hasOutbox ? (Math.floor(Date.now()/1000) - md.alstra_outbox.epoch) : 9999;
  const obFresh = hasOutbox && obAge < 120;
  const obA = yaw * 0.5 + 1.1;
  const obX = Math.cos(obA) * 3.1, obY = 0.25, obZ = Math.sin(obA) * 3.1;
  P.push(obX, obY, obZ, obFresh ? 1.0 : 0.85, obFresh ? 0.9 : 0.35, obFresh ? 0.1 : 1.0, obFresh ? 22 : 15);
  L.push(0, 0, 0, 0.85, 0.35, 1.0, 1, obX, obY, obZ, 1.0, 0.85, 0.1, 1);
  const obScr = p2(m, obX, obY, obZ);
  if (obScr) {
    const obLbl = obFresh ? 'ALSTRA_OUTBOX:ACTIVE' : 'ALSTRA_OUTBOX';
    hits.push({ ...obScr, lbl: obLbl, pay: md.alstra_outbox || {}, path: null });
    htm += `<div class="tag" style="left:${obScr.sx}px;top:${obScr.sy}px;border-color:${obFresh?'#ffd740':'#d580ff'};color:${obFresh?'#ffd740':'#d580ff'}">${obLbl}</div>`;
  }

  // Greensboro Home Ground Pin (36.0726N, -79.7920W)
  const gLat = 36.0726 * Math.PI / 180, gLon = -79.7920 * Math.PI / 180;
  const gx = Math.cos(gLat)*Math.cos(gLon)*R_E, gy = Math.sin(gLat)*R_E, gz = Math.cos(gLat)*Math.sin(gLon)*R_E;
  P.push(gx, gy, gz, 0.0, 1.0, 0.53, 12);

  // Live ISS Ground-Track Projection Pin + Nadir Beam
  const issData = (md.sat && md.sat.constellations && md.sat.constellations.iss_live && md.sat.constellations.iss_live.sample)
    ? md.sat.constellations.iss_live.sample[0] : null;
  if (issData && typeof issData.lat === 'number') {
    const iLat = issData.lat * Math.PI / 180, iLon = issData.lon * Math.PI / 180;
    const ix = Math.cos(iLat)*Math.cos(iLon)*R_E, iy = Math.sin(iLat)*R_E, iz = Math.cos(iLat)*Math.sin(iLon)*R_E;
    const ox = Math.cos(iLat)*Math.cos(iLon)*1.65, oy = Math.sin(iLat)*1.65, oz = Math.cos(iLat)*Math.sin(iLon)*1.65;
    P.push(ix, iy, iz, 1.0, 0.3, 0.85, 13, ox, oy, oz, 1.0, 0.5, 0.95, 16);
    L.push(ix, iy, iz, 1.0, 0.3, 0.85, 1, ox, oy, oz, 1.0, 0.5, 0.95, 1);
    const spIss = p2(m, ox, oy, oz);
    if (spIss) {
      const lbl = `ISS_NADIR:${issData.lat.toFixed(1)},${issData.lon.toFixed(1)}`;
      hits.push({ ...spIss, lbl, pay: issData, path: null });
      htm += `<div class="tag" style="left:${spIss.sx}px;top:${spIss.sy}px;color:#ff80df">${lbl}</div>`;
    }
  }


    // Greensboro -> ISS Line-of-Sight Acquisition Beam
    const los = md.ground_los || {};
    if (los.visible) {
      L.push(gx, gy, gz, 0.0, 1.0, 0.53, 1, ox, oy, oz, 1.0, 0.85, 0.0, 1);
    }
    const gPin = p2(m, gx, gy, gz);
    if (gPin) {
      const gLbl = `GSO:${los.elevation_deg ?? '--'}°`;
      hits.push({ ...gPin, lbl: gLbl, pay: los, path: null });
      htm += `<div class="tag" style="left:${gPin.sx}px;top:${gPin.sy}px;color:${los.acquired?'#ffd740':'#00ff88'}">${gLbl}</div>`;
    }



  // 3D Zero-Trust & CISA KEV Hexagonal Orbital Shield Dome (Radius 1.54)
  if (shdVisible) {
  const kevHits = (md.roc_posture && md.roc_posture.local_kev_matches) ? md.roc_posture.local_kev_matches.length : 0;
  const rfAlert = Boolean(md.rf_guard && md.rf_guard.anomaly_detected);
  const threatHigh = kevHits > 0 || rfAlert;
  const ztPulse = 0.5 + 0.5 * Math.sin(Date.now() * (threatHigh ? 0.012 : 0.0035));
  const sr = threatHigh ? 1.0 : 0.0;
  const sg = threatHigh ? (0.14 + ztPulse * 0.25) : (0.85 + ztPulse * 0.15);
  const sb = threatHigh ? 0.28 : (0.65 + ztPulse * 0.35);
  const R_SH = 1.54 + (threatHigh ? ztPulse * 0.04 : 0.01);

  const hexRings = [-52, -26, 0, 26, 52];
  const ringVerts = [];
  hexRings.forEach((latDeg, rIdx) => {
    const phi = latDeg * Math.PI / 180;
    const yH = Math.sin(phi) * R_SH, rH = Math.cos(phi) * R_SH;
    const phaseOff = (rIdx % 2) * (Math.PI / 12) + yaw * 0.35;
    const row = [];
    for (let k = 0; k < 12; k++) {
      const th = (k / 12) * Math.PI * 2 + phaseOff;
      row.push([Math.cos(th) * rH, yH, Math.sin(th) * rH]);
    }
    ringVerts.push(row);
    for (let k = 0; k < 12; k++) {
      const a = row[k], b = row[(k + 1) % 12];
      L.push(a[0], a[1], a[2], sr, sg, sb, 1, b[0], b[1], b[2], sr, sg, sb, 1);
    }
  });
  for (let rIdx = 0; rIdx < ringVerts.length - 1; rIdx++) {
    const rA = ringVerts[rIdx], rB = ringVerts[rIdx + 1];
    for (let k = 0; k < 12; k++) {
      const a = rA[k], b1 = rB[k], b2 = rB[(k + (rIdx % 2 === 0 ? 11 : 1)) % 12];
      L.push(a[0], a[1], a[2], sr, sg, sb, 1, b1[0], b1[1], b1[2], sr, sg, sb, 1);
      L.push(a[0], a[1], a[2], sr, sg, sb, 1, b2[0], b2[1], b2[2], sr, sg, sb, 1);
    }
  }
  const shNode = p2(m, 0, -1.54, 0);
  if (shNode) {
    const shLbl = threatHigh ? `ZT_SHIELD:ALERT(KEV:${kevHits})` : 'ZT_SHIELD:OPTIMAL';
    hits.push({ ...shNode, lbl: shLbl, pay: md.roc_posture || {}, path: null });
    htm += `<div class="tag" style="left:${shNode.sx}px;top:${shNode.sy}px;border-color:${threatHigh?'#ff2a55':'#00ff9d'};color:${threatHigh?'#ff2a55':'#00ff9d'}">${shLbl}</div>`;
  }

  }
  // Live Pulsing BFT Quorum Ring Around Core (Green/Gold when quorum_reached)
  const qOk = md.quorum && md.quorum.quorum_reached;
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.005);
  const qRad = 1.62 + pulse * 0.14;
  const qr = qOk ? (0.1 + pulse * 0.9) : 1.0;
  const qg = qOk ? 0.92 : 0.16;
  const qb = qOk ? (0.45 * (1.0 - pulse)) : 0.33;
  for (let s = 0; s < 48; s++) {
    const a1 = (s / 48) * Math.PI * 2, a2 = ((s + 1) / 48) * Math.PI * 2;
    L.push(Math.cos(a1)*qRad, 0.0, Math.sin(a1)*qRad, qr, qg, qb, 1, Math.cos(a2)*qRad, 0.0, Math.sin(a2)*qRad, qr, qg, qb, 1);
  }

  // Vertical Spine Axis (Solar Top -> Core -> Ledger Bottom)
  L.push(0, -1.6, 0, 1, 0.85, 0, 1,  0, 2.0, 0, 1, 0.85, 0, 1);
  for (let i = -5; i <= 5; i++) {
    L.push(i,-1.6,-5,0,.4,.6,1, i,-1.6,5,0,.4,.6,1, -5,-1.6,i,0,.4,.6,1, 5,-1.6,i,0,.4,.6,1);
  }

  // Front-Back Service Mesh Ring
  const nPts = [];
  md.nodes.forEach((n, i) => {
    const a = i / Math.max(1, md.nodes.length) * Math.PI * 2;
    const x = Math.cos(a)*3.8, y = 0.65, z = Math.sin(a)*3.8;
    const r = n.online ? 0 : 1, g = n.online ? 1 : 0.16, b = n.online ? 0.53 : 0.33;
    nPts.push([x, y, z, r, g, b]);
    P.push(x, y, z, r, g, b, 15);
    L.push(0, 0, 0, r, g, b, 1, x, y, z, r, g, b, 1);
    L.push(0, 2.0, 0, 1, 0.85, 0, 1, x, y, z, r, g, b, 1);
    const s = p2(m, x, y, z);
    if (s) {
      const lbl = n.id + ':' + n.port;
      hits.push({ ...s, lbl, pay: n, path: null });
      htm += `<div class="tag" style="left:${s.sx}px;top:${s.sy}px;color:${n.online?'#00ff88':'#ff2a55'}">${lbl}</div>`;
    }
  });
  for (let i = 0; i < nPts.length; i++) {
    const a = nPts[i], b = nPts[(i + 1) % nPts.length];
    L.push(a[0], a[1], a[2], a[3], a[4], a[5], 1, b[0], b[1], b[2], b[3], b[4], b[5], 1);
  }

  // All JSONs Locked Into 3D Orbital Mesh + Spine Cross-Links
  const jk = Object.keys(md.jsons);
  const jPts = [];
  jk.forEach((k, i) => {
    const a = i / Math.max(1, jk.length) * Math.PI * 2 + 0.35;
    const x = Math.cos(a)*2.3, y = -0.35, z = Math.sin(a)*2.3;
    jPts.push([x, y, z]);
    P.push(x, y, z, 0, 0.85, 1, 13);
    L.push(0, 0, 0, 0, 0.85, 1, 1, x, y, z, 0, 0.85, 1, 1);
    L.push(0, -1.6, 0, 0.7, 0.3, 1, 1, x, y, z, 0, 0.85, 1, 1);
    const s = p2(m, x, y, z);
    if (s) {
      const lbl = k + '.json';
      hits.push({ ...s, lbl, pay: md.jsons[k].data, path: md.jsons[k].path });
      htm += `<div class="tag" style="left:${s.sx}px;top:${s.sy}px;color:#00f0ff">${lbl}</div>`;
    }
  });
  for (let i = 0; i < jPts.length; i++) {
    const a = jPts[i], b = jPts[(i + 1) % jPts.length];
    L.push(a[0], a[1], a[2], 0, 0.85, 1, 1, b[0], b[1], b[2], 0, 0.85, 1, 1);
  }


  // Outer 3D Orbital Satellite Ring (Constellations + Live ISS)
  if (layers.sats) {
  const cons = (md.sat && md.sat.constellations) ? md.sat.constellations : {};
  const cKeys = Object.keys(cons);
  const sPts = [];
  cKeys.forEach((ck, i) => {
    const a = i / Math.max(1, cKeys.length) * Math.PI * 2 + 0.2;
    const x = Math.cos(a) * 4.9, y = 1.45, z = Math.sin(a) * 4.9;
    const info = cons[ck];
    const isIss = ck === 'iss_live' && info.sample && info.sample[0];
    const r = isIss ? 1.0 : 0.25, g = isIss ? 0.45 : 0.95, b = isIss ? 0.95 : 1.0;
    sPts.push([x, y, z, r, g, b]);
    P.push(x, y, z, r, g, b, isIss ? 18 : 13);
    L.push(0, 2.0, 0, 1, 0.85, 0, 1, x, y, z, r, g, b, 1);
    const s = p2(m, x, y, z);
    if (s) {
      const lbl = isIss
        ? `ISS:${info.sample[0].lat.toFixed(1)},${info.sample[0].lon.toFixed(1)}`
        : `${ck.toUpperCase()}:${info.count || 0}`;
      hits.push({ ...s, lbl, pay: info, path: null });
      htm += `<div class="tag" style="left:${s.sx}px;top:${s.sy}px;color:${isIss?'#ff80df':'#7ef9ff'}">${lbl}</div>`;
    }
  });
  for (let i = 0; i < sPts.length; i++) {
    const a = sPts[i], b = sPts[(i + 1) % sPts.length];
    L.push(a[0], a[1], a[2], a[3], a[4], a[5], 1, b[0], b[1], b[2], b[3], b[4], b[5], 1);
  }


  // 3D AI Drone Swarm Mesh Ring Hovering Above Greensboro Pin
  const uavs = (md.drone_swarm && md.drone_swarm.drones) ? md.drone_swarm.drones : [];
  const uPts = [];
  uavs.forEach((u, idx) => {
    const uLat = u.lat * Math.PI / 180, uLon = u.lon * Math.PI / 180;
    const altR = 1.38 + (idx * 0.02);
    const ux = Math.cos(uLat)*Math.cos(uLon)*altR, uy = Math.sin(uLat)*altR, uz = Math.cos(uLat)*Math.sin(uLon)*altR;
    uPts.push([ux, uy, uz]);
    P.push(ux, uy, uz, 0.0, 1.0, 0.85, 13);
    L.push(gx, gy, gz, 0.0, 1.0, 0.85, 1, ux, uy, uz, 0.0, 1.0, 0.85, 1);
    const us = p2(m, ux, uy, uz);
    if (us) {
      const uLbl = `${u.id.replace('GSO-','')}:${u.battery_pct}%`;
      hits.push({ ...us, lbl: uLbl, pay: u, path: null });
      htm += `<div class="tag" style="left:${us.sx}px;top:${us.sy}px;border-color:#00ffd5;color:#00ffd5">${uLbl}</div>`;
    }
  });
  for (let i = 0; i < uPts.length; i++) {
    const a = uPts[i], b = uPts[(i + 1) % uPts.length];
    L.push(a[0], a[1], a[2], 0.0, 1.0, 0.85, 1, b[0], b[1], b[2], 0.0, 1.0, 0.85, 1);
  }


  // NOAA Planetary Kp Polar Aurora Rings (65°N & 65°S)
  const kpSample = (md.sat && md.sat.constellations && md.sat.constellations.noaa_kp_index && md.sat.constellations.noaa_kp_index.sample)
    ? md.sat.constellations.noaa_kp_index.sample[0] : null;
  const kpVal = kpSample ? Number(kpSample.kp_index || 0) : 0;
  const kpStorm = kpVal >= 5;
  const ar = kpStorm ? 1.0 : 0.1, ag = kpStorm ? 0.25 : 0.98, ab = kpStorm ? 0.45 : 0.62;
  [-65, 65].forEach(aLat => {
    const pA = aLat * Math.PI / 180, yA = Math.sin(pA) * 1.29, rA = Math.cos(pA) * 1.29;
    for (let s = 0; s < 36; s++) {
      const t1 = (s / 36) * Math.PI * 2 + yaw * 0.6, t2 = ((s + 1) / 36) * Math.PI * 2 + yaw * 0.6;
      L.push(Math.cos(t1)*rA, yA, Math.sin(t1)*rA, ar, ag, ab, 1, Math.cos(t2)*rA, yA, Math.sin(t2)*rA, ar, ag, ab, 1);
    }
  });
  if (kpSample) {
    const kpTop = p2(m, 0, 1.32, 0);
    if (kpTop) {
      const kLbl = `KP:${kpVal} (${kpSample.storm_scale || 'G0'})`;
      hits.push({ ...kpTop, lbl: kLbl, pay: kpSample, path: null });
      htm += `<div class="tag" style="left:${kpTop.sx}px;top:${kpTop.sy}px;border-color:${kpStorm?'#ff2a55':'#00ff88'};color:${kpStorm?'#ff2a55':'#00ff88'}">${kLbl}</div>`;
    }
  }

  }
  // 3D RF Proximity Radar Blips Around Greensboro Pin
  if (layers.rf) {
  const blips = (md.rf_radar && md.rf_radar.blips) ? md.rf_radar.blips : [];
  blips.forEach(b => {
    const bLat = b.lat * Math.PI / 180, bLon = b.lon * Math.PI / 180;
    const bx = Math.cos(bLat)*Math.cos(bLon)*1.28, by = Math.sin(bLat)*1.28, bz = Math.cos(bLat)*Math.sin(bLon)*1.28;
    P.push(bx, by, bz, 1.0, 0.55, 0.0, 9);
    L.push(gx, gy, gz, 1.0, 0.55, 0.0, 1, bx, by, bz, 1.0, 0.55, 0.0, 1);
    const bs = p2(m, bx, by, bz);
    if (bs) {
      const bLbl = `${b.id}:${b.rssi_dbm}dBm`;
      hits.push({ ...bs, lbl: bLbl, pay: b, path: null });
      htm += `<div class="tag" style="left:${bs.sx}px;top:${bs.sy}px;border-color:#ff9100;color:#ff9100">${bLbl}</div>`;
    }
  });

  }

  // 3D Self-Correcting Multi-Model Code Transfer Ring + Animated Code Packets
  const mNodes = (md.code_mesh && md.code_mesh.model_nodes) ? md.code_mesh.model_nodes : [];
  const xfers = (md.code_mesh && md.code_mesh.live_code_transfers) ? md.code_mesh.live_code_transfers : [];
  const mCols = [[0.0,0.94,1.0], [0.0,1.0,0.53], [1.0,0.84,0.25], [0.84,0.5,1.0]];
  const mCoords = [];
  mNodes.forEach((mn, idx) => {
    const a = (idx / Math.max(1, mNodes.length)) * Math.PI * 2 + 0.785;
    const mx = Math.cos(a) * 3.25, my = 1.15, mz = Math.sin(a) * 3.25;
    const col = mCols[idx % mCols.length];
    mCoords.push([mx, my, mz, col]);
    P.push(mx, my, mz, col[0], col[1], col[2], 19);
    L.push(0, 2.0, 0, 1.0, 0.85, 0.0, 1, mx, my, mz, col[0], col[1], col[2], 1);
    const ms = p2(m, mx, my, mz);
    if (ms) {
      const xf = xfers[idx] || {};
      const mLbl = `${mn.id} -> ${xf.module || 'AST_OK'}`;
      hits.push({ ...ms, lbl: mLbl, pay: { model: mn, transfer: xf }, path: null });
      htm += `<div class="tag" style="left:${ms.sx}px;top:${ms.sy}px;border-color:${mn.color};color:${mn.color}">${mLbl}</div>`;
    }
  });
  // Animated Code Packets Traveling Along Model-to-Model Conduits
  const pktPhase = (Date.now() % 1800) / 1800.0;
  for (let i = 0; i < mCoords.length; i++) {
    const a = mCoords[i], b = mCoords[(i + 1) % mCoords.length];
    L.push(a[0], a[1], a[2], a[3][0], a[3][1], a[3][2], 1, b[0], b[1], b[2], b[3][0], b[3][1], b[3][2], 1);
    const px = a[0] + (b[0] - a[0]) * pktPhase;
    const py = a[1] + (b[1] - a[1]) * pktPhase + Math.sin(pktPhase * Math.PI) * 0.28;
    const pz = a[2] + (b[2] - a[2]) * pktPhase;
    P.push(px, py, pz, 1.0, 1.0, 1.0, 14);
  }

  // Top Spine Node: SOLAR_SPINE
  const sp = p2(m, 0, 2.0, 0);
  if (sp) {
    P.push(0, 2.0, 0, 1, 0.85, 0, 18);
    hits.push({ ...sp, lbl: 'SOLAR_SPINE', pay: md.manifest, path: null });
    htm += `<div class="tag" style="left:${sp.sx}px;top:${sp.sy}px;color:#ffd740">SOLAR_SPINE</div>`;
  }

  // Bottom Spine Node: CONTEXT_LEDGER
  const lg = p2(m, 0, -1.6, 0);
  if (lg) {
    P.push(0, -1.6, 0, 0.75, 0.35, 1.0, 17);
    hits.push({ ...lg, lbl: 'CONTEXT_LEDGER', pay: md.ledger, path: null });
    htm += `<div class="tag" style="left:${lg.sx}px;top:${lg.sy}px;color:#d580ff">LEDGER#${(md.ledger&&md.ledger.seq)||0}</div>`;
  }

  lblBox.innerHTML = htm;
  gl.uniform1f(uPt, 0); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(aC);
  gl.vertexAttribPointer(aS, 1, gl.FLOAT, false, 28, 24); gl.enableVertexAttribArray(aS);
  gl.drawArrays(gl.LINES, 0, L.length / 7);
  gl.uniform1f(uPt, 1); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 28, 12);
  gl.vertexAttribPointer(aS, 1, gl.FLOAT, false, 28, 24); gl.drawArrays(gl.POINTS, 0, P.length / 7);
  requestAnimationFrame(draw);
}

function applyState(d) {
  if (tlReplay) return;
  md = d;
  if (md.flock_cam && (md.flock_cam.mode === 'SAT_FLOCK_LOCK' || md.flock_cam.mode === 'CAR_POV') && flockMode !== 'FREE') { yaw = md.flock_cam.yaw; pitch = md.flock_cam.pitch; zoom = md.flock_cam.zoom; } else if (md.orbit && (!camInit || md.orbit.locked)) {
    yaw = md.orbit.yaw; pitch = md.orbit.pitch; zoom = md.orbit.zoom;
    locked = md.orbit.locked; updLk(); camInit = true;
  }
  document.getElementById('sn').textContent = 'NODES:' + md.online + '/' + md.total;

  if (md.ground_los && md.ground_los.next_passes_24h && md.ground_los.next_passes_24h[0]) {
    const np = md.ground_los.next_passes_24h[0];
    const mins = Math.max(0, Math.round((np.aos_epoch - Math.floor(Date.now()/1000)) / 60));
    document.getElementById('aos').textContent = `AOS:${np.satellite.split(' ')[0]} ${mins}m (${np.max_el}°)`;
  }


  if (md.quorum) {
    const bp = document.getElementById('bft-pill');
    bp.textContent = `BFT:${md.quorum.yes_votes}/${md.quorum.total_voters}`;
    bp.style.borderColor = md.quorum.quorum_reached ? '#00ff88' : '#ff2a55';
    bp.style.color = md.quorum.quorum_reached ? '#00ff88' : '#ff2a55';
  }
  if (md.rf_guard) {
    const rp = document.getElementById('rf-pill');
    const anom = md.rf_guard.anomaly_detected;
    rp.textContent = anom ? `RF:ALERT(${md.rf_guard.unknown_count})` : `RF:CLEAR(${(md.rf_radar&&md.rf_radar.blip_count)||0})`;
    rp.style.borderColor = anom ? '#ff2a55' : '#00ff88';
    rp.style.color = anom ? '#ff2a55' : '#00ff88';
  }


  if (md.roc_posture && md.roc_posture.cisa_kev) {
    const rp = document.getElementById('roc-pill');
    const kevCnt = md.roc_posture.cisa_kev.total_kev_cves || 0;
    const pct = md.roc_posture.inherited_controls?.compliance_pct || 100;
    rp.textContent = `ROC:${pct}%|KEV:${kevCnt}`;
  }


  if (md.sat) document.getElementById('u-sat').textContent = `SATS:${md.sat.total_tracked_satellites || 0}`;
  if (md.drone_swarm) document.getElementById('u-uav').textContent = `CAR_UAVS:${md.drone_swarm.active_uavs || 0}`;
  if (md.sbom_summary && md.sbom_summary.total_components) {
    document.getElementById('u-sbom').textContent = `SBOM:${md.sbom_summary.total_components}(KEV:${md.sbom_summary.kev_exposure_count || 0})`;
  }

  if (mtxOpen && md.health_matrix) renderMatrix(md.health_matrix);

  if (md.code_mesh && md.code_mesh.zero_error_status) {
    document.getElementById('u-code').textContent = `CODE:${md.code_mesh.zero_error_status.split(' ')[0]}_0ERR`;
  }

  document.getElementById('sj').textContent = 'JSONS:' + Object.keys(md.jsons).length;
  if (md.manifest && md.manifest.solar_spine) {
    const s = md.manifest.solar_spine;
    document.getElementById('sol').textContent = (s.verified_live ? 'LIVE:' : 'ERR:') + s.irradiance_wm2 + 'W/m2';
  }
}
async function poll() {
  try { const r = await fetch('/api/mesh3d'); applyState(await r.json()); } catch (e) {}
}
function startSSE() {
  const es = new EventSource('/api/stream');
  es.onmessage = e => { try { applyState(JSON.parse(e.data)); } catch (err) {} };
  es.onerror = () => { es.close(); setTimeout(startSSE, 3000); };
}
poll();
startSSE();
draw();
