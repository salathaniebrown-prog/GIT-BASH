const c = document.getElementById('scene');
const ctx = c.getContext('2d');
let W, H, t = 0, cam = 'AISLE', spike = false, gridCut = false, cutSec = 90, mi = 4;
function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

function toggleSpike() {
  spike = !spike;
  document.getElementById('gw-txt').textContent = spike
    ? '14.6 / 15.0 GW [PHASE-2 SHAVE] | Type-2 Shed -> 2 VM | Type-1 100%'
    : '11.4 / 15.0 GW [PHASE-0] | Solar + 20x Diesel (90s) + BBU';
}

function cycleMi() {
  mi = mi === 2 ? 4 : (mi === 4 ? 8 : 2);
  document.getElementById('hw-txt').textContent = '16x H100 + ' + mi + 'x MI350P (' + (mi * 144) + 'GB HBM3e @ ' + (mi * 4) + 'TB/s)';
}

function applySpec() {
  const inp = document.getElementById('spec-in');
  const v = inp.value.trim();
  if (!v) return;
  document.getElementById('live-msg').textContent = 'LIVE APPLIED: ' + v;
  inp.value = '';
  sealGit(v);
}

function sealGit(note) {
  fetch('/api/commit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: note })
  }).then(r => r.json()).then(d => {
    document.getElementById('live-msg').textContent = 'GIT SEALED [' + (d.commit || 'HEAD') + '] // ALL PORTS SYNCED';
  }).catch(() => {});
}

function draw() {
  t += 0.02;
  ctx.fillStyle = '#03090e';
  ctx.fillRect(0, 0, W, H);
  const cx = W * 0.5 + (cam === 'RDS' ? -W * 0.12 : 0);
  const cy = H * (cam === 'REALSENSE' ? 0.58 : 0.46);

  for (let i = 1; i <= 14; i++) {
    const p = i / 14;
    const sp = W * 0.46 * p;
    const y = cy + H * 0.48 * p;
    ctx.strokeStyle = 'rgba(0,255,213,' + (0.12 + p * 0.35) + ')';
    ctx.beginPath(); ctx.moveTo(cx - sp, y); ctx.lineTo(cx + sp, y); ctx.stroke();

    const rw = 36 * p, rh = 115 * p;
    ctx.fillStyle = 'rgba(8,28,42,0.88)';
    ctx.strokeStyle = '#00ffd5';
    ctx.fillRect(cx - sp * 0.85, y - rh, rw, rh);
    ctx.strokeRect(cx - sp * 0.85, y - rh, rw, rh);

    ctx.strokeStyle = (i >= 5 && i <= 9) ? '#ffcf66' : '#00e5ff';
    ctx.fillRect(cx + sp * 0.85 - rw, y - rh, rw, rh);
    ctx.strokeRect(cx + sp * 0.85 - rw, y - rh, rw, rh);
  }

  const az = 0.55 + Math.sin(t * 0.7) * 0.25;
  const ax = cx + Math.sin(t * 1.1) * (W * 0.08);
  const ay = cy + H * 0.36 * az;
  ctx.fillStyle = 'rgba(0,255,213,0.18)';
  ctx.beginPath();
  ctx.moveTo(ax, ay - 16);
  ctx.lineTo(ax - 75 * az, ay - 110 * az);
  ctx.lineTo(ax + 75 * az, ay - 110 * az);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#76ff03';
  ctx.fillRect(ax - 16 * az, ay - 20 * az, 32 * az, 14 * az);
  ctx.fillStyle = '#ffffff';
  ctx.font = '10px monospace';
  ctx.fillText('AMR // REALSENSE D455 + GMSL3', ax - 75, ay + 14);
  requestAnimationFrame(draw);
}
draw();

setInterval(() => {
  if (gridCut && cutSec > 0) {
    cutSec--;
    document.getElementById('gw-txt').textContent = 'GRID CUT -> BBU BRIDGE | 20x DIESEL: T-' + cutSec + 's';
  }
  fetch('/api/ports').then(r => r.json()).then(p => {
    document.getElementById('port-badge').textContent = Object.entries(p).map(([k, v]) => k + ':' + v).join(' | ');
  }).catch(() => {});
}, 1500);
