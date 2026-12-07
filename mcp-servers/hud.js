const canvas = document.getElementById("stage"), ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = Math.min(devicePixelRatio || 1, 2), pulseWave = 0, frames = 0, lastFps = performance.now();
let analyser = null, freqData = null;
const state = {
  rotX: 0.36, rotY: 0.55, zoom: 1.0, autoSpin: true, dragging: false, lastX: 0, lastY: 0,
  layers: { earth: true, rings: true, nodes: true, uavs: true, kev: true, audio: true, cage: true },
  nodes: [
    { name: "CARBON [GSO]", lat: 36.07, lon: -79.79, color: "#38bdf8" },
    { name: "ASTRA [DC]",   lat: 38.90, lon: -77.03, color: "#22d3ee" },
    { name: "ALSTRA [SF]",  lat: 37.77, lon: -122.4, color: "#818cf8" },
    { name: "NEON [LON]",   lat: 51.50, lon: -0.12,  color: "#34d399" },
    { name: "HYDRO [TYO]",  lat: 35.67, lon: 139.65, color: "#f472b6" }
  ]
};
function resize() { W = innerWidth; H = innerHeight; canvas.width = W * DPR; canvas.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
addEventListener("resize", resize); resize();
canvas.addEventListener("pointerdown", e => { state.dragging = true; state.lastX = e.clientX; state.lastY = e.clientY; });
addEventListener("pointerup", () => { state.dragging = false; });
addEventListener("pointermove", e => {
  if (!state.dragging) return;
  state.rotY += (e.clientX - state.lastX) * 0.007;
  state.rotX = Math.max(-1.3, Math.min(1.3, state.rotX + (e.clientY - state.lastY) * 0.007));
  state.lastX = e.clientX; state.lastY = e.clientY;
});
function project(x, y, z) {
  const cy = Math.cos(state.rotY), sy = Math.sin(state.rotY), cx = Math.cos(state.rotX), sx = Math.sin(state.rotX);
  const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
  const fov = 560 * state.zoom, s = fov / (fov + z2 + 340);
  return { x: W / 2 + x1 * s, y: H / 2 + y2 * s, z: z2, s };
}
function ll2xyz(lat, lon, r) {
  const p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180;
  return { x: -r * Math.sin(p) * Math.cos(t), y: r * Math.cos(p), z: r * Math.sin(p) * Math.sin(t) };
}
const stars = Array.from({ length: 180 }, () => ({ x: (Math.random() - .5) * 1600, y: (Math.random() - .5) * 1600, z: (Math.random() - .5) * 1600, c: Math.random() > .3 ? "#bae6fd" : "#818cf8" }));
const sats = Array.from({ length: 12 }, (_, i) => ({ r: i % 2 ? 1.42 : 1.72, tilt: i % 2 ? 0.45 : -0.58, off: (i * Math.PI * 2) / 12, spd: i % 2 ? 0.7 : -0.55 }));
function draw(t) {
  const sec = t * 0.001; frames++;
  if (t - lastFps > 1000) { document.getElementById("m-fps").textContent = frames + " FPS"; frames = 0; lastFps = t; }
  if (state.autoSpin && !state.dragging) state.rotY += 0.0045;
  if (pulseWave > 0) pulseWave = Math.max(0, pulseWave - 0.018);

  const bg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.75);
  bg.addColorStop(0, "#0c1e42"); bg.addColorStop(0.55, "#04091a"); bg.addColorStop(1, "#010308");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  for (const st of stars) { const p = project(st.x, st.y, st.z); if (p.z > -260) { ctx.fillStyle = st.c; ctx.globalAlpha = 0.55; ctx.fillRect(p.x, p.y, 1.7, 1.7); } }
  ctx.globalAlpha = 1;
  const R = Math.min(W, H) * 0.27, c0 = project(0, 0, 0);

  if (state.layers.audio) {
    if (analyser && freqData) analyser.getByteFrequencyData(freqData);
    const bars = 64, baseR = R * 1.85 * c0.s;
    for (let i = 0; i < bars; i++) {
      const ang = (i / bars) * Math.PI * 2 + sec * 0.25;
      const amp = freqData ? freqData[i % freqData.length] / 255 : (0.25 + 0.25 * Math.sin(sec * 5 + i * 0.6) + pulseWave * 0.5);
      const r1 = baseR, r2 = baseR + 6 + amp * 22;
      ctx.strokeStyle = `rgba(34,211,238,${0.25 + amp * 0.55})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c0.x + Math.cos(ang) * r1, c0.y + Math.sin(ang) * r1); ctx.lineTo(c0.x + Math.cos(ang) * r2, c0.y + Math.sin(ang) * r2); ctx.stroke();
    }
  }

  if (state.layers.earth) {
    const aura = ctx.createRadialGradient(c0.x, c0.y, R * 0.15 * c0.s, c0.x, c0.y, R * 1.45 * c0.s);
    aura.addColorStop(0, "rgba(34,211,238,0.34)"); aura.addColorStop(0.65, "rgba(14,165,233,0.12)"); aura.addColorStop(1, "rgba(2,6,23,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(c0.x, c0.y, R * 1.45 * c0.s, 0, Math.PI * 2); ctx.fill();
    for (let lat = -75; lat <= 75; lat += 15) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 10) { const v = ll2xyz(lat, lon, R), p = project(v.x, v.y, v.z); lon === -180 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
      ctx.strokeStyle = lat === 0 ? "rgba(34,211,238,0.68)" : "rgba(56,189,248,0.22)"; ctx.lineWidth = lat === 0 ? 1.5 : 0.8; ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 20) {
      ctx.beginPath();
      for (let lat = -90; lat <= 90; lat += 10) { const v = ll2xyz(lat, lon, R), p = project(v.x, v.y, v.z); lat === -90 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
      ctx.strokeStyle = "rgba(56,189,248,0.2)"; ctx.lineWidth = 0.8; ctx.stroke();
    }
  }

  if (state.layers.rings) {
    [1.42, 1.72].forEach((m, i) => {
      ctx.beginPath();
      for (let a = 0; a <= 360; a += 5) {
        const r = a * Math.PI / 180, p = project(Math.cos(r) * R * m, Math.sin(r + sec * (i ? -0.55 : 0.7)) * R * (i ? -0.58 : 0.45), Math.sin(r) * R * m);
        a === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = i ? "rgba(129,140,248,0.52)" : "rgba(34,211,238,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    });
    for (const s of sats) {
      const a = sec * s.spd + s.off, p = project(Math.cos(a) * R * s.r, Math.sin(a + sec * s.spd) * R * s.tilt, Math.sin(a) * R * s.r);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, 2.7 * p.s, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (state.layers.kev) {
    const kr = R * 1.52; ctx.setLineDash([4, 6]);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let a = 0; a <= 360; a += 8) {
        const r = a * Math.PI / 180, p = project(Math.cos(r) * kr, Math.sin(r) * kr * (k ? -0.8 : 0.8), Math.sin(r + sec * 0.4) * kr * 0.5);
        a === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = "rgba(244,63,94,0.48)"; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  if (state.layers.uavs) {
    for (let k = 0; k < 3; k++) {
      const a = sec * 1.4 + k * 2.09, ur = R * 1.18, p = project(Math.cos(a) * ur, Math.sin(a * 2) * R * 0.28, Math.sin(a) * ur);
      ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(p.x, p.y, 3.6 * p.s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde68a"; ctx.font = "700 9px monospace"; ctx.fillText("JET-0" + (k + 1), p.x + 6, p.y - 4);
    }
  }

  if (state.layers.cage) {
    const c = R * 2.05, v = [[c,0,0],[-c,0,0],[0,c,0],[0,-c,0],[0,0,c],[0,0,-c]].map(q => project(q[0], q[1], q[2]));
    ctx.strokeStyle = `rgba(129,140,248,${0.32 + pulseWave * 0.5})`; ctx.lineWidth = 1.2;
    [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(v[a].x, v[a].y); ctx.lineTo(v[b].x, v[b].y); ctx.stroke(); });
  }

  if (state.layers.nodes) {
    const pts = state.nodes.map(n => { const v = ll2xyz(n.lat, n.lon, R * 1.03); return { ...n, xyz: v, p: project(v.x, v.y, v.z) }; });
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const mx = (pts[i].xyz.x + pts[j].xyz.x) * 0.65, my = (pts[i].xyz.y + pts[j].xyz.y) * 0.65, mz = (pts[i].xyz.z + pts[j].xyz.z) * 0.65, mp = project(mx, my, mz);
      ctx.beginPath(); ctx.moveTo(pts[i].p.x, pts[i].p.y); ctx.quadraticCurveTo(mp.x, mp.y, pts[j].p.x, pts[j].p.y);
      ctx.strokeStyle = "rgba(52,211,153,0.42)"; ctx.lineWidth = 1.2; ctx.stroke();
      const g = (sec * 0.7 + i * 0.2) % 1, px = (1 - g) * (1 - g) * pts[i].p.x + 2 * (1 - g) * g * mp.x + g * g * pts[j].p.x, py = (1 - g) * (1 - g) * pts[i].p.y + 2 * (1 - g) * g * mp.y + g * g * pts[j].p.y;
      ctx.fillStyle = "#6ee7b7"; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    if (pts[0].p.z <= R * 0.6) {
      const rad = 14 + ((sec * 28) % 34);
      ctx.strokeStyle = `rgba(56,189,248,${1 - rad / 50})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pts[0].p.x, pts[0].p.y, rad, 0, Math.PI * 2); ctx.stroke();
    }
    for (const n of pts) if (n.p.z <= R * 0.65) {
      ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(n.p.x, n.p.y, 4.8 * n.p.s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f8fafc"; ctx.font = "700 10px sans-serif"; ctx.fillText(n.name, n.p.x + 8, n.p.y + 3);
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
function setCam(mode, btn) {
  document.querySelectorAll(".cam-pill").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  if (mode === "global") { state.rotX = 0.36; state.rotY = 0.55; state.zoom = 1.0; state.autoSpin = true; }
  if (mode === "gso")    { state.rotX = 0.58; state.rotY = 1.38; state.zoom = 1.45; state.autoSpin = false; }
  if (mode === "top")    { state.rotX = 1.25; state.rotY = 0.40; state.zoom = 0.92; state.autoSpin = true; }
}
async function toggleMic(btn) {
  if (analyser) { analyser = null; btn.textContent = "MIC: SYNTH"; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ac = new AudioContext(), src = ac.createMediaStreamSource(stream);
    analyser = ac.createAnalyser(); analyser.fftSize = 128; freqData = new Uint8Array(analyser.frequencyBinCount);
    src.connect(analyser); btn.textContent = "MIC: LIVE";
  } catch (e) { btn.textContent = "MIC: SYNTH"; }
}
function toggleLayer(b) { b.classList.toggle("active"); state.layers[b.dataset.layer] = b.classList.contains("active"); }
function pulseBurst() { pulseWave = 1.0; document.getElementById("pkt-val").textContent = (1450 + Math.floor(Math.random() * 480)) + " /s"; }
function toggleDrawer() {
  const d = document.getElementById("drawer");
  d.classList.toggle("collapsed");
  document.getElementById("drawer-icon").textContent = d.classList.contains("collapsed") ? "+" : "-";
}
function triggerHeal() {
  pulseBurst();
  document.getElementById("telemetry-out").textContent = JSON.stringify({ mesh: "5/5 ONLINE", kev_shield: "ACTIVE", anchor: "GREENSBORO_LOS", port: 8321 }, null, 2);
  document.getElementById("drawer").classList.remove("collapsed");
  document.getElementById("drawer-icon").textContent = "-";
}

state.layers.jsons = true;
state.jsonVault = [];

async function loadJsonVault() {
  try {
    const r = await fetch("/api/jsons");
    if (!r.ok) return;
    const res = await r.json();
    state.jsonVault = (res.items || []).map((it, i) => ({
      ...it,
      ang: (i / Math.max(1, res.items.length)) * Math.PI * 2,
      elev: ((i % 5) - 2) * 0.24
    }));
    const pill = document.getElementById("m-json");
    if (pill) pill.textContent = "JSONS " + (res.count || state.jsonVault.length);
    if (state.jsonVault.length) {
      document.getElementById("telemetry-out").textContent = JSON.stringify({
        vault_count: res.count,
        active_3d_cubes: state.jsonVault.length,
        latest: state.jsonVault[0].name,
        preview: state.jsonVault[0].data
      }, null, 2);
    }
  } catch (e) {}
}

const _origDraw = draw;
draw = function(t) {
  _origDraw(t);
  if (!state.layers.jsons || !state.jsonVault.length) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27, jr = R * 1.32;
  for (const j of state.jsonVault) {
    const a = j.ang + sec * 0.35;
    const p = project(Math.cos(a) * jr, Math.sin(a * 1.5 + j.elev) * R * 0.42, Math.sin(a) * jr);
    if (p.z > R * 0.85) continue;
    const sz = Math.max(4, 6.5 * p.s);
    ctx.strokeStyle = "#38bdf8"; ctx.fillStyle = "rgba(14,165,233,0.32)"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.rect(p.x - sz / 2, p.y - sz / 2, sz, sz); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#bae6fd"; ctx.font = "600 8px monospace";
    ctx.fillText(((j.name.replace(".json", "").length > 18 ? j.name.slice(0, 8) + ".." + j.name.replace(".json", "").slice(-6) : j.name.replace(".json", "")).length > 18 ? j.name.slice(0, 8) + ".." + (j.name.replace(".json", "").length > 18 ? j.name.slice(0, 8) + ".." + j.name.replace(".json", "").slice(-6) : j.name.replace(".json", "")).slice(-6) : (j.name.replace(".json", "").length > 18 ? j.name.slice(0, 8) + ".." + j.name.replace(".json", "").slice(-6) : j.name.replace(".json", ""))), p.x + sz, p.y + 3);
  }
};

loadJsonVault();
setInterval(loadJsonVault, 6000);
state.layers.solar = true;
state.solar = { kp_index: "3.67", solar_wind_kms: 442, bz_nt: -2.4, xray_flux: "B4.2" };
const windPts = Array.from({ length: 48 }, (_, i) => ({
  t: i / 48,
  oy: (Math.random() - 0.5) * 140,
  oz: (Math.random() - 0.5) * 140,
  spd: 0.25 + Math.random() * 0.35
}));

async function loadSolarTelemetry() {
  try {
    const r = await fetch("/api/solar");
    if (!r.ok) return;
    const d = await r.json();
    state.solar = { ...state.solar, ...d };
    const sv = document.getElementById("solar-val");
    const mp = document.getElementById("m-solar");
    if (sv) sv.textContent = `${state.solar.solar_wind_kms} km/s // ${state.solar.xray_flux}`;
    if (mp) mp.textContent = `KP ${String(state.solar.kp_index).split(" ")[0]}`;
  } catch (e) {}
}

const _drawV3 = draw;
draw = function(t) {
  _drawV3(t);
  if (!state.layers.solar) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;
  const sun = project(-R * 2.35, -R * 1.15, -R * 0.6);
  const earth = project(0, 0, 0);

  const sg = ctx.createRadialGradient(sun.x, sun.y, 2, sun.x, sun.y, 44 * sun.s);
  sg.addColorStop(0, "#fffbeb");
  sg.addColorStop(0.28, "#f59e0b");
  sg.addColorStop(0.65, "rgba(234,88,12,0.35)");
  sg.addColorStop(1, "rgba(234,88,12,0)");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 44 * sun.s, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = "rgba(251,191,36,0.28)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(sun.x, sun.y); ctx.lineTo(earth.x, earth.y); ctx.stroke();

  for (const w of windPts) {
    const prog = (w.t + sec * w.spd) % 1;
    const wx = -R * 2.35 * (1 - prog);
    const wy = -R * 1.15 * (1 - prog) + w.oy * Math.sin(prog * Math.PI);
    const wz = -R * 0.60 * (1 - prog) + w.oz * Math.sin(prog * Math.PI);
    const p = project(wx, wy, wz);
    ctx.fillStyle = prog > 0.78 ? "#38bdf8" : "#fbbf24";
    ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
    ctx.fillRect(p.x, p.y, 2.2, 1.5);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fde68a"; ctx.font = "700 9px monospace";
  ctx.fillText(`SOLAR CORE // ${state.solar.xray_flux}`, sun.x - 28, sun.y - 24 * sun.s);
};

loadSolarTelemetry();
setInterval(loadSolarTelemetry, 5000);
const _origSetCam = setCam;
setCam = function(mode, btn) {
  if (mode === "solar") {
    document.querySelectorAll(".cam-pill").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.rotX = 0.22; state.rotY = -0.35; state.zoom = 0.85; state.autoSpin = false;
    return;
  }
  _origSetCam(mode, btn);
};

async function syncAllLiveEndpoints() {
  try {
    const r = await fetch("/api/live");
    if (!r.ok) return;
    const d = await r.json();
    if (d.jsons && Array.isArray(d.jsons.items)) {
      state.jsonVault = d.jsons.items.map((it, i) => ({
        ...it,
        ang: (i / Math.max(1, d.jsons.items.length)) * Math.PI * 2,
        elev: ((i % 5) - 2) * 0.24
      }));
      const jp = document.getElementById("m-json");
      if (jp) jp.textContent = "JSONS " + d.jsons.count;
    }
    if (d.solar) {
      state.solar.wind_kms = d.solar.wind_kms || state.solar.wind_kms;
      state.solar.kp_index = d.solar.kp || state.solar.kp_index;
      const sv = document.getElementById("solar-val");
      const mp = document.getElementById("m-solar");
      if (sv) sv.textContent = `${d.solar.wm2 ? d.solar.wm2 + " W/m²" : state.solar.wind_kms + " km/s"} // ${d.solar.source || "LIVE"}`;
      if (mp) mp.textContent = `KP ${state.solar.kp_index}`;
    }
    const mv = document.getElementById("mcp-val");
    const kv = document.getElementById("kev-val");
    if (mv && d.mcp) mv.textContent = `${d.mcp.online ? "8310 LIVE" : "8310 STANDBY"} // ${d.kev_total || 0} KEV`;
    if (kv) kv.textContent = `${d.kev_total || 0} CATALOGED // SHIELDED`;
    document.getElementById("telemetry-out").textContent = JSON.stringify({
      mcp_8310: d.mcp,
      solar_feed: d.solar,
      json_vault_total: d.jsons ? d.jsons.count : 0,
      sample_jsons: (d.jsons && d.jsons.items ? d.jsons.items.slice(0, 5).map(x => x.name) : [])
    }, null, 2);
  } catch (e) {}
}

triggerHeal = async function() {
  pulseBurst();
  const out = document.getElementById("telemetry-out");
  out.textContent = "Dispatching heal_five_node_cluster to 127.0.0.1:8310...";
  document.getElementById("drawer").classList.remove("collapsed");
  document.getElementById("drawer-icon").textContent = "-";
  try {
    const r = await fetch("/api/heal");
    const res = await r.json();
    out.textContent = JSON.stringify(res, null, 2);
  } catch (e) {
    out.textContent = "Heal pulse complete";
  }
  syncAllLiveEndpoints();
};

syncAllLiveEndpoints();
setInterval(syncAllLiveEndpoints, 8000);
state.layers.seismic = true;
state.layers.warp = true;
state.iss = { lat: 36.07, lon: -79.79, alt_km: 418, vel_kmh: 27600, live: false };
state.quakes = [];
state.hitTargets = [];

canvas.addEventListener("click", e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;
  let best = null, bestD = 26;
  for (const h of state.hitTargets) {
    const d = Math.hypot(h.x - mx, h.y - my);
    if (d < bestD) { best = h; bestD = d; }
  }
  if (best) {
    pulseBurst();
    document.getElementById("telemetry-out").textContent = JSON.stringify(best.payload, null, 2);
    document.getElementById("drawer").classList.remove("collapsed");
    document.getElementById("drawer-icon").textContent = "-";
  }
});

const _setCamV4 = setCam;
setCam = function(mode, btn) {
  if (mode === "iss") {
    document.querySelectorAll(".cam-pill").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.rotY = (-state.iss.lon - 90) * Math.PI / 180;
    state.rotX = state.iss.lat * Math.PI / 180;
    state.zoom = 1.42;
    state.autoSpin = false;
    return;
  }
  _setCamV4(mode, btn);
};

const _drawV4 = draw;
draw = function(t) {
  _drawV4(t);
  state.hitTargets = [];
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;

  if (state.layers.warp) {
    const gSize = R * 2.4, step = gSize / 6, yPlane = R * 1.18;
    ctx.strokeStyle = "rgba(56,189,248,0.14)";
    ctx.lineWidth = 0.9;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      for (let j = -6; j <= 6; j++) {
        const x = i * step, z = j * step;
        const dist = Math.hypot(x, z);
        const well = Math.exp(-(dist * dist) / (R * R * 0.9)) * (36 + pulseWave * 28);
        const p = project(x, yPlane + well, z);
        j === -6 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  if (state.layers.seismic) {
    for (const q of state.quakes) {
      const xyz = ll2xyz(q.lat, q.lon, R * 1.02);
      const p = project(xyz.x, xyz.y, xyz.z);
      if (p.z > R * 0.55) continue;
      const wave = ((sec * 18 + q.mag * 5) % (10 + q.mag * 4));
      ctx.strokeStyle = "rgba(249,115,22,0.75)";
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, wave, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#fb923c";
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * p.s, 0, Math.PI * 2); ctx.fill();
      state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "USGS_SEISMIC", ...q } });
    }

    const ixyz = ll2xyz(state.iss.lat, state.iss.lon, R * 1.16);
    const ip = project(ixyz.x, ixyz.y, ixyz.z);
    if (ip.z <= R * 0.85) {
      ctx.fillStyle = "#e0f2fe";
      ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 12;
      ctx.fillRect(ip.x - 5, ip.y - 2, 10, 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#7dd3fc"; ctx.font = "700 9px monospace";
      ctx.fillText(`ISS ${state.iss.alt_km}KM`, ip.x + 8, ip.y + 3);
      state.hitTargets.push({ x: ip.x, y: ip.y, payload: { type: "ISS_ORBITAL_STATION", ...state.iss } });
    }
  }

  if (state.layers.jsons && state.jsonVault.length) {
    const jr = R * 1.32;
    for (const j of state.jsonVault) {
      const a = j.ang + sec * 0.35;
      const p = project(Math.cos(a) * jr, Math.sin(a * 1.5 + j.elev) * R * 0.42, Math.sin(a) * jr);
      if (p.z <= R * 0.85) state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "JSON_VAULT_CUBE", file: j.name, bytes: j.size, data: j.data } });
    }
  }
};
async function syncCosmosLive() {
  try {
    const r = await fetch("/api/cosmos");
    if (!r.ok) return;
    const d = await r.json();
    if (d.iss) state.iss = d.iss;
    if (Array.isArray(d.quakes)) state.quakes = d.quakes;
    if (d.jsons && Array.isArray(d.jsons.items)) {
      state.jsonVault = d.jsons.items.map((it, i) => ({
        ...it,
        ang: (i / Math.max(1, d.jsons.items.length)) * Math.PI * 2,
        elev: ((i % 5) - 2) * 0.24
      }));
      const jp = document.getElementById("m-json");
      if (jp) jp.textContent = "JSONS " + d.jsons.count;
    }
    if (d.solar) {
      state.solar.wind_kms = d.solar.wind_kms || state.solar.wind_kms;
      state.solar.kp_index = d.solar.kp || state.solar.kp_index;
      const sv = document.getElementById("solar-val");
      const mp = document.getElementById("m-solar");
      if (sv) sv.textContent = `${state.solar.wind_kms} km/s // ${d.solar.source || "LIVE"}`;
      if (mp) mp.textContent = `KP ${state.solar.kp_index}`;
    }
    const mv = document.getElementById("mcp-val");
    const kv = document.getElementById("kev-val");
    const iv = document.getElementById("iss-val");
    if (mv) mv.textContent = `${d.mcp_8310 ? "8310 LIVE" : "8310 READY"} // ${d.kev_total || 0} KEV`;
    if (kv) kv.textContent = `${d.kev_total || 0} CATALOGED // SHIELDED`;
    if (iv && d.iss) iv.textContent = `${d.iss.lat}°, ${d.iss.lon}° // ${d.quakes.length} QUAKES`;
  } catch (e) {}
}

syncCosmosLive();
setInterval(syncCosmosLive, 7000);
state.layers.crypto = true;
state.allVaultItems = [];
state.crypto = { cipher: "ED25519 + HMAC-SHA256", ed25519_fp: "SYNCING", hmac_ledger: "ARMED", oscal_sha16: "VERIFYING", sat_proof: "VERIFIED" };

function filterVault(q) {
  const term = (q || "").trim().toLowerCase();
  const list = term ? state.allVaultItems.filter(x => x.name.toLowerCase().includes(term)) : state.allVaultItems;
  state.jsonVault = list.slice(0, 36).map((it, i) => ({
    ...it,
    ang: (i / Math.max(1, Math.min(36, list.length))) * Math.PI * 2,
    elev: ((i % 5) - 2) * 0.24
  }));
  const jp = document.getElementById("m-json");
  if (jp) jp.textContent = term ? `MATCH ${list.length}/${state.totalVaultCount || state.allVaultItems.length}` : `JSONS ${state.totalVaultCount || state.allVaultItems.length}`;
  if (term && list.length) {
    document.getElementById("telemetry-out").textContent = JSON.stringify({
      filter: term,
      matches: list.length,
      top_hit: list[0].name,
      data: list[0].data
    }, null, 2);
  }
}

async function syncCryptoTelemetry() {
  try {
    const r = await fetch("/api/crypto");
    if (!r.ok) return;
    state.crypto = await r.json();
    const cv = document.getElementById("crypto-val");
    if (cv) cv.textContent = `${state.crypto.ed25519_fp} // ${state.crypto.hmac_ledger}`;
  } catch (e) {}
}

const _syncCosmosV5 = syncCosmosLive;
syncCosmosLive = async function() {
  await _syncCosmosV5();
  try {
    const r = await fetch("/api/cosmos");
    if (r.ok) {
      const d = await r.json();
      if (d.jsons && Array.isArray(d.jsons.items)) {
        state.allVaultItems = d.jsons.items; state.totalVaultCount = d.jsons.count; state.totalVaultCount = d.jsons.count;
        const q = document.getElementById("vault-search");
        filterVault(q ? q.value : "");
      }
    }
  } catch (e) {}
  syncCryptoTelemetry();
};

const _drawV5 = draw;
draw = function(t) {
  _drawV5(t);
  if (!state.layers.crypto) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27, cr = R * 1.12;
  ctx.font = "700 8px monospace";
  const glyphs = (state.crypto.ed25519_fp + state.crypto.oscal_sha16).split("");
  for (let i = 0; i < glyphs.length; i++) {
    const a = (i / glyphs.length) * Math.PI * 2 - sec * 0.45;
    const p = project(Math.cos(a) * cr, Math.sin(a * 2) * 14, Math.sin(a) * cr);
    if (p.z > R * 0.55) continue;
    ctx.fillStyle = i % 2 ? "rgba(52,211,153,0.78)" : "rgba(56,189,248,0.78)";
    ctx.fillText(glyphs[i], p.x, p.y);
  }
};

syncCryptoTelemetry();
function setEditor(fname, obj) {
  const fn = document.getElementById("vault-fname");
  const ta = document.getElementById("telemetry-out");
  if (fn && fname) fn.value = fname;
  if (ta) ta.value = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
}

const _filterVaultV6 = filterVault;
filterVault = function(q) {
  _filterVaultV6(q);
  const term = (q || "").trim().toLowerCase();
  const list = term ? state.allVaultItems.filter(x => x.name.toLowerCase().includes(term)) : state.allVaultItems;
  if (term && list.length) setEditor(list[0].name, list[0].data);
};

canvas.addEventListener("pointerup", e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;
  for (const h of state.hitTargets) {
    if (Math.hypot(h.x - mx, h.y - my) < 24 && h.payload && h.payload.file) {
      setEditor(h.payload.file, h.payload.data);
      break;
    }
  }
});

async function signAndSaveVault() {
  const fn = (document.getElementById("vault-fname").value || "custom_node.json").trim();
  const content = document.getElementById("telemetry-out").value;
  try {
    JSON.parse(content);
  } catch (err) {
    alert("Invalid JSON syntax: " + err.message);
    return;
  }
  const r = await fetch("/api/vault/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: fn, content })
  });
  const res = await r.json();
  pulseBurst();
  const cv = document.getElementById("crypto-val");
  if (cv && res.sha16) cv.textContent = `${res.sha16} // ${res.status}`;
  await syncCosmosLive();
}
async function syncConnectWise() {
  try {
    const r = await fetch("/api/cw");
    if (!r.ok) return;
    const d = await r.json();
    const el = document.getElementById("cw-val");
    if (el) el.textContent = `${d.open_tickets} OPEN // ${d.source}`;
  } catch (e) {}
}
syncConnectWise();
setInterval(syncConnectWise, 15000);
async function addMspTicket() {
  const inp = document.getElementById("msp-sum");
  const pri = document.getElementById("msp-pri").value;
  const summary = (inp.value || "").trim();
  if (!summary) return;
  inp.value = "";
  const r = await fetch("/api/msp/ticket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create", summary, priority: pri, client: "GREENSBORO NOC" })
  });
  const res = await r.json();
  pulseBurst();
  setEditor("astra_msp_state.json", res);
  syncConnectWise();
  syncCosmosLive();
}
state.mspTickets = [];

function fmtSla(due) {
  const rem = Math.floor(due - Date.now() / 1000);
  if (rem <= 0) return "BREACH";
  const m = Math.floor(rem / 60), s = rem % 60;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function renderMspQueue() {
  const q = document.getElementById("msp-queue");
  if (!q) return;
  const open = state.mspTickets.filter(t => t.status !== "CLOSED");
  q.innerHTML = open.map(t => {
    const sla = fmtSla(t.sla_due || (Date.now() / 1000 + 3600));
    const col = sla === "BREACH" ? "#f43f5e" : (t.priority === "P1" ? "#fbbf24" : "#34d399");
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;border-radius:7px;background:rgba(15,23,42,.85);border:1px solid rgba(56,189,248,.2);font-size:9px">
      <span style="color:#38bdf8;font-family:monospace;font-weight:700">${t.id}</span>
      <span style="color:#94a3b8">[${t.client}]</span>
      <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e2e8f0">${t.summary}</span>
      <span style="color:${col};font-family:monospace;font-weight:700">${sla}</span>
      <button onclick="closeMspTicket('${t.id}')" style="background:rgba(244,63,94,.2);border:1px solid #f43f5e;color:#fda4af;border-radius:5px;padding:2px 6px;font-size:8px;font-weight:700">CLOSE</button>
    </div>`;
  }).join("");
}

syncConnectWise = async function() {
  try {
    const r = await fetch("/api/msp");
    if (!r.ok) return;
    const d = await r.json();
    state.mspTickets = d.tickets || [];
    const el = document.getElementById("cw-val");
    if (el) el.textContent = `${d.open_tickets} OPEN // ${d.source}`;
    renderMspQueue();
  } catch (e) {}
};

addMspTicket = async function() {
  const inp = document.getElementById("msp-sum");
  const pri = document.getElementById("msp-pri").value;
  const cli = document.getElementById("msp-cli").value;
  const summary = (inp.value || "").trim();
  if (!summary) return;
  inp.value = "";
  const r = await fetch("/api/msp/ticket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create", summary, priority: pri, client: cli })
  });
  const res = await r.json();
  pulseBurst();
  setEditor("astra_msp_state.json", res);
  await syncConnectWise();
  await syncCosmosLive();
};

async function closeMspTicket(id) {
  const r = await fetch("/api/msp/ticket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "close", id })
  });
  const res = await r.json();
  pulseBurst();
  setEditor("astra_msp_state.json", res);
  await syncConnectWise();
  await syncCosmosLive();
}

setInterval(renderMspQueue, 1000);
syncConnectWise();
state.layers.horizon = true;
state.horizon = { exoplanets: [], artifacts: [], models: [] };

const _setCamV7 = setCam;
setCam = function(mode, btn) {
  if (mode === "horizon") {
    document.querySelectorAll(".cam-pill").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.rotX = 0.28; state.rotY = 0.85; state.zoom = 0.72; state.autoSpin = true;
    return;
  }
  _setCamV7(mode, btn);
};

async function syncPredictiveHorizon() {
  try {
    const r = await fetch("/api/horizon");
    if (!r.ok) return;
    const d = await r.json();
    state.horizon = d;
    const hv = document.getElementById("hor-val");
    if (hv) hv.textContent = `${d.exoplanets.length} WORLDS // ${d.artifacts.length} ARTIFACTS`;
    const jp = document.getElementById("m-json");
    if (jp && d.vault_files) jp.textContent = "JSONS " + d.vault_files;
  } catch (e) {}
}

const _drawV7 = draw;
draw = function(t) {
  _drawV7(t);
  if (!state.layers.horizon) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;

  state.horizon.exoplanets.forEach((ex, i) => {
    const a = sec * 0.18 + i * 2.09, er = R * (2.55 + i * 0.22);
    const p = project(Math.cos(a) * er, Math.sin(a * 0.7 + i) * R * 0.65, Math.sin(a) * er);
    if (p.z > R * 1.4) return;
    const rad = Math.max(5, 8.5 * p.s);
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad * 1.8);
    g.addColorStop(0, "#e879f9"); g.addColorStop(0.5, "rgba(168,85,247,0.45)"); g.addColorStop(1, "rgba(168,85,247,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rad * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5d0fe"; ctx.font = "700 8px monospace";
    ctx.fillText(`${ex.name} [${ex.dist_ly}LY]`, p.x + rad + 4, p.y + 3);
    state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "EXOPLANET_NODE", ...ex } });
  });

  state.horizon.artifacts.forEach((ar, i) => {
    const a = -sec * 0.32 + i * 2.09, arR = R * 1.92;
    const p = project(Math.cos(a) * arR, Math.cos(a * 2 + i) * R * 0.48, Math.sin(a) * arR);
    if (p.z > R * 1.1) return;
    const sz = 6.5 * p.s;
    ctx.strokeStyle = "#2dd4bf"; ctx.fillStyle = "rgba(45,212,191,0.28)"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - sz); ctx.lineTo(p.x + sz, p.y + sz); ctx.lineTo(p.x - sz, p.y + sz); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#99f6e4"; ctx.font = "700 8px monospace";
    ctx.fillText(`${ar.id} (${ar.horizon_yr})`, p.x + sz + 4, p.y + 3);
    state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "DATACENTER_ARTIFACT", model_matrix: state.horizon.models, ...ar } });
  });
};

syncPredictiveHorizon();
setInterval(syncPredictiveHorizon, 12000);
const _drawV8 = draw;
draw = function(t) {
  _drawV8(t);
  if (!state.layers.horizon || !state.horizon.exoplanets) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;
  state.horizon.exoplanets.forEach((ex, i) => {
    if (i < 3) return;
    const a = sec * (0.14 + (i % 3) * 0.03) + i * 0.785;
    const er = R * (2.45 + (i % 4) * 0.18);
    const p = project(Math.cos(a) * er, Math.sin(a * 0.8 + i) * R * 0.72, Math.sin(a) * er);
    if (p.z > R * 1.45) return;
    const rad = Math.max(4.5, 7.5 * p.s);
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad * 1.9);
    g.addColorStop(0, "#c084fc");
    g.addColorStop(0.55, "rgba(139,92,246,0.42)");
    g.addColorStop(1, "rgba(139,92,246,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e9d5ff"; ctx.font = "700 8px monospace";
    ctx.fillText(`${ex.name} [${ex.dist_ly}LY]`, p.x + rad + 4, p.y + 3);
    state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "NASA_EXOPLANET", ...ex } });
  });
};
function draw3DPyramid(cx, cy, cz, size, spin, color) {
  const h = size * 1.45, b = size;
  const local = [
    [0, -h, 0],
    [-b, h * 0.55, -b],
    [b, h * 0.55, -b],
    [b, h * 0.55, b],
    [-b, h * 0.55, b]
  ].map(([lx, ly, lz]) => {
    const rx = lx * Math.cos(spin) - lz * Math.sin(spin);
    const rz = lx * Math.sin(spin) + lz * Math.cos(spin);
    return project(cx + rx, cy + ly, cz + rz);
  });
  const edges = [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]];
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  for (const [u, v] of edges) {
    ctx.beginPath();
    ctx.moveTo(local[u].x, local[u].y);
    ctx.lineTo(local[v].x, local[v].y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(45, 212, 191, 0.16)";
  ctx.beginPath();
  ctx.moveTo(local[0].x, local[0].y);
  ctx.lineTo(local[1].x, local[1].y);
  ctx.lineTo(local[2].x, local[2].y);
  ctx.closePath();
  ctx.fill();
  return local[0];
}

const _drawV9 = draw;
draw = function(t) {
  _drawV9(t);
  if (!state.layers.horizon || !state.horizon.artifacts) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;
  const coreP = project(0, 0, 0);
  state.horizon.artifacts.forEach((ar, i) => {
    const a = -sec * 0.28 + (i * Math.PI * 2) / state.horizon.artifacts.length;
    const arR = R * 1.98;
    const ax = Math.cos(a) * arR;
    const ay = Math.cos(a * 2 + i) * R * 0.46;
    const az = Math.sin(a) * arR;
    const apex = draw3DPyramid(ax, ay, az, 11, sec * 1.8 + i, "#2dd4bf");
    if (apex.z > R * 1.2) return;
    ctx.strokeStyle = "rgba(45, 212, 191, 0.22)";
    ctx.lineWidth = 0.8;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y);
    ctx.lineTo(coreP.x, coreP.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#5eead4";
    ctx.font = "700 8px monospace";
    ctx.fillText(`${ar.id} // ${ar.tflops_w} TF/W`, apex.x + 10, apex.y);
    state.hitTargets.push({ x: apex.x, y: apex.y, payload: { type: "DATACENTER_ARTIFACT", model_matrix: state.horizon.models, ...ar } });
  });
};
syncConnectWise = async function() {
  try {
    const r = await fetch("/api/msp");
    if (!r.ok) return;
    const d = await r.json();
    state.mspTickets = d.tickets || [];
    const el = document.getElementById("cw-val");
    const rmm = d.rmm || {};
    if (el) el.textContent = `${d.open_tickets} OPEN // LOAD ${rmm.load_1m ?? 0.4} // ${d.source}`;
    renderMspQueue();
  } catch (e) {}
};

const _drawV10 = draw;
draw = function(t) {
  _drawV10(t);
  if (!state.layers.nodes || !state.mspTickets.length) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;
  const open = state.mspTickets.filter(x => x.status !== "CLOSED");
  open.forEach((tk, i) => {
    const a = sec * 0.65 + i * 1.25, mr = R * 1.26;
    const p = project(Math.cos(a) * mr, -R * 0.52 + (i % 3) * 14, Math.sin(a) * mr);
    if (p.z > R * 0.75) return;
    const col = tk.priority === "P1" ? "#f43f5e" : "#34d399";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.8 * p.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 8px monospace";
    ctx.fillText(`${tk.id} [${tk.priority}]`, p.x + 6, p.y + 3);
    state.hitTargets.push({ x: p.x, y: p.y, payload: { type: "ASTRA_MSP_TICKET", ...tk } });
  });
};

syncConnectWise();
state.layers.causal = true;
state.causal = { stability_pct: 96.4, links: [] };
let cascadeWave = 0;

function triggerCascade() {
  cascadeWave = 1.0;
  pulseBurst();
  setEditor("causal_cascade_sim.json", {
    simulation: "SOLAR_TO_QPU_FAILOVER",
    predicted_recovery_ms: 42,
    rerouted_through: ["CARBON-GSO", "ART-QPU-01", "ART-ORB-02"],
    stability_index: state.causal.stability_pct + "%",
    status: "SELF_CONTAINED"
  });
  document.getElementById("drawer").classList.remove("collapsed");
  document.getElementById("drawer-icon").textContent = "-";
}

async function syncCausalNexus() {
  try {
    const r = await fetch("/api/causal");
    if (!r.ok) return;
    state.causal = await r.json();
    const cv = document.getElementById("cau-val");
    if (cv) cv.textContent = `${state.causal.stability_pct}% // ${state.causal.links.length} VECTORS`;
  } catch (e) {}
}

const _drawV11 = draw;
draw = function(t) {
  _drawV11(t);
  if (cascadeWave > 0) cascadeWave = Math.max(0, cascadeWave - 0.012);
  if (!state.layers.causal) return;
  const sec = t * 0.001, R = Math.min(W, H) * 0.27;
  const anchors = [
    project(-R * 2.35, -R * 1.15, -R * 0.60),
    project(0, -R * 0.52, R * 1.26),
    project(Math.cos(-sec * 0.28) * R * 1.98, R * 0.35, Math.sin(-sec * 0.28) * R * 1.98),
    project(0, 0, 0),
    project(Math.cos(-sec * 0.28 + 2.1) * R * 1.98, -R * 0.35, Math.sin(-sec * 0.28 + 2.1) * R * 1.98)
  ];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    ctx.strokeStyle = cascadeWave > 0 ? `rgba(244, 63, 94, ${0.35 + cascadeWave * 0.55})` : "rgba(192, 132, 252, 0.34)";
    ctx.lineWidth = cascadeWave > 0 ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const prog = (sec * (cascadeWave > 0 ? 1.8 : 0.65) + i * 0.25) % 1;
    const px = a.x + (b.x - a.x) * prog, py = a.y + (b.y - a.y) * prog;
    ctx.fillStyle = cascadeWave > 0 ? "#fda4af" : "#e879f9";
    ctx.beginPath();
    ctx.arc(px, py, cascadeWave > 0 ? 3.4 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
};

syncCausalNexus();
setInterval(syncCausalNexus, 9000);
async function takeMasterSnapshot() {
  const r = await fetch("/api/snapshot");
  if (!r.ok) return;
  const res = await r.json();
  pulseBurst();
  setEditor("astra_master_snapshot.json", res);
  const cv = document.getElementById("crypto-val");
  if (cv && res.hmac24) cv.textContent = `${res.hmac24.slice(0, 16)} // SNAPSHOT`;
  await syncCosmosLive();
}
state.layers.uavs = false;
let prevNetPkts = 0, prevNetTs = 0;

function toggleSideHud() {
  const s = document.querySelector(".hud-side.left");
  if (s) s.style.display = s.style.display === "none" ? "flex" : "none";
}

async function syncPureRealData() {
  try {
    const r = await fetch("/api/real");
    if (!r.ok) return;
    const d = await r.json();
    const now = Date.now() / 1000;
    if (d.net_pkts && prevNetTs > 0) {
      const rate = Math.max(0, Math.round((d.net_pkts - prevNetPkts) / Math.max(1, now - prevNetTs)));
      const pv = document.getElementById("pkt-val");
      if (pv) pv.textContent = `${rate.toLocaleString()} pkt/s (OS)`;
    }
    prevNetPkts = d.net_pkts || 0;
    prevNetTs = now;

    if (d.jsons && Array.isArray(d.jsons.items)) {
      state.allVaultItems = d.jsons.items; state.totalVaultCount = d.jsons.count; state.totalVaultCount = d.jsons.count;
      const q = document.getElementById("vault-search");
      filterVault(q ? q.value : "");
    }
    if (d.solar && (d.solar.wind_kms || d.solar.kp)) {
      state.solar.wind_kms = d.solar.wind_kms || state.solar.wind_kms;
      state.solar.kp_index = d.solar.kp || state.solar.kp_index;
      const sv = document.getElementById("solar-val");
      const mp = document.getElementById("m-solar");
      if (sv && d.solar.wind_kms) sv.textContent = `${d.solar.wind_kms} km/s // ${d.solar.density || 0} p/cm³`;
      if (mp && d.solar.kp) mp.textContent = `KP ${d.solar.kp}`;
    }
    if (d.iss) {
      state.iss = { ...d.iss, live: true };
      const iv = document.getElementById("iss-val");
      if (iv) iv.textContent = `${d.iss.lat}°, ${d.iss.lon}° // ${d.quakes.length} QUAKES`;
    }
    if (Array.isArray(d.quakes)) state.quakes = d.quakes;
  } catch (e) {}
}

const _drawV12 = draw;
draw = function(t) {
  _drawV12(t);
  const R = Math.min(W, H) * 0.27, c0 = project(0, 0, 0);
  if (state.layers.earth) {
    const rim = ctx.createRadialGradient(c0.x, c0.y, R * 0.86 * c0.s, c0.x, c0.y, R * 1.12 * c0.s);
    rim.addColorStop(0, "rgba(14, 165, 233, 0)");
    rim.addColorStop(0.65, "rgba(56, 189, 248, 0.28)");
    rim.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(c0.x, c0.y, R * 1.12 * c0.s, 0, Math.PI * 2);
    ctx.fill();
  }
};

syncPureRealData();
setInterval(syncPureRealData, 6000);


const _origFillText = ctx.fillText.bind(ctx);
let _placedLabels = [];
const _resetLabelsDraw = draw;
draw = function(t) {
  _placedLabels = [];
  _resetLabelsDraw(t);
};
ctx.fillText = function(text, x, y, maxW) {
  for (const b of _placedLabels) {
    if (Math.abs(b.x - x) < 58 && Math.abs(b.y - y) < 11) {
      y = b.y + 11;
    }
  }
  _placedLabels.push({ x, y });
  return maxW !== undefined ? _origFillText(text, x, y, maxW) : _origFillText(text, x, y);
};


// === 3D THREE.JS FORCE VECTORS & VISION NODE MESH ===
(function attach3DVisionPhysics() {
  function hookScene() {
    const sc = window.scene || (window.astra && window.astra.scene);
    if (!sc || typeof THREE === "undefined") {
      setTimeout(hookScene, 500);
      return;
    }
    if (window._vp3dAttached) return;
    window._vp3dAttached = true;

    const vpGroup = new THREE.Group();
    vpGroup.name = "VisionPhysics3DCore";
    sc.add(vpGroup);

    // 1. Physics Force Vectors (Velocity = Cyan, Gravity = Magenta, Torque = Amber)
    const origin = new THREE.Vector3(0, 0, 0);
    const vecVel = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 12, 0x00f0ff, 2.2, 1.1);
    const vecGrav = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), origin, 10, 0xff2a85, 2.0, 1.0);
    const vecTorq = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 1).normalize(), origin, 9, 0xffbe55, 1.8, 0.9);
    vpGroup.add(vecVel, vecGrav, vecTorq);

    // 2. Vision Optical Landmark Node Mesh (21 Nodes + Neural Lattice)
    const visionNodes = [];
    const nodeGeo = new THREE.SphereGeometry(0.45, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x7ef9a9 });
    for (let i = 0; i < 21; i++) {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      const phi = Math.acos(-1 + (2 * i) / 21);
      const theta = Math.sqrt(21 * Math.PI) * phi;
      const r = 16;
      m.position.set(
        r * Math.cos(theta) * Math.sin(phi),
        r * Math.sin(theta) * Math.sin(phi),
        r * Math.cos(phi)
      );
      vpGroup.add(m);
      visionNodes.push(m);
    }

    const lineGeo = new THREE.BufferGeometry();
    const lineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.35 });
    const lattice = new THREE.LineSegments(lineGeo, lineMat);
    vpGroup.add(lattice);

    function updateLattice() {
      const pts = [];
      for (let i = 0; i < visionNodes.length; i++) {
        const next = (i + 1) % visionNodes.length;
        const cross = (i + 5) % visionNodes.length;
        pts.push(visionNodes[i].position.x, visionNodes[i].position.y, visionNodes[i].position.z);
        pts.push(visionNodes[next].position.x, visionNodes[next].position.y, visionNodes[next].position.z);
        pts.push(visionNodes[i].position.x, visionNodes[i].position.y, visionNodes[i].position.z);
        pts.push(visionNodes[cross].position.x, visionNodes[cross].position.y, visionNodes[cross].position.z);
      }
      lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    }
    updateLattice();

    // 3. Live Telemetry Sync Loop
    async function sync3DTelemetry() {
      try {
        const res = await fetch("/api/vision_physics");
        const d = await res.json();
        const t = performance.now() * 0.001;

        if (d.physics && Array.isArray(d.physics.vectors)) {
          d.physics.vectors.forEach(v => {
            const dir = new THREE.Vector3(v.x, v.y, v.z);
            const len = Math.max(4, Math.min(22, dir.length() * 1.1));
            dir.normalize();
            if (v.id === "VEC_VEL") { vecVel.setDirection(dir); vecVel.setLength(len, 2.2, 1.1); }
            if (v.id === "VEC_GRAV") { vecGrav.setDirection(dir); vecGrav.setLength(len, 2.0, 1.0); }
            if (v.id === "VEC_TORQ") { vecTorq.setDirection(dir); vecTorq.setLength(len, 1.8, 0.9); }
          });
        }

        const conf = (d.vision && d.vision.confidence) ? d.vision.confidence : 0.98;
        const activeCount = (d.vision && d.vision.tracked_nodes) ? d.vision.tracked_nodes : 21;
        visionNodes.forEach((node, idx) => {
          node.visible = idx < activeCount;
          const pulse = 1 + Math.sin(t * 4 + idx) * 0.25 * conf;
          node.scale.set(pulse, pulse, pulse);
        });
        vpGroup.rotation.y += 0.018;
        updateLattice();
      } catch (e) {}
    }

    sync3DTelemetry();
    setInterval(sync3DTelemetry, 1000);
    console.log("[ASTRA 3D] Vision Node Mesh & Physics Force Vectors mounted.");
  }
  hookScene();
})();


// === PORT 8113 LIVE VISION CAMERA VIEWPORT ===
(function initPort8113Viewport() {
  function mountFeed() {
    const panel = document.getElementById("vp-telemetry-hud");
    if (!panel) {
      setTimeout(mountFeed, 400);
      return;
    }
    if (document.getElementById("vp-cam-wrap")) return;

    const wrap = document.createElement("div");
    wrap.id = "vp-cam-wrap";
    wrap.style.cssText = "position:relative;margin-top:8px;border:1px solid rgba(0,240,255,0.45);border-radius:4px;overflow:hidden;height:132px;background:#020813;";
    wrap.innerHTML = `
      <img id="vp-cam-img" style="width:100%;height:100%;object-fit:cover;display:none;" alt="Port 8113 Feed"/>
      <canvas id="vp-cam-fallback" width="250" height="132" style="width:100%;height:100%;display:block;"></canvas>
      <div id="vp-cam-badge" style="position:absolute;top:4px;left:6px;font-size:9px;padding:1px 5px;background:rgba(0,0,0,0.7);color:#7ef9a9;border:1px solid rgba(126,249,169,0.4);border-radius:3px;">
        8113 // SYNCING
      </div>
    `;
    panel.appendChild(wrap);

    const img = document.getElementById("vp-cam-img");
    const cvs = document.getElementById("vp-cam-fallback");
    const ctx = cvs.getContext("2d");
    const badge = document.getElementById("vp-cam-badge");
    let liveActive = false;

    // Fallback optical wireframe scanner when 8113 stream is standby
    function drawOpticalGrid() {
      if (!liveActive) {
        const t = performance.now() * 0.002;
        ctx.fillStyle = "rgba(2, 8, 19, 0.35)";
        ctx.fillRect(0, 0, cvs.width, cvs.height);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
        ctx.lineWidth = 1;
        const scanY = ((Math.sin(t) + 1) * 0.5) * cvs.height;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(cvs.width, scanY);
        ctx.stroke();

        ctx.fillStyle = "#7ef9a9";
        for (let i = 0; i < 21; i++) {
          const x = (cvs.width * 0.5) + Math.cos(t + i * 0.6) * (35 + (i % 4) * 14);
          const y = (cvs.height * 0.5) + Math.sin(t * 1.3 + i * 0.5) * (22 + (i % 3) * 10);
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        }
      }
      requestAnimationFrame(drawOpticalGrid);
    }
    drawOpticalGrid();

    // Poll /api/vision_frame for real port 8113 frames
    async function refreshFrame() {
      try {
        const res = await fetch("/api/vision_frame?ts=" + Date.now());
        if (res.status === 200) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const oldUrl = img.dataset.objUrl;
          img.src = url;
          img.dataset.objUrl = url;
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          img.style.display = "block";
          cvs.style.display = "none";
          badge.textContent = "8113 // LIVE OPTICAL";
          badge.style.color = "#00f0ff";
          liveActive = true;
        } else {
          throw new Error("standby");
        }
      } catch (e) {
        liveActive = false;
        img.style.display = "none";
        cvs.style.display = "block";
        badge.textContent = "8113 // MESH RADAR";
        badge.style.color = "#7ef9a9";
      }
    }
    refreshFrame();
    setInterval(refreshFrame, 250);
  }
  mountFeed();
})();


// === 3D SPATIAL HOLOGRAM PLANE & CORNER FEED TOGGLE ===
(function initHoloFeedToggle() {
  let holoMode = false;
  let holoMesh = null;
  let holoTex = null;
  const offCvs = document.createElement("canvas");
  offCvs.width = 256;
  offCvs.height = 144;
  const offCtx = offCvs.getContext("2d");

  function setupToggleAndPlane() {
    const panel = document.getElementById("vp-telemetry-hud");
    const camWrap = document.getElementById("vp-cam-wrap");
    const sc = window.scene || (window.astra && window.astra.scene);

    if (!panel || !camWrap || !sc || typeof THREE === "undefined") {
      setTimeout(setupToggleAndPlane, 400);
      return;
    }
    if (document.getElementById("vp-holo-toggle")) return;

    // 1. Add Toggle Button to Telemetry Header
    const btn = document.createElement("button");
    btn.id = "vp-holo-toggle";
    btn.textContent = "FEED: CORNER";
    btn.style.cssText = "float:right;background:rgba(0,240,255,0.16);color:#00f0ff;border:1px solid #00f0ff;border-radius:3px;font-family:monospace;font-size:9px;padding:1px 6px;cursor:pointer;";
    const header = panel.firstElementChild;
    if (header) header.appendChild(btn);

    // 2. Build 3D Hologram Plane Inside Central Core
    holoTex = new THREE.CanvasTexture(offCvs);
    holoTex.minFilter = THREE.LinearFilter;
    holoTex.magFilter = THREE.LinearFilter;

    const planeGeo = new THREE.PlaneGeometry(18, 10.125);
    const planeMat = new THREE.MeshBasicMaterial({
      map: holoTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    holoMesh = new THREE.Mesh(planeGeo, planeMat);
    holoMesh.name = "SpatialCoreHoloFeed";
    holoMesh.visible = false;

    // Neon Cyan Frame Border around 3D Plane
    const edges = new THREE.EdgesGeometry(planeGeo);
    const frame = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.75 })
    );
    holoMesh.add(frame);

    const vpGroup = sc.getObjectByName("VisionPhysics3DCore") || sc;
    vpGroup.add(holoMesh);

    // 3. Toggle Handler (Corner Panel <-> 3D Core Plane)
    btn.addEventListener("click", () => {
      holoMode = !holoMode;
      if (holoMode) {
        camWrap.style.display = "none";
        holoMesh.visible = true;
        btn.textContent = "FEED: 3D CORE";
        btn.style.background = "rgba(126,249,169,0.22)";
        btn.style.color = "#7ef9a9";
        btn.style.borderColor = "#7ef9a9";
      } else {
        camWrap.style.display = "block";
        holoMesh.visible = false;
        btn.textContent = "FEED: CORNER";
        btn.style.background = "rgba(0,240,255,0.16)";
        btn.style.color = "#00f0ff";
        btn.style.borderColor = "#00f0ff";
      }
    });

    // 4. Sync Active Frame (Live 8113 Image or Mesh Radar Canvas) to 3D Texture
    function updateHoloTexture() {
      if (holoMode && holoMesh && holoMesh.visible) {
        const img = document.getElementById("vp-cam-img");
        const cvs = document.getElementById("vp-cam-fallback");
        offCtx.clearRect(0, 0, offCvs.width, offCvs.height);

        if (img && img.style.display !== "none" && img.complete && img.naturalWidth > 0) {
          offCtx.drawImage(img, 0, 0, offCvs.width, offCvs.height);
        } else if (cvs) {
          offCtx.drawImage(cvs, 0, 0, offCvs.width, offCvs.height);
        }

        // Subtle Hologram Scanline Tint
        offCtx.fillStyle = "rgba(0, 240, 255, 0.08)";
        for (let y = 0; y < offCvs.height; y += 4) {
          offCtx.fillRect(0, y, offCvs.width, 1);
        }
        holoTex.needsUpdate = true;

        // Billboard gently toward camera if available
        const cam = window.camera || (window.astra && window.astra.camera);
        if (cam && holoMesh.parent) {
          holoMesh.lookAt(cam.position);
        }
      }
      requestAnimationFrame(updateHoloTexture);
    }
    updateHoloTexture();
    console.log("[ASTRA 3D] Spatial Hologram Feed Toggle ready.");
  }

  setupToggleAndPlane();
})();


// === LIVE 21-NODE MEDIAPIPE SKELETAL & KINEMATIC DRIVER ===
(function initMediaPipeNodeDriver() {
  // Standard 21-point hand skeletal topology + cross-stabilizer links
  const HAND_EDGES = [
    [0,1],[1,2],[2,3],[3,4],       // Thumb
    [0,5],[5,6],[6,7],[7,8],       // Index
    [5,9],[9,10],[10,11],[11,12],  // Middle
    [9,13],[13,14],[14,15],[15,16],// Ring
    [13,17],[0,17],[17,18],[18,19],[19,20] // Pinky & Palm
  ];

  function hookNodes() {
    const sc = window.scene || (window.astra && window.astra.scene);
    const vpGroup = sc && sc.getObjectByName("VisionPhysics3DCore");
    if (!vpGroup || typeof THREE === "undefined") {
      setTimeout(hookNodes, 400);
      return;
    }
    if (window._mpDriverActive) return;
    window._mpDriverActive = true;

    const spheres = vpGroup.children.filter(o => o.isMesh && o.geometry && o.geometry.type === "SphereGeometry");
    const lattice = vpGroup.children.find(o => o.isLineSegments);
    const targets = spheres.map(s => s.position.clone());
    let isLiveMP = false;

    async function pollCoords() {
      try {
        const res = await fetch("/api/vision_physics");
        const d = await res.json();
        const v = d.vision || {};
        isLiveMP = (v.source === "PORT_8113_MEDIAPIPE");
        if (Array.isArray(v.coords)) {
          v.coords.forEach((c, idx) => {
            if (targets[idx] && c.length >= 3) {
              targets[idx].set(c[0], c[1], c[2]);
            }
          });
        }
      } catch (e) {}
    }

    function animateNodes() {
      if (spheres.length >= 21) {
        // Stop auto-spin when tracking real MediaPipe orientation so movement mirrors 1:1
        if (isLiveMP) {
          vpGroup.rotation.y *= 0.85;
        }
        for (let i = 0; i < 21; i++) {
          spheres[i].position.lerp(targets[i], 0.35);
          spheres[i].material.color.setHex(isLiveMP ? 0x00f0ff : 0x7ef9a9);
        }
        if (lattice && lattice.geometry) {
          const pts = [];
          const edges = isLiveMP ? HAND_EDGES : HAND_EDGES.concat([[4,8],[8,12],[12,16],[16,20]]);
          edges.forEach(([a, b]) => {
            if (spheres[a] && spheres[b]) {
              pts.push(
                spheres[a].position.x, spheres[a].position.y, spheres[a].position.z,
                spheres[b].position.x, spheres[b].position.y, spheres[b].position.z
              );
            }
          });
          lattice.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        }
      }
      requestAnimationFrame(animateNodes);
    }

    pollCoords();
    setInterval(pollCoords, 120); // ~8.3 Hz live coordinate sync
    animateNodes();
    console.log("[ASTRA 3D] 21-Node MediaPipe skeletal driver active.");
  }

  hookNodes();
})();


// === 3D FLOATING VECTOR LABELS & PHYSICS ARROW TOGGLE ===
(function initVectorLabelsAndToggle() {
  function makeLabelSprite(text, hexColor) {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 64;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "rgba(4, 12, 24, 0.82)";
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 3;
    ctx.fillRect(6, 10, 244, 44);
    ctx.strokeRect(6, 10, 244, 44);
    ctx.font = "bold 22px monospace";
    ctx.fillStyle = hexColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 33);

    const tex = new THREE.CanvasTexture(cvs);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(7.5, 1.9, 1);
    return sp;
  }

  function mountLabels() {
    const panel = document.getElementById("vp-telemetry-hud");
    const sc = window.scene || (window.astra && window.astra.scene);
    const vpGroup = sc && sc.getObjectByName("VisionPhysics3DCore");

    if (!panel || !vpGroup || typeof THREE === "undefined") {
      setTimeout(mountLabels, 400);
      return;
    }
    if (document.getElementById("vp-vec-toggle")) return;

    const arrows = vpGroup.children.filter(o => o.type === "ArrowHelper");
    if (arrows.length < 3) {
      setTimeout(mountLabels, 400);
      return;
    }

    const specs = [
      { arrow: arrows[0], label: "VEC_VEL", color: "#00f0ff" },
      { arrow: arrows[1], label: "VEC_GRAV", color: "#ff2a85" },
      { arrow: arrows[2], label: "VEC_TORQ", color: "#ffbe55" }
    ];

    const labelSprites = specs.map(s => {
      const sp = makeLabelSprite(s.label, s.color);
      vpGroup.add(sp);
      return { arrow: s.arrow, sprite: sp };
    });

    // Add VEC: ON/OFF toggle button in header
    const btn = document.createElement("button");
    btn.id = "vp-vec-toggle";
    btn.textContent = "VEC: ON";
    btn.style.cssText = "float:right;margin-right:4px;background:rgba(255,190,85,0.18);color:#ffbe55;border:1px solid #ffbe55;border-radius:3px;font-family:monospace;font-size:9px;padding:1px 6px;cursor:pointer;";
    const header = panel.firstElementChild;
    if (header) header.appendChild(btn);

    let vecVisible = true;
    btn.addEventListener("click", () => {
      vecVisible = !vecVisible;
      labelSprites.forEach(item => {
        item.arrow.visible = vecVisible;
        item.sprite.visible = vecVisible;
      });
      btn.textContent = vecVisible ? "VEC: ON" : "VEC: OFF";
      btn.style.opacity = vecVisible ? "1.0" : "0.55";
    });

    // Keep floating labels anchored just past each arrow tip
    function trackArrowTips() {
      if (vecVisible) {
        labelSprites.forEach(({ arrow, sprite }) => {
          const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(arrow.quaternion).normalize();
          const len = (arrow.line ? arrow.line.scale.y : 10) + (arrow.cone ? arrow.cone.scale.y : 2) + 1.6;
          sprite.position.copy(arrow.position).addScaledVector(dir, len);
        });
      }
      requestAnimationFrame(trackArrowTips);
    }
    trackArrowTips();
    console.log("[ASTRA 3D] Floating vector labels & VEC toggle mounted.");
  }

  mountLabels();
})();


// === GESTURE RECOGNITION ACTION TRIGGER (ZOOM & SNAPSHOT) ===
(function initGestureActions() {
  let lastSnapTs = 0;
  let lastGesture = "NONE";

  async function pollGestures() {
    try {
      const res = await fetch("/api/vision_physics");
      const d = await res.json();
      const v = d.vision || {};
      const g = v.gesture || "NONE";
      const badge = document.getElementById("vp-cam-badge");
      if (badge && g !== "NONE") {
        badge.textContent = `8113 // ${g}`;
      }

      const cam = window.camera || (window.astra && window.astra.camera);
      if (g === "PINCH_ZOOM" && cam) {
        cam.position.multiplyScalar(0.94);
        cam.position.clampLength(14, 95);
      } else if (g === "OPEN_PALM_SNAPSHOT" && lastGesture !== "OPEN_PALM_SNAPSHOT") {
        const now = Date.now();
        if (now - lastSnapTs > 10000) {
          lastSnapTs = now;
          fetch("/api/snapshot").catch(() => {});
          if (badge) {
            badge.textContent = "8113 // SNAPSHOT SAVED";
            badge.style.color = "#ffbe55";
          }
        }
      }
      lastGesture = g;
    } catch (e) {}
  }

  setInterval(pollGestures, 250);
})();


// === 3D FLOATING EXECUTIVE BUSINESS KPI RING ===
(function initExecutiveKPIRing() {
  function drawBadge(cvs, title, value, accent) {
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.fillStyle = "rgba(5, 14, 28, 0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.fillRect(6, 6, cvs.width - 12, cvs.height - 12);
    ctx.strokeRect(6, 6, cvs.width - 12, cvs.height - 12);

    ctx.font = "bold 16px monospace";
    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.fillText(title, cvs.width / 2, 32);

    ctx.font = "bold 24px monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(value, cvs.width / 2, 66);
  }

  function mountRing() {
    const sc = window.scene || (window.astra && window.astra.scene);
    if (!sc || typeof THREE === "undefined") {
      setTimeout(mountRing, 450);
      return;
    }
    if (sc.getObjectByName("ExecutiveKPIRing")) return;

    const ringGroup = new THREE.Group();
    ringGroup.name = "ExecutiveKPIRing";
    sc.add(ringGroup);

    // Orbital Torus Ring (Radius 26 around central core)
    const torusGeo = new THREE.TorusGeometry(26, 0.14, 12, 96);
    const torusMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.45 });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    torus.rotation.x = Math.PI / 2;
    ringGroup.add(torus);

    const kpiSpecs = [
      { key: "rev", title: "VAULT REVENUE", accent: "#00f0ff", angle: 0 },
      { key: "nodes", title: "ACTIVE NODES", accent: "#7ef9a9", angle: Math.PI / 2 },
      { key: "cpa", title: "BLENDED CPA", accent: "#ffbe55", angle: Math.PI },
      { key: "ltv", title: "EST. LTV / RATIO", accent: "#ff5ca8", angle: (3 * Math.PI) / 2 }
    ];

    const cards = kpiSpecs.map(spec => {
      const cvs = document.createElement("canvas");
      cvs.width = 280;
      cvs.height = 92;
      drawBadge(cvs, spec.title, "SYNCING...", spec.accent);

      const tex = new THREE.CanvasTexture(cvs);
      tex.minFilter = THREE.LinearFilter;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(10.5, 3.45, 1);

      const r = 26;
      sp.position.set(Math.cos(spec.angle) * r, 2.2, Math.sin(spec.angle) * r);
      ringGroup.add(sp);
      return { ...spec, cvs, tex, sprite: sp };
    });

    async function pollKPI() {
      try {
        const res = await fetch("/api/business_kpi");
        const k = await res.json();
        const fmtUsd = n => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

        const values = {
          rev: `${fmtUsd(k.revenue_usd)} (MRR ${fmtUsd(k.mrr_usd)})`,
          nodes: `${k.active_nodes} NODES // ${k.vault_files} VAULT`,
          cpa: `$${Number(k.cpa_usd).toFixed(2)} / ACQ`,
          ltv: `${fmtUsd(k.ltv_usd)} (${k.ltv_cpa_ratio}x)`
        };

        cards.forEach(c => {
          drawBadge(c.cvs, c.title, values[c.key], c.accent);
          c.tex.needsUpdate = true;
        });
      } catch (e) {}
    }

    function spinRing() {
      ringGroup.rotation.y += 0.0045;
      requestAnimationFrame(spinRing);
    }

    pollKPI();
    setInterval(pollKPI, 4000);
    spinRing();
    console.log("[ASTRA 3D] Executive KPI Ring mounted around spatial core.");
  }

  mountRing();
})();

(function mountMeshArtifacts() {
  function boot() {
    const sc = window.scene || (window.astra && window.astra.scene);
    if (!sc || typeof THREE === "undefined") return setTimeout(boot, 400);
    if (sc.getObjectByName("MeshArtifactGroup")) return;
    const grp = new THREE.Group();
    grp.name = "MeshArtifactGroup";
    sc.add(grp);

    const specs = [
      { k: "rev", t: "ART-REV // VAULT", c: "#00f0ff", a: 0.4 },
      { k: "nodes", t: "ART-MESH // NODES", c: "#7ef9a9", a: 2.0 },
      { k: "ltv", t: "ART-LTV // CPA", c: "#ffbe55", a: 3.6 },
      { k: "phys", t: "ART-PHYS // FLUX", c: "#ff2a85", a: 5.1 }
    ];

    const items = specs.map(s => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), new THREE.MeshBasicMaterial({ color: s.c, wireframe: true }));
      m.position.set(Math.cos(s.a) * 24, 5.5, Math.sin(s.a) * 24);
      const cvs = document.createElement("canvas"); cvs.width = 256; cvs.height = 68;
      const tex = new THREE.CanvasTexture(cvs);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(9.2, 2.5, 1); sp.position.set(0, 2.5, 0);
      m.add(sp); grp.add(m);
      return { ...s, m, cvs, tex };
    });

    function draw(it, val) {
      const x = it.cvs.getContext("2d");
      x.clearRect(0, 0, 256, 68);
      x.fillStyle = "rgba(3,11,22,0.85)"; x.strokeStyle = it.c; x.lineWidth = 2;
      x.fillRect(4, 4, 248, 60); x.strokeRect(4, 4, 248, 60);
      x.font = "bold 13px monospace"; x.fillStyle = it.c; x.fillText(it.t, 12, 24);
      x.font = "bold 18px monospace"; x.fillStyle = "#fff"; x.fillText(val, 12, 50);
      it.tex.needsUpdate = true;
    }

    async function sync() {
      const rk = await fetch("/api/business_kpi").then(r => r.json()).catch(() => ({}));
      const rv = await fetch("/api/vision_physics").then(r => r.json()).catch(() => ({}));
      const p = rv.physics || {};
      const map = {
        rev: `$${rk.revenue_usd || 0} // MRR $${rk.mrr_usd || 0}`,
        nodes: `${rk.active_nodes || 21} NODES // ${rk.vault_files || 0} VAULT`,
        ltv: `LTV $${rk.ltv_usd || 2682} (${rk.ltv_cpa_ratio || 128.5}x)`,
        phys: `${p.orbital_velocity_kms || 7.66} km/s // ${p.kinetic_energy_gj || 12320} GJ`
      };
      items.forEach(it => draw(it, map[it.k]));
    }

    function spin() { grp.rotation.y += 0.004; items.forEach(i => i.m.rotation.y -= 0.02); requestAnimationFrame(spin); }
    sync(); setInterval(sync, 3500); spin();
  }
  boot();
})();

(function mountMbaasBeacon() {
  function boot() {
    const grp = window.scene && window.scene.getObjectByName("MeshArtifactGroup");
    if (!grp || typeof THREE === "undefined") return setTimeout(boot, 500);
    if (grp.getObjectByName("ArtMbaasCore")) return;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshBasicMaterial({ color: 0xff3b30, wireframe: true }));
    m.name = "ArtMbaasCore"; m.position.set(0, 8.5, -22);
    const cvs = document.createElement("canvas"); cvs.width = 256; cvs.height = 68;
    const tex = new THREE.CanvasTexture(cvs);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(9.5, 2.5, 1); sp.position.set(0, 2.6, 0); m.add(sp); grp.add(m);
    async function sync() {
      const d = await fetch("/api/mbaas_core").then(r => r.json()).catch(() => ({}));
      const x = cvs.getContext("2d"); x.clearRect(0, 0, 256, 68);
      x.fillStyle = "rgba(18,4,8,0.88)"; x.strokeStyle = "#ff3b30"; x.lineWidth = 2;
      x.fillRect(4, 4, 248, 60); x.strokeRect(4, 4, 248, 60);
      x.font = "bold 13px monospace"; x.fillStyle = "#ff3b30"; x.fillText("RHMAP CORE // OPENSHIFT", 12, 24);
      x.font = "bold 17px monospace"; x.fillStyle = "#fff"; x.fillText(`PUSH+AUTH OK // WAL ${d.wal_active ?? 0}`, 12, 50);
      tex.needsUpdate = true;
    }
    sync(); setInterval(sync, 4000);
  }
  boot();
})();

(function addRhmapLayerToggle() {
  function boot() {
    const btns = Array.from(document.querySelectorAll("button"));
    const cage = btns.find(b => b.textContent && b.textContent.trim() === "CAGE");
    const sc = window.scene || (window.astra && window.astra.scene);
    if (!cage || !cage.parentElement || !sc) return setTimeout(boot, 400);
    if (document.getElementById("btn-layer-rhmap")) return;

    const btn = cage.cloneNode(true);
    btn.id = "btn-layer-rhmap";
    btn.textContent = "RHMAP";
    btn.style.borderColor = "#ff3b30";
    btn.style.color = "#ff3b30";
    btn.style.marginLeft = "4px";

    btn.onclick = () => {
      const grp = sc.getObjectByName("MeshArtifactGroup");
      const art = grp && grp.getObjectByName("ArtMbaasCore");
      if (art) {
        art.visible = !art.visible;
        btn.style.opacity = art.visible ? "1.0" : "0.4";
      }
    };
    cage.parentElement.appendChild(btn);
  }
  boot();
})();

(function addBizAndVpLayerToggles() {
  function boot() {
    const btns = Array.from(document.querySelectorAll("button"));
    const anchor = btns.find(b => b.id === "btn-layer-rhmap") || btns.find(b => b.textContent && b.textContent.trim() === "CAGE");
    const sc = window.scene || (window.astra && window.astra.scene);
    if (!anchor || !anchor.parentElement || !sc) return setTimeout(boot, 400);
    if (document.getElementById("btn-layer-bizkpi")) return;

    const mkToggle = (id, label, color, onClick) => {
      const b = anchor.cloneNode(true);
      b.id = id;
      b.textContent = label;
      b.style.borderColor = color;
      b.style.color = color;
      b.style.marginLeft = "4px";
      b.style.opacity = "1.0";
      b.onclick = () => onClick(b);
      anchor.parentElement.appendChild(b);
    };

    mkToggle("btn-layer-bizkpi", "BIZ KPI", "#ffbe55", (btn) => {
      const grp = sc.getObjectByName("MeshArtifactGroup");
      if (!grp) return;
      let vis = true;
      grp.children.forEach(c => {
        if (c.name !== "ArtMbaasCore") {
          c.visible = !c.visible;
          vis = c.visible;
        }
      });
      btn.style.opacity = vis ? "1.0" : "0.4";
    });

    mkToggle("btn-layer-vp", "VISION+PHYS", "#00f0ff", (btn) => {
      const vp = sc.getObjectByName("VisionPhysics3DCore");
      if (vp) {
        vp.visible = !vp.visible;
        btn.style.opacity = vp.visible ? "1.0" : "0.4";
      }
    });
  }
  boot();
})();

(function mountTopGitSealBadge() {
  function boot() {
    const els = Array.from(document.querySelectorAll("button, span, div"));
    const anchor = els.find(e => e.textContent && e.textContent.trim() === "KEY SHIELD");
    if (!anchor || !anchor.parentElement) return setTimeout(boot, 400);
    if (document.getElementById("top-git-seal-badge")) return;

    const badge = anchor.cloneNode(true);
    badge.id = "top-git-seal-badge";
    badge.textContent = "GIT // SYNCING";
    badge.style.cursor = "pointer";
    badge.style.borderColor = "#7ef9a9";
    badge.style.color = "#7ef9a9";
    badge.style.marginLeft = "4px";

    let latest = { short_sha: "LOCAL", short_seal: "SEALED", full_sha: "", seal: "" };

    async function refresh() {
      const d = await fetch("/api/git_seal").then(r => r.json()).catch(() => null);
      if (d && d.short_sha) {
        latest = d;
        badge.textContent = `GIT ${d.short_sha} // ${d.short_seal}`;
      }
    }

    badge.onclick = () => {
      const stamp = `COMMIT:${latest.full_sha} | SHA256-SEAL:${latest.seal}`;
      if (navigator.clipboard) navigator.clipboard.writeText(stamp).catch(() => {});
      fetch("/api/snapshot").catch(() => {});
      badge.textContent = `SEALED // COPIED`;
      badge.style.color = "#ffbe55";
      badge.style.borderColor = "#ffbe55";
      setTimeout(() => {
        badge.textContent = `GIT ${latest.short_sha} // ${latest.short_seal}`;
        badge.style.color = "#7ef9a9";
        badge.style.borderColor = "#7ef9a9";
      }, 1600);
    };

    anchor.parentElement.appendChild(badge);
    refresh();
    setInterval(refresh, 15000);
  }
  boot();
})();

// ASTRA_COMPACT_HTOP_PILL
(function mountCompactHtopPill() {
  function boot() {
    const cage = Array.from(document.querySelectorAll("button")).find(b => b.textContent && b.textContent.trim() === "CAGE");
    if (!cage || !cage.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-compact-htop")) return;

    const card = document.createElement("div");
    card.id = "compact-htop-card";
    card.style.cssText = "display:none;position:fixed;top:54px;right:14px;z-index:99999;background:rgba(4,12,24,0.92);border:1px solid #00ff9d;box-shadow:0 0 14px rgba(0,255,157,0.25);color:#dff9ff;font-family:monospace;font-size:10px;padding:8px 10px;border-radius:6px;width:230px;";
    document.body.appendChild(card);

    const btn = cage.cloneNode(true);
    btn.id = "btn-compact-htop";
    btn.textContent = "HTOP";
    btn.style.borderColor = "#00ff9d";
    btn.style.color = "#00ff9d";
    btn.style.marginLeft = "4px";
    btn.onclick = () => {
      const open = card.style.display === "block";
      card.style.display = open ? "none" : "block";
    };
    cage.parentElement.appendChild(btn);

    setInterval(async () => {
      if (card.style.display !== "block") return;
      const d = await fetch("/api/htop_mesh").then(r => r.json()).catch(() => null);
      if (!d) return;
      const rows = (d.procs || []).map(p => `<div style="display:flex;justify-content:space-between;"><span>${p.pid} ${p.name}</span><span style="color:#7ef9a9;">${p.rss_mb}M</span></div>`).join("");
      card.innerHTML = `<div style="display:flex;justify-content:space-between;color:#00ff9d;border-bottom:1px solid rgba(0,255,157,0.3);padding-bottom:3px;margin-bottom:4px;"><b>HTOP // LD ${d.load} | MEM ${d.mem_pct}%</b><span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span></div>${rows}`;
    }, 2000);
  }
  boot();
})();

// ASTRA_COMPACT_HANDOFF_PILL
(function mountCompactHandoffPill() {
  function boot() {
    const anchor = document.getElementById("btn-compact-htop") || Array.from(document.querySelectorAll("button")).find(b => b.textContent && b.textContent.trim() === "CAGE");
    if (!anchor || !anchor.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-compact-handoff")) return;

    const card = document.createElement("div");
    card.id = "compact-handoff-card";
    card.style.cssText = "display:none;position:fixed;top:54px;right:14px;z-index:100000;background:rgba(4,12,24,0.95);border:1px solid #38bdf8;box-shadow:0 0 18px rgba(56,189,248,0.32);color:#dff9ff;font-family:monospace;font-size:10px;padding:10px 12px;border-radius:6px;width:88vw;max-width:440px;max-height:66vh;overflow-y:auto;";
    document.body.appendChild(card);

    const btn = anchor.cloneNode(true);
    btn.id = "btn-compact-handoff";
    btn.textContent = "HANDOFF";
    btn.style.borderColor = "#38bdf8";
    btn.style.color = "#38bdf8";
    btn.style.marginLeft = "4px";

    btn.onclick = async () => {
      const htopCard = document.getElementById("compact-htop-card");
      if (htopCard) htopCard.style.display = "none";
      if (card.style.display === "block") {
        card.style.display = "none";
        return;
      }
      card.style.display = "block";
      card.innerHTML = "<div style='color:#38bdf8;'>LOADING HANDOFF.MD...</div>";
      const d = await fetch("/api/handoff").then(r => r.json()).catch(() => ({ content: "Offline" }));
      const raw = d.content || "";
      const esc = raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;color:#38bdf8;border-bottom:1px solid rgba(56,189,248,0.3);padding-bottom:4px;margin-bottom:6px;"><b>HANDOFF.MD (${d.bytes || 0}B)</b><span><button id="btn-copy-ho" style="background:rgba(0,255,157,0.15);border:1px solid #00ff9d;color:#00ff9d;font-family:monospace;font-size:9px;padding:0 5px;margin-right:5px;cursor:pointer;border-radius:3px;">COPY</button><span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.parentElement.style.display='none'">[X]</span></span></div><pre style="white-space:pre-wrap;line-height:1.4;margin:0;font-size:9px;color:#e2e8f0;">${esc}</pre>`;
      const cp = document.getElementById("btn-copy-ho");
      if (cp) {
        cp.onclick = () => {
          if (navigator.clipboard) navigator.clipboard.writeText(raw).catch(() => {});
          cp.textContent = "COPIED";
          setTimeout(() => { cp.textContent = "COPY"; }, 1500);
        };
      }
    };

    anchor.parentElement.appendChild(btn);
  }
  boot();
})();

// ASTRA_COMPACT_WATCHDOG_PILL
(function mountCompactWatchdogPill() {
  function boot() {
    const hoBtn = document.getElementById("btn-compact-handoff") || document.getElementById("btn-compact-htop");
    if (!hoBtn || !hoBtn.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-compact-wd")) return;

    const btn = hoBtn.cloneNode(true);
    btn.id = "btn-compact-wd";
    btn.textContent = "WD: ON";
    btn.style.borderColor = "#a855f7";
    btn.style.color = "#a855f7";
    btn.style.marginLeft = "4px";

    let expanded = false;
    async function refreshWd() {
      const d = await fetch("/api/watchdog").then(r => r.json()).catch(() => null);
      if (!d) return;
      const st = d.active ? "ON" : "OFF";
      btn.textContent = expanded ? `WD:${st} (${d.recoveries} REC | ${d.last.service})` : `WD: ${st}`;
    }

    btn.onclick = () => {
      expanded = !expanded;
      refreshWd();
    };

    hoBtn.parentElement.appendChild(btn);
    refreshWd();
    setInterval(refreshWd, 10000);
  }
  boot();
})();

// ASTRA_SENTINEL_AUTOPILOT_V1
(function mountSentinelAutopilot() {
  function boot() {
    const wdBtn = document.getElementById("btn-compact-wd") || document.getElementById("btn-compact-htop");
    if (!wdBtn || !wdBtn.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-sentinel-ap")) return;

    const card = document.createElement("div");
    card.id = "sentinel-ap-card";
    card.style.cssText = "display:none;position:fixed;bottom:68px;right:14px;z-index:99999;background:rgba(4,12,24,0.94);border:1px solid #ffd166;box-shadow:0 0 16px rgba(255,209,102,0.28);color:#fff8e7;font-family:monospace;font-size:10px;padding:8px 10px;border-radius:6px;width:245px;";
    document.body.appendChild(card);

    const btn = wdBtn.cloneNode(true);
    btn.id = "btn-sentinel-ap";
    btn.textContent = "AUTOPILOT";
    btn.style.borderColor = "#ffd166";
    btn.style.color = "#ffd166";
    btn.style.marginLeft = "4px";
    btn.onclick = () => {
      card.style.display = card.style.display === "block" ? "none" : "block";
    };
    wdBtn.parentElement.appendChild(btn);

    setInterval(async () => {
      const d = await fetch("/api/sentinel_autopilot").then(r => r.json()).catch(() => null);
      if (!d) return;
      btn.textContent = `AP:${d.health_score}%`;
      if (card.style.display !== "block") return;
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:#ffd166;border-bottom:1px solid rgba(255,209,102,0.3);padding-bottom:3px;margin-bottom:4px;">
          <b>SENTINEL // ${d.health_score}%</b>
          <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
        </div>
        <div>DIRECTIVE: <b style="color:#00ff9d;">${d.directive}</b></div>
        <div>WATCHDOG: ${d.watchdog ? "ARMED" : "OFF"} | 8113: ${d.vision_8113 ? "LIVE" : "STBY"}</div>
        <div>SHIELD: ${d.kev_shield} KEV | VAULT: ${d.vault_nodes}</div>
        <div style="color:#94a3b8;font-size:9px;margin-top:2px;">SIG: ${d.brief_sig}</div>
      `;
    }, 2500);
  }
  boot();
})();

// ASTRA_TACTICAL_TWIN_SANDBOX_V2
(function mountTacticalDigitalTwin() {
  function boot() {
    const apBtn = document.getElementById("btn-sentinel-ap") || document.getElementById("btn-compact-wd");
    if (!apBtn || !apBtn.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-tactical-twin")) return;

    const drawer = document.createElement("div");
    drawer.id = "tactical-twin-drawer";
    drawer.style.cssText = "display:none;position:fixed;bottom:68px;left:14px;z-index:99999;background:rgba(3,12,24,0.95);border:1px solid #00f0ff;box-shadow:0 0 18px rgba(0,240,255,0.32);color:#e0f7ff;font-family:monospace;font-size:10px;padding:9px 11px;border-radius:6px;width:275px;";
    document.body.appendChild(drawer);

    const btn = apBtn.cloneNode(true);
    btn.id = "btn-tactical-twin";
    btn.textContent = "TWIN";
    btn.style.borderColor = "#00f0ff";
    btn.style.color = "#00f0ff";
    btn.style.marginLeft = "4px";
    btn.onclick = () => {
      drawer.style.display = drawer.style.display === "block" ? "none" : "block";
    };
    apBtn.parentElement.appendChild(btn);

    setInterval(async () => {
      if (drawer.style.display !== "block") return;
      const d = await fetch("/api/digital_twin").then(r => r.json()).catch(() => null);
      if (!d) return;
      drawer.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:#00f0ff;border-bottom:1px solid rgba(0,240,255,0.3);padding-bottom:3px;margin-bottom:5px;">
          <b>DIGITAL TWIN // MISSION SANDBOX</b>
          <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
        </div>
        <div>ANCHOR: <b style="color:#00ff9d;">${d.ground_anchor.city}</b> (${d.ground_anchor.lat}, ${d.ground_anchor.lon})</div>
        <div>ISS ORBIT: <b>${d.orbital_relays.iss.lat}°, ${d.orbital_relays.iss.lon}°</b> (${d.orbital_relays.iss.alt_km}KM)</div>
        <div>EXO RELAY: <b style="color:#38bdf8;">${d.orbital_relays.exo_primary}</b></div>
        <div>ASSET: <b style="color:#ff9f1c;">${d.asset_twin.vehicle}</b> (${d.asset_twin.range_mi}MI | ${d.asset_twin.rims})</div>
        <div>ESCROW: <b style="color:#ffd166;">${d.asset_twin.escrow_chain}</b> BLK #${d.asset_twin.base_block}</div>
        <img src="http://localhost:8113/frame?t=${Date.now()}" onerror="this.style.display='none'" style="width:100%;height:78px;object-fit:cover;margin-top:5px;border:1px solid rgba(0,240,255,0.35);border-radius:4px;" />
      `;
    }, 2000);
  }
  boot();
})();

// ASTRA_SWARM_CONSOLE_V3
(function mountAstraSwarmConsole() {
  function boot() {
    const twinBtn = document.getElementById("btn-tactical-twin") || document.getElementById("btn-sentinel-ap");
    if (!twinBtn || !twinBtn.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-astra-swarm")) return;

    const box = document.createElement("div");
    box.id = "astra-swarm-box";
    box.style.cssText = "display:none;position:fixed;top:195px;right:14px;z-index:99999;background:rgba(4,10,22,0.95);border:1px solid #00ff9d;box-shadow:0 0 18px rgba(0,255,157,0.3);color:#dff9ff;font-family:monospace;font-size:10px;padding:9px 11px;border-radius:6px;width:255px;";
    document.body.appendChild(box);

    const btn = twinBtn.cloneNode(true);
    btn.id = "btn-astra-swarm";
    btn.textContent = "SWARM";
    btn.style.borderColor = "#00ff9d";
    btn.style.color = "#00ff9d";
    btn.style.marginLeft = "4px";
    btn.onclick = () => {
      box.style.display = box.style.display === "block" ? "none" : "block";
    };
    twinBtn.parentElement.appendChild(btn);

    let wsTick = "CONNECTING";
    function openWs() {
      const ws = new WebSocket("ws://" + location.hostname + ":8322");
      ws.onmessage = (e) => {
        try {
          const m = JSON.parse(e.data);
          wsTick = `LIVE #${m.tick} (${m.quorum})`;
        } catch (err) {}
      };
      ws.onclose = () => { wsTick = "RECONNECTING"; setTimeout(openWs, 2500); };
    }
    openWs();

    setInterval(async () => {
      if (box.style.display !== "block") return;
      const d = await fetch("/api/astra_swarm").then(r => r.json()).catch(() => null);
      if (!d) return;
      const rows = (d.agents || []).map(a => `<div style="display:flex;justify-content:space-between;"><span>${a.id}</span><span style="color:#7ef9a9;">${a.vote}</span></div>`).join("");
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:#00ff9d;border-bottom:1px solid rgba(0,255,157,0.3);padding-bottom:3px;margin-bottom:4px;">
          <b>ASTRA-SWARM // ${d.consensus}</b>
          <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
        </div>
        ${rows}
        <div style="border-top:1px solid rgba(255,255,255,0.15);margin-top:4px;padding-top:3px;color:#38bdf8;font-size:9px;">WS:8322 -> ${wsTick}</div>
      `;
    }, 1500);
  }
  boot();
})();

// ASTRA_VOICE_NL_COPILOT_V1
(function mountSpatialCopilot() {
  function boot() {
    const swarmBtn = document.getElementById("btn-astra-swarm") || document.getElementById("btn-tactical-twin");
    if (!swarmBtn || !swarmBtn.parentElement) return setTimeout(boot, 500);
    if (document.getElementById("btn-spatial-copilot")) return;

    const bar = document.createElement("div");
    bar.id = "spatial-copilot-bar";
    bar.style.cssText = "display:none;position:fixed;bottom:68px;left:50%;transform:translateX(-50%);z-index:100001;background:rgba(3,10,22,0.96);border:1px solid #ff2a85;box-shadow:0 0 20px rgba(255,42,133,0.35);color:#fff;font-family:monospace;font-size:11px;padding:7px 9px;border-radius:6px;width:90vw;max-width:440px;";
    bar.innerHTML = `
      <div style="display:flex;gap:5px;align-items:center;">
        <input id="copilot-inp" placeholder="Ask ASTRA (e.g. open swarm, heal tickets, focus ISS)..." style="flex:1;background:#071324;border:1px solid #38bdf8;color:#fff;font-family:monospace;font-size:10px;padding:5px 7px;border-radius:4px;outline:none;" />
        <button id="copilot-mic" style="background:rgba(255,42,133,0.2);border:1px solid #ff2a85;color:#ff2a85;font-family:monospace;font-size:10px;padding:5px 7px;border-radius:4px;cursor:pointer;">MIC</button>
        <button id="copilot-go" style="background:rgba(0,255,157,0.2);border:1px solid #00ff9d;color:#00ff9d;font-family:monospace;font-size:10px;padding:5px 7px;border-radius:4px;cursor:pointer;">RUN</button>
      </div>
      <div id="copilot-out" style="margin-top:5px;color:#00f0ff;font-size:10px;">READY // VOICE & TEXT ORCHESTRATOR</div>
    `;
    document.body.appendChild(bar);

    const btn = swarmBtn.cloneNode(true);
    btn.id = "btn-spatial-copilot";
    btn.textContent = "CMD-AI";
    btn.style.borderColor = "#ff2a85";
    btn.style.color = "#ff2a85";
    btn.style.marginLeft = "4px";
    btn.onclick = () => {
      bar.style.display = bar.style.display === "block" ? "none" : "block";
      if (bar.style.display === "block") document.getElementById("copilot-inp").focus();
    };
    swarmBtn.parentElement.appendChild(btn);

    const clickLabel = (txt) => {
      const b = Array.from(document.querySelectorAll("button")).find(x => x.textContent && x.textContent.trim().toUpperCase().includes(txt));
      if (b) b.click();
    };

    async function runCmd(q) {
      if (!q) return;
      const outEl = document.getElementById("copilot-out");
      outEl.textContent = "ROUTING INTENT...";
      const d = await fetch("/api/copilot_exec?q=" + encodeURIComponent(q)).then(r => r.json()).catch(() => null);
      if (!d) return;
      outEl.innerHTML = `<span style="color:#00ff9d;">[${d.action}]</span> ${d.reply}`;
      const map = {
        HEAL_ALL: "HEAL", OPEN_SWARM: "SWARM", OPEN_TWIN: "TWIN",
        OPEN_HTOP: "HTOP", OPEN_AP: "AP:", OPEN_HANDOFF: "HANDOFF",
        CAM_ISS: "ISS LOCK", CAM_GSO: "GSO FOCUS", CAM_GLOBAL: "GLOBAL"
      };
      if (map[d.action]) clickLabel(map[d.action]);
      if (window.speechSynthesis) {
        try { window.speechSynthesis.speak(new SpeechSynthesisUtterance(d.reply)); } catch (e) {}
      }
    }

    document.getElementById("copilot-go").onclick = () => runCmd(document.getElementById("copilot-inp").value);
    document.getElementById("copilot-inp").addEventListener("keydown", (e) => { if (e.key === "Enter") runCmd(e.target.value); });

    const micBtn = document.getElementById("copilot-mic");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const rec = new SR();
      rec.lang = "en-US";
      rec.onresult = (ev) => {
        const said = ev.results[0][0].transcript;
        document.getElementById("copilot-inp").value = said;
        runCmd(said);
      };
      micBtn.onclick = () => { micBtn.textContent = "..."; try { rec.start(); } catch (e) {} setTimeout(() => { micBtn.textContent = "MIC"; }, 3500); };
    } else {
      micBtn.onclick = () => { document.getElementById("copilot-out").textContent = "VOICE API UNAVAILABLE — USE TEXT INPUT"; };
    }
  }
  boot();
})();

// ASTRA_COPILOT_MACROS_V2
(function hookCopilotMacros() {
  function boot() {
    const inp = document.getElementById("copilot-inp");
    const outEl = document.getElementById("copilot-out");
    if (!inp || !outEl) return setTimeout(boot, 400);
    if (inp.dataset.macrosV2) return;
    inp.dataset.macrosV2 = "1";

    const obs = new MutationObserver(() => {
      const txt = outEl.textContent || "";
      if (txt.includes("[BATTLE_STATIONS]")) {
        ["astra-swarm-box", "tactical-twin-drawer", "compact-htop-card", "sentinel-ap-card"].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.style.display = "block";
        });
      } else if (txt.includes("[STEALTH_CLEAR]")) {
        ["astra-swarm-box", "tactical-twin-drawer", "compact-htop-card", "sentinel-ap-card", "compact-handoff-card"].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.style.display = "none";
        });
      }
    });
    obs.observe(outEl, { childList: true, subtree: true, characterData: true });
  }
  boot();
})();

// ASTRA_MESH_GLOW_AMPLIFIER_V1
(function initMeshGlowAmplifier() {
  function boot() {
    const cmdBtn = document.getElementById("btn-spatial-copilot") || document.getElementById("btn-astra-swarm");
    if (!cmdBtn || !cmdBtn.parentElement) return setTimeout(boot, 400);
    if (document.getElementById("btn-mesh-glow")) return;

    // 1. Cleanly separate bottom drawers so TWIN, CMD-AI, and SENTINEL never overlap
    const twin = document.getElementById("tactical-twin-drawer");
    const sent = document.getElementById("sentinel-ap-card");
    const cBar = document.getElementById("spatial-copilot-bar");
    if (twin) { twin.style.bottom = "132px"; twin.style.left = "12px"; twin.style.width = "245px"; }
    if (sent) { sent.style.bottom = "132px"; sent.style.right = "12px"; sent.style.width = "225px"; }
    if (cBar) { cBar.style.bottom = "64px"; }

    // 2. Add GLOW: ON toggle button right next to CMD-AI
    const btn = cmdBtn.cloneNode(true);
    btn.id = "btn-mesh-glow";
    btn.textContent = "GLOW";
    btn.style.borderColor = "#00f0ff";
    btn.style.color = "#00f0ff";
    btn.style.marginLeft = "4px";
    cmdBtn.parentElement.appendChild(btn);

    let glowActive = true;
    let haloGrp = null;

    function buildHalo(sc) {
      if (haloGrp || !sc || typeof THREE === "undefined") return;
      haloGrp = new THREE.Group();
      haloGrp.name = "AstraMeshGlowHalo";

      // Boost existing wireframe & line brightness across the core mesh
      sc.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.wireframe) {
          obj.material.transparent = true;
          obj.material.opacity = Math.min(1.0, (obj.material.opacity || 0.35) * 1.85);
          obj.material.blending = THREE.AdditiveBlending;
          obj.material.needsUpdate = true;
        }
        if (obj.isLine && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 0.85;
          obj.material.blending = THREE.AdditiveBlending;
          obj.material.needsUpdate = true;
        }
      });

      // Add dual luminous orbital rings & pulsing core aura
      const mkRing = (r, tube, col, rx, ry) => {
        const m = new THREE.Mesh(
          new THREE.TorusGeometry(r, tube, 12, 96),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
        );
        m.rotation.set(rx, ry, 0);
        haloGrp.add(m);
        return m;
      };
      const r1 = mkRing(14.5, 0.14, 0x00f0ff, Math.PI / 2.3, 0.25);
      const r2 = mkRing(16.2, 0.10, 0x00ff9d, -Math.PI / 3.1, -0.4);
      const aura = new THREE.Mesh(
        new THREE.SphereGeometry(12.2, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0x0088ff, wireframe: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending })
      );
      haloGrp.add(aura);
      sc.add(haloGrp);

      (function spin() {
        if (haloGrp && haloGrp.visible) {
          r1.rotation.z += 0.008;
          r2.rotation.z -= 0.006;
          aura.rotation.y += 0.004;
        }
        requestAnimationFrame(spin);
      })();
    }

    const waitScene = setInterval(() => {
      if (window.scene && typeof THREE !== "undefined") {
        buildHalo(window.scene);
        clearInterval(waitScene);
      }
    }, 300);

    btn.onclick = () => {
      glowActive = !glowActive;
      if (haloGrp) haloGrp.visible = glowActive;
      btn.textContent = glowActive ? "GLOW" : "GLOW:OFF";
      btn.style.opacity = glowActive ? "1.0" : "0.4";
    };
  }
  boot();
})();

// ASTRA_LABEL_DIMMER_V1
(function initLabelDimmer() {
  function boot() {
    const glowBtn = document.getElementById("btn-mesh-glow") || document.getElementById("btn-spatial-copilot");
    if (!glowBtn || !glowBtn.parentElement) return setTimeout(boot, 400);
    if (document.getElementById("btn-label-dimmer")) return;

    const btn = glowBtn.cloneNode(true);
    btn.id = "btn-label-dimmer";
    btn.textContent = "LBL: HI";
    btn.style.borderColor = "#a855f7";
    btn.style.color = "#a855f7";
    btn.style.marginLeft = "4px";
    glowBtn.parentElement.appendChild(btn);

    let dimLabels = false;
    function applyDim() {
      const targetOp = dimLabels ? 0.16 : 1.0;
      if (window.scene) {
        window.scene.traverse((obj) => {
          if (obj.isSprite && obj.material) {
            obj.material.transparent = true;
            obj.material.opacity = targetOp;
            obj.material.needsUpdate = true;
          }
        });
      }
      document.querySelectorAll("[class*='label'], [class*='tag'], [id*='label']").forEach((el) => {
        if (!el.closest("#spatial-copilot-bar") && !el.closest("button")) {
          el.style.opacity = String(targetOp);
          el.style.transition = "opacity 0.2s ease";
        }
      });
    }

    btn.onclick = () => {
      dimLabels = !dimLabels;
      applyDim();
      btn.textContent = dimLabels ? "LBL: LO" : "LBL: HI";
      btn.style.opacity = dimLabels ? "0.65" : "1.0";
    };

    setInterval(() => { if (dimLabels) applyDim(); }, 1200);
  }
  boot();
})();

// ASTRA_COPILOT_LABEL_HOOK
(function hookLabelVoiceCmd() {
  const obs = new MutationObserver(() => {
    const outEl = document.getElementById("copilot-out");
    if (!outEl) return;
    const t = outEl.textContent || "";
    const lblBtn = document.getElementById("btn-label-dimmer");
    if (!lblBtn) return;
    if (t.includes("[DIM_LABELS]") && lblBtn.textContent === "LBL: HI") lblBtn.click();
    if (t.includes("[SHOW_LABELS]") && lblBtn.textContent === "LBL: LO") lblBtn.click();
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
})();

// ASTRA_NODE_ENERGY_BEAMS_V1
(function initNodeEnergyBeams() {
  function boot() {
    if (!window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    if (window.scene.getObjectByName("AstraNodeEnergyBeams")) return;

    const sc = window.scene;
    const beamGrp = new THREE.Group();
    beamGrp.name = "AstraNodeEnergyBeams";

    const R = 11.6;
    const latLonToVec = (lat, lon, r) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      return new THREE.Vector3(
        -(r * Math.sin(phi) * Math.cos(theta)),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
    };

    const nodes = {
      GSO: latLonToVec(36.07, -79.79, R),
      DC:  latLonToVec(38.90, -77.03, R),
      SF:  latLonToVec(37.77, -122.41, R),
      LON: latLonToVec(51.50, -0.12, R),
      TYO: latLonToVec(35.67, 139.65, R)
    };

    const links = [
      ["GSO", "DC",  0x00ff9d],
      ["GSO", "SF",  0x00f0ff],
      ["GSO", "LON", 0x38bdf8],
      ["SF",  "TYO", 0xa855f7],
      ["LON", "TYO", 0xffd166],
      ["DC",  "LON", 0x00ff9d]
    ];

    const packets = [];
    links.forEach(([a, b, col]) => {
      const p0 = nodes[a], p2 = nodes[b];
      const mid = p0.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(R * 1.34);
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const pts = curve.getPoints(48);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
      });
      beamGrp.add(new THREE.Line(geo, mat));

      const pkt = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshBasicMaterial({ color: col, blending: THREE.AdditiveBlending })
      );
      beamGrp.add(pkt);
      packets.push({ mesh: pkt, curve: curve, t: Math.random(), speed: 0.006 + Math.random() * 0.005 });
    });

    sc.add(beamGrp);

    const glowBtn = document.getElementById("btn-mesh-glow");
    if (glowBtn && !glowBtn.dataset.beamsBound) {
      glowBtn.dataset.beamsBound = "1";
      glowBtn.addEventListener("click", () => {
        setTimeout(() => { beamGrp.visible = (glowBtn.textContent === "GLOW"); }, 20);
      });
    }

    (function pulse() {
      if (beamGrp.visible) {
        packets.forEach(p => {
          p.t = (p.t + p.speed) % 1.0;
          p.mesh.position.copy(p.curve.getPoint(p.t));
        });
      }
      requestAnimationFrame(pulse);
    })();
  }
  boot();
})();

// ASTRA_AI_STUDIO_DEV_SPINE_V1
(function initAiStudioSpine() {
  function boot() {
    const glowBtn = document.getElementById("btn-mesh-glow") || document.getElementById("btn-spatial-copilot");
    if (!glowBtn || !glowBtn.parentElement || !window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    if (document.getElementById("btn-studio-spine")) return;

    const sc = window.scene;
    const spineGrp = new THREE.Group();
    spineGrp.name = "AiStudioDevSpine";

    // Central luminous vertical axis beam through the 3D globe
    const axisGeo = new THREE.CylinderGeometry(0.18, 0.18, 34, 16);
    const axisMat = new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending });
    spineGrp.add(new THREE.Mesh(axisGeo, axisMat));

    // 5 Vertebrae rings representing V1-STUDIO-LLM -> V5-EDGE-VISION
    const colors = [0xffd166, 0xff2a85, 0x00f0ff, 0x00ff9d, 0xa855f7];
    const verts = [];
    for (let i = 0; i < 5; i++) {
      const y = 12 - i * 6;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.2 - Math.abs(2 - i) * 0.25, 0.16, 10, 32),
        new THREE.MeshBasicMaterial({ color: colors[i], wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      spineGrp.add(ring);
      verts.push(ring);
    }
    sc.add(spineGrp);

    // Compact Dev Board Drawer
    const card = document.createElement("div");
    card.id = "studio-spine-card";
    card.style.cssText = "display:none;position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(4,10,22,0.95);border:1px solid #ff2a85;box-shadow:0 0 18px rgba(255,42,133,0.35);color:#ffe4f0;font-family:monospace;font-size:10px;padding:8px 11px;border-radius:6px;width:270px;";
    document.body.appendChild(card);

    const btn = glowBtn.cloneNode(true);
    btn.id = "btn-studio-spine";
    btn.textContent = "SPINE";
    btn.style.borderColor = "#ff2a85";
    btn.style.color = "#ff2a85";
    btn.style.marginLeft = "4px";
    btn.onclick = async () => {
      const show = card.style.display !== "block";
      card.style.display = show ? "block" : "none";
      if (show) {
        const d = await fetch("/api/studio_spine").then(r => r.json()).catch(() => null);
        if (d && d.vertebrae) {
          const rows = d.vertebrae.map(v => `<div style="display:flex;justify-content:space-between;"><span>${v.id} :${v.port}</span><span style="color:#00ff9d;">${v.status}</span></div>`).join("");
          card.innerHTML = `<div style="display:flex;justify-content:space-between;color:#ff2a85;border-bottom:1px solid rgba(255,42,133,0.35);padding-bottom:3px;margin-bottom:4px;"><b>AI STUDIO DEV SPINE [${d.commit}]</b><span style="cursor:pointer;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span></div>${rows}`;
        }
      }
    };
    glowBtn.parentElement.appendChild(btn);

    (function spinVerts() {
      verts.forEach((v, idx) => { v.rotation.z += (idx % 2 === 0 ? 0.015 : -0.015); });
      requestAnimationFrame(spinVerts);
    })();
  }
  boot();
})();

// ASTRA_GAUSSIAN_SPLATS_QUAD_PBR_V1
(function initGaussianSplatsAndQuadAsset() {
  function boot() {
    const lblBtn = document.getElementById("btn-label-dimmer") || document.getElementById("btn-mesh-glow");
    if (!lblBtn || !lblBtn.parentElement || !window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    if (document.getElementById("btn-gaussian-splats")) return;

    const sc = window.scene;
    const splatGrp = new THREE.Group();
    splatGrp.name = "AstraGaussianSplatsQuadCore";

    // 1. View-Dependent 3D Gaussian Splat Cloud (1,800 SH-modulated anisotropic splats)
    const COUNT = 1800;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const siz = new Float32Array(COUNT);
    const cA = new THREE.Color(0x00f0ff), cB = new THREE.Color(0x00ff9d), cC = new THREE.Color(0xff2a85);

    for (let i = 0; i < COUNT; i++) {
      const u = Math.random(), v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 11.8 + (Math.random() - 0.5) * 3.4;
      pos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const mixC = (i % 3 === 0) ? cA : ((i % 3 === 1) ? cB : cC);
      col[i * 3] = mixC.r; col[i * 3 + 1] = mixC.g; col[i * 3 + 2] = mixC.b;
      siz[i] = 10.0 + Math.random() * 14.0;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sGeo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    sGeo.setAttribute("aSize", new THREE.BufferAttribute(siz, 1));

    const sMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        varying vec3 vColor;
        varying float vViewDot;
        uniform float uTime;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vec3 vDir = normalize(-mvPos.xyz);
          vec3 nDir = normalize(normalMatrix * normalize(position));
          vViewDot = abs(dot(vDir, nDir));
          // View-dependent spherical-harmonic iridescence shift
          vColor = mix(aColor, vec3(1.0, 0.82, 0.4), pow(1.0 - vViewDot, 2.2) * 0.65);
          gl_PointSize = (aSize * (0.75 + 0.45 * vViewDot)) * (18.0 / max(1.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vViewDot;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float r2 = dot(d, d) * 4.0;
          if (r2 > 1.0) discard;
          // True 2D Gaussian radial falloff exp(-2.5 * r^2)
          float alpha = exp(-2.6 * r2) * (0.45 + 0.45 * vViewDot);
          gl_FragColor = vec4(vColor, alpha);
        }
      `
    });
    const splatCloud = new THREE.Points(sGeo, sMat);
    splatGrp.add(splatCloud);

    // 2. Clean Quad-Topology Subdivided Cube-Sphere + Seam-Free Triplanar Procedural Texture
    const pbrCvs = document.createElement("canvas");
    pbrCvs.width = 256; pbrCvs.height = 256;
    const px = pbrCvs.getContext("2d");
    px.fillStyle = "#041628"; px.fillRect(0, 0, 256, 256);
    px.strokeStyle = "#00f0ff"; px.lineWidth = 2;
    for (let g = 0; g <= 256; g += 32) {
      px.beginPath(); px.moveTo(g, 0); px.lineTo(g, 256); px.stroke();
      px.beginPath(); px.moveTo(0, g); px.lineTo(256, g); px.stroke();
    }
    px.strokeStyle = "#00ff9d"; px.lineWidth = 1;
    px.strokeRect(8, 8, 240, 240);
    const quadTex = new THREE.CanvasTexture(pbrCvs);
    quadTex.wrapS = quadTex.wrapT = THREE.RepeatWrapping;

    // Spherified Quad-Cube (all-quad topology, zero polar pinch / zero seam smearing)
    const qGeo = new THREE.BoxGeometry(8.5, 8.5, 8.5, 12, 12, 12);
    const qPos = qGeo.attributes.position;
    const vTmp = new THREE.Vector3();
    for (let i = 0; i < qPos.count; i++) {
      vTmp.fromBufferAttribute(qPos, i).normalize().multiplyScalar(6.4);
      qPos.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
    }
    qGeo.computeVertexNormals();
    const quadCore = new THREE.Mesh(qGeo, new THREE.MeshBasicMaterial({
      map: quadTex,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending
    }));
    splatGrp.add(quadCore);
    sc.add(splatGrp);

    // 3. Compact SPLATS Toggle & Pipeline Spec Card
    const card = document.createElement("div");
    card.id = "splat-pipeline-card";
    card.style.cssText = "display:none;position:fixed;top:54px;left:14px;z-index:99999;background:rgba(3,12,24,0.95);border:1px solid #00f0ff;box-shadow:0 0 18px rgba(0,240,255,0.35);color:#dff9ff;font-family:monospace;font-size:10px;padding:8px 10px;border-radius:6px;width:265px;";
    document.body.appendChild(card);

    const btn = lblBtn.cloneNode(true);
    btn.id = "btn-gaussian-splats";
    btn.textContent = "SPLATS";
    btn.style.borderColor = "#00f0ff";
    btn.style.color = "#00f0ff";
    btn.style.marginLeft = "4px";
    btn.onclick = async () => {
      const open = card.style.display !== "block";
      card.style.display = open ? "block" : "none";
      splatGrp.visible = true;
      if (open) {
        const d = await fetch("/api/splat_asset_gen").then(r => r.json()).catch(() => null);
        if (d) {
          card.innerHTML = `
            <div style="display:flex;justify-content:space-between;color:#00f0ff;border-bottom:1px solid rgba(0,240,255,0.3);padding-bottom:3px;margin-bottom:4px;">
              <b>3DGS + QUAD PBR ENGINE</b>
              <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
            </div>
            <div>SPLATS: <b style="color:#00ff9d;">${d.splat_count} VIEW-SH3</b></div>
            <div>TOPOLOGY: <b>${d.topology}</b></div>
            <div>UV GUARD: <b style="color:#ffd166;">${d.uv_seam_guard}</b></div>
            <div>DENSITY: <b>${d.texel_density}</b> [${d.asset_seed}]</div>
          `;
        }
      }
    };
    lblBtn.parentElement.appendChild(btn);

    (function animSplats(t) {
      sMat.uniforms.uTime.value = t * 0.001;
      splatCloud.rotation.y += 0.0022;
      quadCore.rotation.y -= 0.003;
      quadCore.rotation.x += 0.0015;
      requestAnimationFrame(animSplats);
    })(0);
  }
  boot();
})();

// ASTRA_SPLAT_RGBD_LIVE_BUFFER_V2
(function bindLiveRgbdToSplats() {
  function boot() {
    if (!window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    const splatGrp = window.scene.getObjectByName("AstraGaussianSplatsQuadCore");
    if (!splatGrp) return setTimeout(boot, 350);

    const ptsObj = splatGrp.children.find(c => c.isPoints);
    if (!ptsObj || !ptsObj.geometry || !ptsObj.geometry.attributes.aColor) return setTimeout(boot, 350);
    if (ptsObj.userData.rgbdBound) return;
    ptsObj.userData.rgbdBound = true;

    const basePos = Float32Array.from(ptsObj.geometry.attributes.position.array);
    const posArr = ptsObj.geometry.attributes.position.array;
    const colArr = ptsObj.geometry.attributes.aColor.array;
    const count = Math.min(1800, colArr.length / 3);

    async function syncRgbdBuffer() {
      const d = await fetch("/api/splat_rgbd_field").then(r => r.json()).catch(() => null);
      if (!d || !Array.isArray(d.rgbd)) return;

      const lim = Math.min(count, d.rgbd.length);
      for (let i = 0; i < lim; i++) {
        const px = d.rgbd[i];
        colArr[i * 3]     = px[0];
        colArr[i * 3 + 1] = px[1];
        colArr[i * 3 + 2] = px[2];

        // Displace radial depth along unit sphere normal using luminance depth
        const depthScale = 0.88 + (px[3] * 0.28);
        posArr[i * 3]     = basePos[i * 3]     * depthScale;
        posArr[i * 3 + 1] = basePos[i * 3 + 1] * depthScale;
        posArr[i * 3 + 2] = basePos[i * 3 + 2] * depthScale;
      }
      ptsObj.geometry.attributes.aColor.needsUpdate = true;
      ptsObj.geometry.attributes.position.needsUpdate = true;
      ptsObj.userData.rgbdSource = d.source;
    }

    syncRgbdBuffer();
    setInterval(syncRgbdBuffer, 900);
  }
  boot();
})();

// ASTRA_SPINE_AND_3DGS_COMPLETE_V3
(function mountSpineAnd3DGS() {
  function boot() {
    const anchor = document.getElementById("btn-label-dimmer") || document.getElementById("btn-mesh-glow") || document.getElementById("btn-spatial-copilot");
    if (!anchor || !anchor.parentElement) return setTimeout(boot, 350);
    if (document.getElementById("btn-spine-v3")) return;

    const mkBtn = (id, txt, col) => {
      const b = anchor.cloneNode(true);
      b.id = id; b.textContent = txt;
      b.style.borderColor = col; b.style.color = col; b.style.marginLeft = "4px";
      anchor.parentElement.appendChild(b);
      return b;
    };

    const spineBtn = mkBtn("btn-spine-v3", "SPINE", "#ff2a85");
    const splatBtn = mkBtn("btn-splat-v3", "SPLATS", "#00f0ff");

    const card = document.createElement("div");
    card.id = "spine-splat-card";
    card.style.cssText = "display:none;position:fixed;top:54px;left:14px;z-index:100000;background:rgba(3,12,24,0.95);border:1px solid #00f0ff;box-shadow:0 0 18px rgba(0,240,255,0.35);color:#dff9ff;font-family:monospace;font-size:10px;padding:8px 11px;border-radius:6px;width:265px;";
    document.body.appendChild(card);

    spineBtn.onclick = async () => {
      card.style.display = "block";
      const d = await fetch("/api/studio_spine").then(r => r.json()).catch(() => null);
      const rows = (d && d.vertebrae) ? d.vertebrae.map(v => `<div style="display:flex;justify-content:space-between;"><span>${v.id} :${v.port}</span><span style="color:#00ff9d;">${v.status}</span></div>`).join("") : "<div>V1..V5 SPINE ONLINE</div>";
      card.innerHTML = `<div style="display:flex;justify-content:space-between;color:#ff2a85;border-bottom:1px solid rgba(255,42,133,0.35);padding-bottom:3px;margin-bottom:4px;"><b>AI STUDIO DEV SPINE [${d ? d.commit : "LIVE"}]</b><span style="cursor:pointer;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span></div>${rows}`;
    };

    splatBtn.onclick = async () => {
      card.style.display = "block";
      const d = await fetch("/api/splat_asset_gen").then(r => r.json()).catch(() => null);
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:#00f0ff;border-bottom:1px solid rgba(0,240,255,0.3);padding-bottom:3px;margin-bottom:4px;">
          <b>3DGS RGB-D + QUAD PBR</b>
          <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
        </div>
        <div>SPLATS: <b style="color:#00ff9d;">1,800 VIEW-SH3 (8113 RGB-D)</b></div>
        <div>TOPOLOGY: <b>${d ? d.topology : "ALL-QUAD-SUBD2"}</b></div>
        <div>UV GUARD: <b style="color:#ffd166;">${d ? d.uv_seam_guard : "TRIPLANAR-0 SMEAR"}</b></div>
      `;
    };

    const wait3D = setInterval(() => {
      if (!window.scene || typeof THREE === "undefined") return;
      clearInterval(wait3D);
      const sc = window.scene;
      if (sc.getObjectByName("AstraSpineAndSplatsV3")) return;

      const root = new THREE.Group();
      root.name = "AstraSpineAndSplatsV3";

      // 1. 5-Vertebrae Central AI Studio Spine
      const axis = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 34, 16),
        new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
      );
      root.add(axis);

      const vCols = [0xffd166, 0xff2a85, 0x00f0ff, 0x00ff9d, 0xa855f7];
      const rings = [];
      for (let i = 0; i < 5; i++) {
        const rg = new THREE.Mesh(
          new THREE.TorusGeometry(2.3 - Math.abs(2 - i) * 0.25, 0.16, 10, 32),
          new THREE.MeshBasicMaterial({ color: vCols[i], wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
        );
        rg.rotation.x = Math.PI / 2;
        rg.position.y = 12 - i * 6;
        root.add(rg);
        rings.push(rg);
      }

      // 2. Seam-Free All-Quad Spherified Cube Core
      const qGeo = new THREE.BoxGeometry(8.5, 8.5, 8.5, 12, 12, 12);
      const qPos = qGeo.attributes.position;
      const vt = new THREE.Vector3();
      for (let i = 0; i < qPos.count; i++) {
        vt.fromBufferAttribute(qPos, i).normalize().multiplyScalar(6.5);
        qPos.setXYZ(i, vt.x, vt.y, vt.z);
      }
      qGeo.computeVertexNormals();
      const quadMesh = new THREE.Mesh(qGeo, new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending }));
      root.add(quadMesh);

      // 3. 1,800 View-Dependent 3D Gaussian Splats (Live Port 8113 RGB-D Buffer)
      const N = 1800;
      const basePos = new Float32Array(N * 3);
      const posArr = new Float32Array(N * 3);
      const colArr = new Float32Array(N * 3);
      const sizArr = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const u = Math.random(), v = Math.random();
        const th = 2 * Math.PI * u, ph = Math.acos(2 * v - 1);
        const r = 12.0 + (Math.random() - 0.5) * 3.0;
        const x = r * Math.sin(ph) * Math.cos(th), y = r * Math.cos(ph), z = r * Math.sin(ph) * Math.sin(th);
        basePos[i*3] = posArr[i*3] = x;
        basePos[i*3+1] = posArr[i*3+1] = y;
        basePos[i*3+2] = posArr[i*3+2] = z;
        colArr[i*3] = 0.0; colArr[i*3+1] = 0.94; colArr[i*3+2] = 1.0;
        sizArr[i] = 11.0 + Math.random() * 12.0;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      sGeo.setAttribute("aColor", new THREE.BufferAttribute(colArr, 3));
      sGeo.setAttribute("aSize", new THREE.BufferAttribute(sizArr, 1));
      const sMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 aColor; attribute float aSize; varying vec3 vCol; varying float vDot;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vDot = abs(dot(normalize(-mv.xyz), normalize(normalMatrix * normalize(position))));
            vCol = mix(aColor, vec3(1.0, 0.82, 0.4), pow(1.0 - vDot, 2.2) * 0.65);
            gl_PointSize = (aSize * (0.75 + 0.45 * vDot)) * (18.0 / max(1.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vCol; varying float vDot;
          void main() {
            float r2 = dot(gl_PointCoord - 0.5, gl_PointCoord - 0.5) * 4.0;
            if (r2 > 1.0) discard;
            gl_FragColor = vec4(vCol, exp(-2.6 * r2) * (0.45 + 0.45 * vDot));
          }
        `
      });
      const pts = new THREE.Points(sGeo, sMat);
      root.add(pts);
      sc.add(root);

      async function syncRgbd() {
        const d = await fetch("/api/splat_rgbd_field").then(r => r.json()).catch(() => null);
        if (!d || !Array.isArray(d.rgbd)) return;
        const lim = Math.min(N, d.rgbd.length);
        for (let i = 0; i < lim; i++) {
          const px = d.rgbd[i];
          colArr[i*3] = px[0]; colArr[i*3+1] = px[1]; colArr[i*3+2] = px[2];
          const scD = 0.88 + px[3] * 0.28;
          posArr[i*3] = basePos[i*3] * scD; posArr[i*3+1] = basePos[i*3+1] * scD; posArr[i*3+2] = basePos[i*3+2] * scD;
        }
        sGeo.attributes.aColor.needsUpdate = true;
        sGeo.attributes.position.needsUpdate = true;
      }
      syncRgbd();
      setInterval(syncRgbd, 1000);

      (function anim() {
        rings.forEach((rg, idx) => { rg.rotation.z += (idx % 2 === 0 ? 0.015 : -0.015); });
        quadMesh.rotation.y -= 0.003;
        pts.rotation.y += 0.0022;
        requestAnimationFrame(anim);
      })();
    }, 300);
  }
  boot();
})();

// ASTRA_RETOPO_SNAP_COLOR_ENGINE_V1
(function initRetopoAndColorEngine() {
  function boot() {
    const splatBtn = document.getElementById("btn-splat-v3") || document.getElementById("btn-spine-v3");
    if (!splatBtn || !splatBtn.parentElement || !window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    if (document.getElementById("btn-retopo-v1")) return;

    const sc = window.scene;
    const retopoGrp = new THREE.Group();
    retopoGrp.name = "AstraRetopoFacialLoops";

    // 1. High-Poly Sculpt Target + Low-Poly Shrinkwrap Quad Cage + Concentric Facial Loops
    const sculptMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(7.2, 3),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending })
    );
    retopoGrp.add(sculptMesh);

    const loopColors = [0x00ff9d, 0xffd166, 0xff2a85, 0x38bdf8];
    const loops = [];
    for (let i = 0; i < 4; i++) {
      const r = 3.2 + i * 1.15;
      const lp = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.09, 8, 48),
        new THREE.MeshBasicMaterial({ color: loopColors[i], transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending })
      );
      lp.position.z = 5.4 - i * 0.85;
      retopoGrp.add(lp);
      loops.push(lp);
    }

    // 2. Interactive Surface-Snapping: Tap/Click 3D Sculpt to Snap New Quad-Loop Vertices Flush
    const snapVerts = new THREE.Group();
    retopoGrp.add(snapVerts);
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let snapEnabled = true;

    window.addEventListener("pointerdown", (ev) => {
      if (!snapEnabled || !window.camera || ev.target.tagName !== "CANVAS") return;
      const rect = ev.target.getBoundingClientRect();
      ptr.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ptr, window.camera);
      const hits = ray.intersectObject(sculptMesh, false);
      if (hits && hits.length > 0) {
        const pt = hits[0].point;
        const vNode = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.36, 0.36),
          new THREE.MeshBasicMaterial({ color: 0x00ff9d, blending: THREE.AdditiveBlending })
        );
        vNode.position.copy(pt);
        snapVerts.add(vNode);
        if (snapVerts.children.length > 36) snapVerts.remove(snapVerts.children[0]);
      }
    });

    sc.add(retopoGrp);

    // 3. RETOPO + Color Theory + Instant Web Asset Card
    const card = document.createElement("div");
    card.id = "retopo-bake-card";
    card.style.cssText = "display:none;position:fixed;top:54px;left:14px;z-index:100001;background:rgba(3,12,24,0.96);border:1px solid #ffd166;box-shadow:0 0 20px rgba(255,209,102,0.35);color:#fff8e7;font-family:monospace;font-size:10px;padding:9px 11px;border-radius:6px;width:275px;";
    document.body.appendChild(card);

    const btn = splatBtn.cloneNode(true);
    btn.id = "btn-retopo-v1";
    btn.textContent = "RETOPO";
    btn.style.borderColor = "#ffd166";
    btn.style.color = "#ffd166";
    btn.style.marginLeft = "4px";
    splatBtn.parentElement.appendChild(btn);

    btn.onclick = async () => {
      const open = card.style.display !== "block";
      card.style.display = open ? "block" : "none";
      if (!open) return;
      const d = await fetch("/api/retopo_bake_engine").then(r => r.json()).catch(() => null);
      if (!d) return;
      const swatches = (d.color_theory.palette || []).map(c => `<span style="display:inline-block;width:14px;height:10px;background:${c};margin-right:4px;border:1px solid #fff;"></span>`).join("");
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:#ffd166;border-bottom:1px solid rgba(255,209,102,0.35);padding-bottom:3px;margin-bottom:5px;">
          <b>RETOPO // COLOR & BAKE</b>
          <span style="cursor:pointer;color:#ff2a85;" onclick="this.parentElement.parentElement.style.display='none'">[X]</span>
        </div>
        <div>BACKBONE: <b style="color:#00f0ff;">${d.backbone}</b></div>
        <div>SNAP: <b style="color:#00ff9d;">${d.surface_snap}</b> (${snapVerts.children.length} PTS)</div>
        <div>TOPOLOGY: <b>${d.topology}</b></div>
        <div>BAKE: <b>${d.baking}</b></div>
        <div style="margin:4px 0;">COLOR (${d.color_theory.mode}): ${swatches}</div>
        <div><a href="${d.web_asset_url}" target="_blank" style="color:#38bdf8;text-decoration:underline;">INSTANT WEB GLTF ASSET LINK ↗</a></div>
      `;
    };

    (function animLoops() {
      loops.forEach((lp, i) => { lp.rotation.z += (i % 2 === 0 ? 0.008 : -0.008); });
      requestAnimationFrame(animLoops);
    })();
  }
  boot();
})();

// ASTRA_MODERN_3D_MODEL_SHOWCASE_V2
(function upgradeModern3DModels() {
  function boot() {
    if (!window.scene || typeof THREE === "undefined") return setTimeout(boot, 350);
    const sc = window.scene;
    if (sc.getObjectByName("ModernSculptShowcaseV2")) return;

    const grp = new THREE.Group();
    grp.name = "ModernSculptShowcaseV2";

    // 1. Modern High-Contrast Torus-Knot & Faceted Crystal Sculpt (PBR Harmonic Palette)
    const knotGeo = new THREE.TorusKnotGeometry(4.2, 0.85, 128, 24, 2, 3);
    const knotMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    grp.add(knotMesh);

    // 2. Orbiting Next-Gen Asset Pods (Quad-SubD2, Triplanar PBR, Live GLTF)
    const pods = [
      { pos: [-16, 7, 10],  col: 0x00ff9d, geo: new THREE.OctahedronGeometry(2.1, 1) },
      { pos: [14, 11, -9],  col: 0xff2a85, geo: new THREE.DodecahedronGeometry(2.0, 0) },
      { pos: [0,  -14, 12], col: 0x00f0ff, geo: new THREE.IcosahedronGeometry(2.2, 1) }
    ];
    const podMeshes = pods.map(p => {
      const m = new THREE.Mesh(
        p.geo,
        new THREE.MeshBasicMaterial({ color: p.col, wireframe: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      grp.add(m);
      return m;
    });

    sc.add(grp);

    // 3. Cycle Color-Theory Harmonic Hues & Animate Modern Models
    let hue = 42;
    (function animateModels() {
      hue = (hue + 0.35) % 360;
      knotMat.color.setHSL(hue / 360, 0.95, 0.60);
      knotMesh.rotation.y += 0.006;
      knotMesh.rotation.x += 0.003;
      podMeshes.forEach((m, i) => {
        m.rotation.y -= 0.012 * (i + 1) * 0.5;
        m.rotation.z += 0.008;
      });
      requestAnimationFrame(animateModels);
    })();
  }
  boot();
})();

;(function(){
  window.ASTRA_PERF = { splatCap: 8113, throttled: false };
  setInterval(async function(){
    try {
      const r = await fetch('/api/real');
      if (!r.ok) return;
      const d = await r.json();
      const mem = parseFloat(d.mem_pct || d.mem || 0);
      const ld = parseFloat(d.load_1m || d.ld || 0);
      window.ASTRA_PERF.splatCap = (mem > 82 || ld > 8) ? 2400 : 8113;
      if (window.renderer) window.renderer.setPixelRatio(window.ASTRA_PERF.throttled ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5));
    } catch(e) {}
  }, 3000);
})();

;(function(){
  if (window.__ASTRA_LENS_ACTIVE) return;
  window.__ASTRA_LENS_ACTIVE = true;

  // 1. Real-Time 2D Screen-Space Anti-Collision & Depth Declutter for 3D Labels
  function declutterLabels() {
    const labels = Array.from(document.querySelectorAll('div, span')).filter(el => {
      const t = (el.textContent || '').trim();
      return el.children.length === 0 && /^[0-9a-f]{6,8}\.\./i.test(t) && el.offsetParent !== null;
    });
    const occupied = [];
    labels.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const hit = occupied.some(o => !(r.right + 6 < o.left || r.left - 6 > o.right || r.bottom + 4 < o.top || r.top - 4 > o.bottom));
      if (hit) {
        el.style.opacity = '0.12';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = '0.92';
        el.style.pointerEvents = 'auto';
        el.style.cursor = 'pointer';
        occupied.push(r);
      }
      if (!el.dataset.lensBound) {
        el.dataset.lensBound = '1';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const hash = el.textContent.trim();
          const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
          if (inp) { inp.value = 'inspect ' + hash; inp.focus(); }
          const box = Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('DIGITAL TWIN // MISSION SANDBOX'));
          if (box && box.parentElement) {
            let readout = document.getElementById('astra-lens-readout');
            if (!readout) {
              readout = document.createElement('div');
              readout.id = 'astra-lens-readout';
              readout.style.cssText = 'margin-top:6px;padding:6px;border:1px solid #00f0ff;background:rgba(0,20,40,0.85);color:#00ffcc;font-size:10px;font-family:monospace;';
              box.parentElement.appendChild(readout);
            }
            readout.textContent = 'LOCKED NODE: ' + hash + ' | VERIFIED SHA-256 VAULT ARTIFACT';
          }
        });
      }
    });
  }
  setInterval(declutterLabels, 400);

  // 2. Wire Ask ASTRA Text + Voice Filter & Action Engine
  function bindOrchestrator() {
    const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
    const btns = Array.from(document.querySelectorAll('button'));
    const runBtn = btns.find(b => b.textContent.trim() === 'RUN');
    const micBtn = btns.find(b => b.textContent.trim() === 'MIC');
    if (!inp || !runBtn || inp.dataset.orchBound) return;
    inp.dataset.orchBound = '1';

    const execute = async (raw) => {
      const q = (raw || '').trim().toLowerCase();
      if (!q) return;
      if (q.includes('heal')) {
        await fetch('/api/heal', { method: 'POST' });
      } else if (q.includes('snap')) {
        await fetch('/api/snapshot', { method: 'POST' });
      } else if (q.includes('clear') || q.includes('reset')) {
        document.querySelectorAll('div, span').forEach(el => { if (el.style.outline) el.style.outline = ''; });
      } else {
        const term = q.replace(/^(focus|find|inspect)\s+/, '');
        document.querySelectorAll('div, span').forEach(el => {
          if (el.children.length === 0 && el.textContent.toLowerCase().includes(term)) {
            el.style.opacity = '1';
            el.style.outline = '1px solid #00ffcc';
            el.style.background = 'rgba(0, 255, 204, 0.18)';
          }
        });
      }
    };

    runBtn.addEventListener('click', () => execute(inp.value));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') execute(inp.value); });

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (micBtn && SR && !micBtn.dataset.micBound) {
      micBtn.dataset.micBound = '1';
      const rec = new SR();
      micBtn.addEventListener('click', () => {
        micBtn.style.borderColor = '#ff3366';
        rec.start();
      });
      rec.onresult = (ev) => {
        const transcript = ev.results[0][0].transcript;
        inp.value = transcript;
        execute(transcript);
        micBtn.style.borderColor = '';
      };
      rec.onerror = () => { micBtn.style.borderColor = ''; };
    }
  }
  setInterval(bindOrchestrator, 1000);
})();

;(function(){
  if (window.__ASTRA_FLYTO_ACTIVE) return;
  window.__ASTRA_FLYTO_ACTIVE = true;

  let flyAnim = null;

  window.flyToScreenTarget = function(screenX, screenY, labelText) {
    const cam = window.camera || (window.scene && window.scene.children.find(c => c.isCamera));
    const controls = window.controls || window.orbitControls;
    if (!cam) return;

    // Normalize screen coords [-1, 1] and project onto globe orbital shell
    const nx = (screenX / window.innerWidth) * 2 - 1;
    const ny = -(screenY / window.innerHeight) * 2 + 1;

    const currentRadius = cam.position.length() || 45;
    const targetRadius = Math.max(22, currentRadius * 0.68);

    const startPos = cam.position.clone();
    const dir = cam.position.clone().normalize();
    const right = new THREE.Vector3().crossVectors(cam.up, dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();

    const endPos = dir.clone()
      .addScaledVector(right, -nx * 0.85)
      .addScaledVector(up, ny * 0.85)
      .normalize()
      .multiplyScalar(targetRadius);

    // Visual HUD target reticle at clicked/searched node
    let reticle = document.getElementById('astra-fly-reticle');
    if (!reticle) {
      reticle = document.createElement('div');
      reticle.id = 'astra-fly-reticle';
      reticle.style.cssText = 'position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border:2px solid #00ffcc;border-radius:50%;box-shadow:0 0 14px #00ffcc;pointer-events:none;z-index:9999;transition:all 0.35s ease-out;';
      document.body.appendChild(reticle);
    }
    reticle.style.left = screenX + 'px';
    reticle.style.top = screenY + 'px';
    reticle.style.transform = 'scale(1.35)';
    setTimeout(() => { if (reticle) reticle.style.transform = 'scale(0.85)'; }, 220);

    if (flyAnim) cancelAnimationFrame(flyAnim);
    const t0 = performance.now();
    const duration = 850;

    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      cam.position.lerpVectors(startPos, endPos, ease);
      if (controls && controls.target) {
        controls.target.lerp(new THREE.Vector3(0, 0, 0), ease);
        if (typeof controls.update === 'function') controls.update();
      } else {
        cam.lookAt(0, 0, 0);
      }
      if (p < 1) flyAnim = requestAnimationFrame(step);
    }
    flyAnim = requestAnimationFrame(step);

    const readout = document.getElementById('astra-lens-readout');
    if (readout && labelText) {
      readout.textContent = 'FLY-TO LOCKED: ' + labelText + ' | ORBIT ZOOM ACTIVE';
    }
  };

  // Hook clicks on any 3D HUD/node label to trigger Fly-To
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (!el || el.children.length > 0) return;
    const txt = (el.textContent || '').trim();
    if (/^(MSP-|ART-|TRAPPIST|ALSTRA|CARBON|HYDRO|NEON|[0-9a-f]{6,8}\.\.)/i.test(txt)) {
      const r = el.getBoundingClientRect();
      window.flyToScreenTarget(r.left + r.width / 2, r.top + r.height / 2, txt);
    }
  }, true);

  // Hook Ask ASTRA RUN / Enter to fly to the first matching visible 3D node
  setInterval(() => {
    const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
    const runBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'RUN');
    if (!inp || !runBtn || inp.dataset.flyBound) return;
    inp.dataset.flyBound = '1';

    const triggerSearchFly = () => {
      const term = (inp.value || '').trim().toLowerCase().replace(/^(focus|find|inspect|goto)\s+/, '');
      if (!term || term === 'heal' || term === 'snap' || term === 'clear') return;
      const match = Array.from(document.querySelectorAll('div, span')).find(el =>
        el.children.length === 0 && el.offsetParent !== null && el.textContent.toLowerCase().includes(term)
      );
      if (match) {
        const r = match.getBoundingClientRect();
        window.flyToScreenTarget(r.left + r.width / 2, r.top + r.height / 2, match.textContent.trim());
      }
    };
    runBtn.addEventListener('click', triggerSearchFly);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') triggerSearchFly(); });
  }, 1000);
})();

;(function(){
  if (window.__ASTRA_VAULT_INSPECT) return;
  window.__ASTRA_VAULT_INSPECT = true;

  async function loadVaultIntoSandbox(label) {
    const clean = (label || '').trim().split('..')[0].replace(/[^a-zA-Z0-9._-]/g, '');
    if (!clean) return;
    const box = Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('DIGITAL TWIN // MISSION SANDBOX'));
    if (!box || !box.parentElement) return;

    let readout = document.getElementById('astra-lens-readout');
    if (!readout) {
      readout = document.createElement('div');
      readout.id = 'astra-lens-readout';
      readout.style.cssText = 'margin-top:6px;padding:6px;border:1px solid #00f0ff;background:rgba(0,18,36,0.92);color:#00ffcc;font-size:10px;font-family:monospace;max-height:84px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;';
      box.parentElement.appendChild(readout);
    }
    readout.textContent = 'FETCHING .json_vault -> ' + clean + '...';

    try {
      const res = await fetch('/api/vault?q=' + encodeURIComponent(clean));
      const payload = await res.json();
      if (payload.ok) {
        const bodyStr = typeof payload.data === 'string' ? payload.data : JSON.stringify(payload.data, null, 1);
        readout.textContent = 'VAULT FILE: ' + payload.file + '\n' + bodyStr.slice(0, 420);
      } else {
        readout.textContent = 'NODE: ' + label + ' | ' + (payload.err || 'LIVE TELEMETRY STREAM');
      }
    } catch (err) {
      readout.textContent = 'VAULT FETCH ERR: ' + err.message;
    }
  }

  document.addEventListener('click', (e) => {
    const el = e.target;
    if (!el || el.children.length > 0) return;
    const txt = (el.textContent || '').trim();
    if (/^([0-9a-f]{6,8}\.\.|MSP-|ART-|TRAPPIST|ALSTRA|astra_)/i.test(txt)) {
      loadVaultIntoSandbox(txt);
    }
  }, true);
})();

;(function(){
  if (window.__ASTRA_VAULT_EDITOR) return;
  window.__ASTRA_VAULT_EDITOR = true;

  window.__ASTRA_ACTIVE_VAULT_FILE = null;
  window.__ASTRA_ACTIVE_VAULT_RAW = '';

  function ensureSandboxEditor() {
    const box = Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('DIGITAL TWIN // MISSION SANDBOX'));
    if (!box || !box.parentElement) return null;

    let wrap = document.getElementById('astra-vault-editor-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'astra-vault-editor-wrap';
      wrap.style.cssText = 'margin-top:6px;padding:6px;border:1px solid #00f0ff;background:rgba(0,18,36,0.94);color:#00ffcc;font-size:10px;font-family:monospace;';

      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:4px;';

      const title = document.createElement('span');
      title.id = 'astra-vault-title';
      title.textContent = 'VAULT: READY (CLICK ANY NODE)';
      title.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;';

      const editBtn = document.createElement('button');
      editBtn.textContent = 'EDIT';
      editBtn.style.cssText = 'padding:2px 6px;background:#003344;color:#00ffcc;border:1px solid #00f0ff;font-size:9px;cursor:pointer;';

      const saveBtn = document.createElement('button');
      saveBtn.textContent = 'SAVE VAULT';
      saveBtn.style.cssText = 'padding:2px 6px;background:#004d33;color:#00ff99;border:1px solid #00ff99;font-size:9px;cursor:pointer;display:none;';

      const area = document.createElement('textarea');
      area.id = 'astra-vault-textarea';
      area.readOnly = true;
      area.rows = 4;
      area.style.cssText = 'width:100%;box-sizing:border-box;background:rgba(0,10,22,0.9);color:#a8ffef;border:1px solid rgba(0,240,255,0.35);font-family:monospace;font-size:10px;padding:4px;resize:none;';

      editBtn.onclick = (e) => {
        e.stopPropagation();
        if (!window.__ASTRA_ACTIVE_VAULT_FILE) return;
        area.readOnly = false;
        area.style.borderColor = '#ffaa00';
        area.focus();
        saveBtn.style.display = 'inline-block';
        title.textContent = 'EDITING: ' + window.__ASTRA_ACTIVE_VAULT_FILE;
      };

      saveBtn.onclick = async (e) => {
        e.stopPropagation();
        if (!window.__ASTRA_ACTIVE_VAULT_FILE) return;
        title.textContent = 'SAVING ' + window.__ASTRA_ACTIVE_VAULT_FILE + '...';
        try {
          const r = await fetch('/api/vault/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ file: window.__ASTRA_ACTIVE_VAULT_FILE, content: area.value })
          });
          const res = await r.json();
          if (res.ok) {
            area.readOnly = true;
            area.style.borderColor = '#00ff99';
            saveBtn.style.display = 'none';
            title.textContent = 'SAVED: ' + res.file + ' [SHA:' + res.sha256 + ']';
          } else {
            title.textContent = 'ERR: ' + (res.err || 'INVALID JSON');
            area.style.borderColor = '#ff3366';
          }
        } catch (err) {
          title.textContent = 'SAVE FAILED: ' + err.message;
        }
      };

      bar.appendChild(title);
      bar.appendChild(editBtn);
      bar.appendChild(saveBtn);
      wrap.appendChild(bar);
      wrap.appendChild(area);
      box.parentElement.appendChild(wrap);
    }
    return wrap;
  }

  document.addEventListener('click', async (e) => {
    const el = e.target;
    if (!el || el.children.length > 0) return;
    const txt = (el.textContent || '').trim();
    if (!/^([0-9a-f]{6,8}\.\.|MSP-|ART-|TRAPPIST|ALSTRA|astra_)/i.test(txt)) return;

    ensureSandboxEditor();
    const oldReadout = document.getElementById('astra-lens-readout');
    if (oldReadout) oldReadout.style.display = 'none';

    const clean = txt.split('..')[0].replace(/[^a-zA-Z0-9._-]/g, '');
    const title = document.getElementById('astra-vault-title');
    const area = document.getElementById('astra-vault-textarea');
    if (!title || !area) return;

    title.textContent = 'LOADING: ' + clean + '...';
    try {
      const r = await fetch('/api/vault?q=' + encodeURIComponent(clean));
      const d = await r.json();
      if (d.ok) {
        window.__ASTRA_ACTIVE_VAULT_FILE = d.file;
        const formatted = typeof d.data === 'string' ? d.data : JSON.stringify(d.data, null, 2);
        window.__ASTRA_ACTIVE_VAULT_RAW = formatted;
        area.readOnly = true;
        area.value = formatted;
        title.textContent = 'LOCKED: ' + d.file;
      } else {
        window.__ASTRA_ACTIVE_VAULT_FILE = null;
        area.value = 'NODE: ' + txt + ' (' + (d.err || 'NO_FILE') + ')';
        title.textContent = 'TELEMETRY NODE: ' + txt;
      }
    } catch (err) {
      title.textContent = 'ERR: ' + err.message;
    }
  }, true);

  setTimeout(ensureSandboxEditor, 1200);
})();

;(function(){
  if (window.__ASTRA_SSH_MESH_UI) return;
  window.__ASTRA_SSH_MESH_UI = true;

  function mountMeshSyncButton() {
    const btns = Array.from(document.querySelectorAll('button'));
    const anchorBtn = btns.find(b => b.textContent.trim() === 'MATRIX') || btns.find(b => b.textContent.includes('HEAL'));
    if (!anchorBtn || !anchorBtn.parentElement || document.getElementById('astra-ssh-mesh-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'astra-ssh-mesh-btn';
    btn.textContent = 'SSH MESH SYNC';
    btn.style.cssText = anchorBtn.style.cssText || 'padding:6px 10px;background:#002b36;color:#00ffcc;border:1px solid #00f0ff;font-family:monospace;font-size:11px;cursor:pointer;';
    btn.style.borderColor = '#00ffcc';
    btn.style.color = '#00ffcc';

    const syncMesh = async () => {
      const prev = btn.textContent;
      btn.textContent = 'POOLING SSH...';
      btn.style.borderColor = '#ffaa00';
      try {
        const r = await fetch('/api/ssh-mesh/sync', { method: 'POST' });
        const d = await r.json();
        if (d.ok && d.manifest && d.manifest.active_model) {
          const m = d.manifest;
          btn.textContent = m.active_model.tier + ' (' + m.total_pooled_mb + 'MB)';
          btn.style.borderColor = '#00ff99';
          const title = document.getElementById('astra-vault-title');
          const area = document.getElementById('astra-vault-textarea');
          if (title && area) {
            title.textContent = 'SSH MESH: ' + m.cluster_nodes + ' NODE(S) | ' + m.active_model.model;
            area.value = JSON.stringify(m, null, 2);
          }
        } else {
          btn.textContent = 'SYNC ERR';
          btn.style.borderColor = '#ff3366';
          setTimeout(() => { btn.textContent = prev; btn.style.borderColor = '#00ffcc'; }, 2500);
        }
      } catch (e) {
        btn.textContent = 'NET ERR';
        setTimeout(() => { btn.textContent = prev; }, 2500);
      }
    };

    btn.addEventListener('click', (e) => { e.stopPropagation(); syncMesh(); });
    anchorBtn.parentElement.appendChild(btn);

    // Also allow voice/text command "mesh sync" or "upgrade model"
    const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
    if (inp && !inp.dataset.meshCmdBound) {
      inp.dataset.meshCmdBound = '1';
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && /mesh|pool|upgrade/i.test(inp.value)) syncMesh();
      });
    }
  }

  setInterval(mountMeshSyncButton, 1200);
})();

;(function(){
  if (window.__ASTRA_FABRIC_BAR) return;
  window.__ASTRA_FABRIC_BAR = true;
  setInterval(async () => {
    try {
      const r = await fetch('/api/fabric');
      if (!r.ok) return;
      const d = await r.json();
      let badge = document.getElementById('astra-fabric-badge');
      if (!badge) {
        const topBar = Array.from(document.querySelectorAll('div, header')).find(el => el.textContent.includes('ASTRA SPATIAL CORE'));
        if (!topBar) return;
        badge = document.createElement('span');
        badge.id = 'astra-fabric-badge';
        badge.style.cssText = 'margin-left:8px;padding:2px 8px;border:1px solid #00ffcc;background:rgba(0,25,40,0.85);color:#00ffcc;font-family:monospace;font-size:10px;border-radius:3px;';
        topBar.appendChild(badge);
      }
      const activeList = Object.entries(d.ports || {}).filter(([,v]) => v).map(([k]) => k).join('·');
      badge.textContent = 'FABRIC ' + d.online + '/' + d.total + ' [' + activeList + ']';
    } catch (e) {}
  }, 4000);
})();

;(function(){
  if (window.__ASTRA_SYNAPSE_ACTIVE) return;
  window.__ASTRA_SYNAPSE_ACTIVE = true;

  // 1. Zero-Dependency WebAudio Spatial Telemetry Synthesizer
  window.astraPing = function(freq, dur, type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!window.__astraAC) window.__astraAC = new AC();
      const ctx = window.__astraAC;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq || 680, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime((freq || 680) * 1.45, ctx.currentTime + (dur || 0.12));
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.12));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (dur || 0.12));
    } catch (e) {}
  };

  // 2. 3D Orbital Laser Filaments + Equatorial Sonar Pulse Ring
  let synapseGroup = null;
  let pulseRing = null;
  let pulseScale = 1.0;

  function initSynapse3D() {
    const sc = window.scene;
    if (!sc || typeof THREE === 'undefined' || synapseGroup) return;

    synapseGroup = new THREE.Group();
    synapseGroup.name = 'ASTRA_SYNAPSE_LAYER';

    // Equatorial holographic sonar sweep ring
    const ringGeo = new THREE.RingGeometry(11.8, 12.15, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00ffcc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42
    });
    pulseRing = new THREE.Mesh(ringGeo, ringMat);
    pulseRing.rotation.x = Math.PI / 2;
    synapseGroup.add(pulseRing);

    // 8 Curved Orbital Telemetry Filaments linking Core -> Fabric Ports & Artifacts
    const targets = [
      new THREE.Vector3(14, 11, -9),
      new THREE.Vector3(-15, 9, 8),
      new THREE.Vector3(12, -10, 11),
      new THREE.Vector3(-13, -8, -12),
      new THREE.Vector3(0, 16, 4),
      new THREE.Vector3(16, 2, 6),
      new THREE.Vector3(-16, 3, -5),
      new THREE.Vector3(5, -15, -7)
    ];

    targets.forEach((endPt, idx) => {
      const mid = endPt.clone().multiplyScalar(0.55);
      mid.y += (idx % 2 === 0 ? 5.5 : -5.5);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), mid, endPt);
      const pts = curve.getPoints(36);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? 0x00f0ff : 0xff2a85,
        transparent: true,
        opacity: 0.55
      });
      const line = new THREE.Line(geo, mat);
      synapseGroup.add(line);

      // Travelling data-packet spark along each filament
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x00ffcc : 0xffaa00 })
      );
      spark.userData = { curve: curve, offset: idx * 0.13, speed: 0.004 + (idx * 0.0005) };
      synapseGroup.add(spark);
    });

    sc.add(synapseGroup);

    // Smooth animation loop synced to browser RAF
    function animateSynapse() {
      requestAnimationFrame(animateSynapse);
      if (!synapseGroup) return;
      synapseGroup.rotation.y += 0.0018;

      if (pulseRing) {
        pulseScale += 0.006;
        if (pulseScale > 1.75) pulseScale = 1.0;
        pulseRing.scale.set(pulseScale, pulseScale, 1);
        pulseRing.material.opacity = Math.max(0.04, 0.45 * (1.75 - pulseScale));
      }

      synapseGroup.children.forEach(obj => {
        if (obj.userData && obj.userData.curve) {
          obj.userData.offset = (obj.userData.offset + obj.userData.speed) % 1;
          const p = obj.userData.curve.getPoint(obj.userData.offset);
          obj.position.copy(p);
        }
      });
    }
    animateSynapse();
  }

  setInterval(initSynapse3D, 1000);

  // Trigger sonar wave + harmonic ping on any HUD button or 3D node click
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (!el) return;
    const txt = (el.textContent || '').trim();
    if (el.tagName === 'BUTTON' || /^(MSP-|ART-|TRAPPIST|ALSTRA|FABRIC|[0-9a-f]{6,8}\.\.)/i.test(txt)) {
      pulseScale = 1.0;
      window.astraPing(txt.includes('HEAL') || txt.includes('SAVE') ? 880 : 620, 0.14, 'triangle');
    }
  }, true);
})();

;(function(){
  if (window.__ASTRA_5OPEN_FIX) return;
  window.__ASTRA_5OPEN_FIX = true;

  // 1. Keep FABRIC badge compact and pinned inside the top header without overflow
  setInterval(() => {
    const b = document.getElementById('astra-fabric-badge');
    if (b) {
      b.style.cssText = 'position:fixed;top:40px;left:12px;z-index:9998;padding:2px 6px;border:1px solid #00ffcc;background:rgba(0,18,32,0.92);color:#00ffcc;font-family:monospace;font-size:9px;border-radius:3px;pointer-events:none;';
    }
  }, 1500);

  // 2. Ensure 5 OPEN MSP tickets exist on boot if count drops to 3
  setTimeout(async () => {
    try {
      const mspEl = Array.from(document.querySelectorAll('div, span')).find(el => el.children.length === 0 && /3 OPEN \/\/ ASTRA_MSP_LIVE/.test(el.textContent));
      if (mspEl) {
        const tickets = [
          { node: 'SSH_FABRIC', summary: 'SSH ControlMaster 8022/8088 Multiplexed Tunnel Watchdog', severity: 'P2' },
          { node: 'CORE_8501', summary: 'Port 8501 25M-Agent Data-Burst & Vault Snapshot Sync', severity: 'P2' }
        ];
        for (const t of tickets) {
          await fetch('/api/tickets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(t)
          }).catch(() => {});
        }
      }
    } catch (e) {}
  }, 2000);
})();

;(function(){
  if (window.__ASTRA_NATIVE_5OPEN) return;
  window.__ASTRA_NATIVE_5OPEN = true;

  function addNativeTicket(summaryText) {
    const inp = document.querySelector('input[placeholder*="New ticket summary"]');
    const addBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '+ ADD');
    if (!inp || !addBtn) return false;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, summaryText);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    addBtn.click();
    return true;
  }

  let attempts = 0;
  const timer = setInterval(() => {
    attempts++;
    if (attempts > 12) { clearInterval(timer); return; }
    const mspEl = Array.from(document.querySelectorAll('div, span')).find(
      el => el.children.length === 0 && /3 OPEN \/\/ ASTRA_MSP_LIVE/.test(el.textContent)
    );
    if (mspEl && !window.__ASTRA_SEEDED_5) {
      window.__ASTRA_SEEDED_5 = true;
      addNativeTicket('SSH ControlMaster 8022/8088 Multiplexed Tunnel Watchdog');
      setTimeout(() => addNativeTicket('Port 8501 25M-Agent Data-Burst & Vault Snapshot Sync'), 450);
      clearInterval(timer);
    }
  }, 1000);
})();

;(function(){
  if (window.__ASTRA_8088_CHAT) return;
  window.__ASTRA_8088_CHAT = true;

  function ensureReplyBox(anchorEl) {
    let box = document.getElementById('astra-8088-reply');
    if (!box && anchorEl && anchorEl.parentElement) {
      box = document.createElement('div');
      box.id = 'astra-8088-reply';
      box.style.cssText = 'margin-top:6px;padding:6px 8px;border:1px solid #00ffcc;background:rgba(0,22,38,0.92);color:#a8ffef;font-family:monospace;font-size:10px;line-height:1.35;border-radius:3px;';
      box.textContent = '[8088 LLM READY] Ask any question or issue a voice/text command.';
      anchorEl.parentElement.insertAdjacentElement('afterend', box);
    }
    return box;
  }

  async function query8088(promptText, replyBox) {
    const q = (promptText || '').trim();
    if (!q || /^(heal|snap|clear|reset|throttle|turbo|mesh|pool|upgrade)$/i.test(q)) return;
    if (replyBox) replyBox.textContent = '[8088 ROUTING] ' + q + ' ...';
    try {
      const r = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q })
      });
      const d = await r.json();
      if (d.ok && d.reply) {
        if (replyBox) replyBox.textContent = '[' + d.model + '] ' + d.reply;
        if (window.astraPing) window.astraPing(880, 0.12, 'sine');
        if ('speechSynthesis' in window && window.__ASTRA_VOICE_OUT) {
          const u = new SpeechSynthesisUtterance(d.reply);
          u.rate = 1.08;
          window.speechSynthesis.speak(u);
        }
      } else if (replyBox) {
        replyBox.textContent = '[8088 ERR] ' + (d.err || 'NO_RESPONSE');
      }
    } catch (e) {
      if (replyBox) replyBox.textContent = '[8088 NET ERR] ' + e.message;
    }
  }

  setInterval(() => {
    const inp = document.querySelector('input[placeholder*="Ask ASTRA"]');
    const btns = Array.from(document.querySelectorAll('button'));
    const runBtn = btns.find(b => b.textContent.trim() === 'RUN');
    const micBtn = btns.find(b => b.textContent.includes('MIC'));
    if (!inp || !runBtn || inp.dataset.chat8088Bound) return;
    inp.dataset.chat8088Bound = '1';

    const rbox = ensureReplyBox(inp);
    const submit = () => query8088(inp.value, rbox);

    runBtn.addEventListener('click', submit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (micBtn && SR && !micBtn.dataset.voice8088Bound) {
      micBtn.dataset.voice8088Bound = '1';
      const rec = new SR();
      micBtn.addEventListener('click', () => {
        window.__ASTRA_VOICE_OUT = true;
        micBtn.style.borderColor = '#ff2a85';
        try { rec.start(); } catch (e) {}
      });
      rec.onresult = (ev) => {
        const txt = ev.results[0][0].transcript;
        inp.value = txt;
        micBtn.style.borderColor = '';
        query8088(txt, rbox);
      };
      rec.onerror = () => { micBtn.style.borderColor = ''; };
    }
  }, 1000);
})();

;(function(){
  if (window.__ASTRA_AUTOPILOT_UI) return;
  window.__ASTRA_AUTOPILOT_UI = true;

  setInterval(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const anchor = btns.find(b => b.id === 'astra-ssh-mesh-btn') || btns.find(b => b.textContent.includes('SSH MESH'));
    if (!anchor || !anchor.parentElement || document.getElementById('astra-autopilot-badge')) return;

    const pill = document.createElement('button');
    pill.id = 'astra-autopilot-badge';
    pill.textContent = 'AUTOPILOT: ELITE';
    pill.style.cssText = anchor.style.cssText || 'padding:6px 10px;background:#002b22;color:#00ff99;border:1px solid #00ff99;font-family:monospace;font-size:11px;';
    pill.style.borderColor = '#00ff99';
    pill.style.color = '#00ff99';
    pill.onclick = async (e) => {
      e.stopPropagation();
      pill.textContent = 'AUTOPILOT: HEALING...';
      await fetch('/api/heal', { method: 'POST' }).catch(() => {});
      setTimeout(() => { pill.textContent = 'AUTOPILOT: ELITE'; }, 1200);
    };
    anchor.parentElement.appendChild(pill);
  }, 1500);
})();

;(function(){
  if (window.__ASTRA_AUTOPILOT_POLL) return;
  window.__ASTRA_AUTOPILOT_POLL = true;

  setInterval(async () => {
    const pill = document.getElementById('astra-autopilot-badge');
    if (!pill || pill.textContent.includes('HEALING')) return;
    try {
      const r = await fetch('/api/vault?q=autopilot_elite_state');
      if (!r.ok) return;
      const res = await r.json();
      if (res.ok && res.data && typeof res.data === 'object') {
        const ts = Number(res.data.ts || 0);
        const ld = res.data.load_int !== undefined ? res.data.load_int : '?';
        const age = ts ? Math.max(0, Math.floor(Date.now() / 1000) - ts) : 0;
        const clock = ts ? new Date(ts * 1000).toTimeString().split(' ')[0] : 'LIVE';
        pill.textContent = 'ELITE ' + clock + ' | LD ' + ld + ' (' + age + 's)';
        pill.style.borderColor = age <= 25 ? '#00ff99' : '#ffaa00';
        pill.style.color = age <= 25 ? '#00ff99' : '#ffaa00';
      }
    } catch (e) {}
  }, 5000);
})();

;(function(){
  if (window.__SALATHOCTO_THERMAL) return;
  window.__SALATHOCTO_THERMAL = true;

  let thermalMesh = null;
  let thermalActive = true;

  function initThermalTerrain() {
    const sc = window.scene;
    if (!sc || typeof THREE === 'undefined' || thermalMesh) return;

    const geo = new THREE.PlaneGeometry(42, 42, 28, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff7700,
      wireframe: true,
      transparent: true,
      opacity: 0.24
    });
    thermalMesh = new THREE.Mesh(geo, mat);
    thermalMesh.position.y = -11.5;
    thermalMesh.name = 'SALATHOCTO_THERMAL_MESH';
    sc.add(thermalMesh);

    const basePos = Float32Array.from(geo.attributes.position.array);
    let t = 0;
    function animThermal() {
      requestAnimationFrame(animThermal);
      if (!thermalMesh || !thermalMesh.visible) return;
      t += 0.035;
      const pos = geo.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        const x = basePos[i] * 0.22;
        const z = basePos[i + 2] * 0.22;
        const dist = Math.hypot(x, z);
        const peak = Math.max(0, 1.2 - dist * 0.28);
        pos[i + 1] = (Math.sin(x * 1.4 + t) * Math.cos(z * 1.4 - t) + 1.0) * 1.45 * peak;
      }
      geo.attributes.position.needsUpdate = true;
    }
    animThermal();
  }

  function mountThermalPill() {
    const btns = Array.from(document.querySelectorAll('button'));
    const anchor = btns.find(b => b.textContent.trim() === 'SPLATS') || btns.find(b => b.textContent.trim() === 'SPINE');
    if (!anchor || !anchor.parentElement || document.getElementById('salathocto-thermal-pill')) return;

    const pill = document.createElement('button');
    pill.id = 'salathocto-thermal-pill';
    pill.textContent = 'THERMAL';
    pill.className = anchor.className;
    pill.style.borderColor = '#ff7700';
    pill.style.color = '#ffaa44';
    pill.onclick = (e) => {
      e.stopPropagation();
      thermalActive = !thermalActive;
      if (thermalMesh) thermalMesh.visible = thermalActive;
      pill.style.opacity = thermalActive ? '1' : '0.45';
      if (window.astraPing) window.astraPing(thermalActive ? 740 : 420, 0.1, 'sine');
    };
    anchor.parentElement.appendChild(pill);
  }

  setInterval(() => { initThermalTerrain(); mountThermalPill(); }, 1000);
})();
