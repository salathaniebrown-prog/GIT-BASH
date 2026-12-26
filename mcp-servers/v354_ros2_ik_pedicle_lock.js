(function(){
  if (window.__ASTRA_V354__) return;
  window.__ASTRA_V354__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let ikLocked = true, phase = 0, ikState = null;

  // Ensure v348 inspector card has solid background and high z-index so text never bleeds
  const insp = document.getElementById('astra-v348-inspector');
  if (insp) {
    insp.style.background = 'rgba(5,12,24,0.97)';
    insp.style.zIndex = '9998';
  }

  const card = document.createElement('div');
  card.id = 'astra-v354-ik-card';
  card.style.cssText = 'position:fixed;top:448px;right:10px;width:196px;z-index:9993;background:rgba(6,15,28,0.92);border:1px solid #50fa7b88;border-radius:6px;padding:6px 8px;font-family:monospace;font-size:8.6px;color:#dff9ff;box-shadow:0 0 14px rgba(80,250,123,0.18);';
  card.innerHTML = [
    LT+'div style="color:#50fa7b;font-weight:bold;margin-bottom:2px;"'+GT+'ROS2 :8310 // 7-DOF IK ARM'+LT+'/div'+GT,
    LT+'div id="v354-bus" style="color:#8be9fd;"'+GT+'ROS2 BUS: ONLINE // ERR 0.08mm'+LT+'/div'+GT,
    LT+'div id="v354-jnt" style="color:#ffd280;"'+GT+'J1:24.5° J2:-41.8° J3:68.2°'+LT+'/div'+GT,
    LT+'div id="v354-stf" style="color:#ff9ec7;margin-bottom:4px;"'+GT+'STIFFNESS: 145 Nm/rad [LOCK]'+LT+'/div'+GT,
    LT+'button id="v354-lck" style="width:100%;background:#50fa7b28;border:1px solid #50fa7b;color:#50fa7b;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'IK LOCK -> PEDICLE: ON'+LT+'/button'+GT
  ].join('');
  document.body.appendChild(card);

  document.getElementById('v354-lck').onclick = async () => {
    ikLocked = !ikLocked;
    const btn = document.getElementById('v354-lck');
    btn.textContent = ikLocked ? 'IK LOCK -> PEDICLE: ON' : 'IK LOCK -> PEDICLE: FREE';
    btn.style.borderColor = ikLocked ? '#50fa7b' : '#ffb347';
    btn.style.color = ikLocked ? '#50fa7b' : '#ffb347';
    window.__V343_LAST_EXEC__ = ikLocked ? 'ik_pedicle_lock' : 'ik_free';
    await fetch('/api/v349/exec?op=' + window.__V343_LAST_EXEC__).catch(() => {});
  };

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9986;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawRoboticIK() {
    phase += ikLocked ? 0.02 : 0.055;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height, cx = w * 0.50, cy = h * 0.52;

    // Dual 7-DoF Articulated Unitree H1/G1 Robotic Manipulator Arms converging on L1 Pedicle
    Array.of(-1, 1).forEach(side => {
      const baseX = cx + side * 132, baseY = cy - 82;
      const elbowX = cx + side * (78 + Math.sin(phase) * (ikLocked ? 3 : 14));
      const elbowY = cy - (38 + Math.cos(phase) * (ikLocked ? 2 : 12));
      const wristX = cx + side * (36 + Math.cos(phase * 1.3) * (ikLocked ? 1.5 : 8));
      const wristY = cy - (14 + Math.sin(phase * 1.3) * (ikLocked ? 1.5 : 8));
      const tipX = cx + side * 14, tipY = cy;

      ctx.strokeStyle = ikLocked ? 'rgba(80, 250, 123, 0.72)' : 'rgba(255, 179, 71, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(wristX, wristY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Servo Joint Nodes (Shoulder, Elbow, Wrist TCP)
      Array.of(Array.of(baseX, baseY), Array.of(elbowX, elbowY), Array.of(wristX, wristY)).forEach(pt => {
        ctx.fillStyle = '#071426';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.at(0), pt.at(1), 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });

    requestAnimationFrame(drawRoboticIK);
  }
  drawRoboticIK();

  async function pollIK() {
    const d = await fetch('/api/v354/ik_solve?lock=' + (ikLocked ? '1' : '0')).then(r => r.json()).catch(() => null);
    if (!d) return;
    ikState = d;
    window.__UNITREE_TWIN_STATE__ = { joints: d.joints, tcp: d.tcp, mode: 'H1/G1-IK' };
    const b = document.getElementById('v354-bus');
    const j = document.getElementById('v354-jnt');
    const s = document.getElementById('v354-stf');
    if (b) b.textContent = 'ROS2 :8310 ' + d.ros8310 + ' // ERR ' + d.err_mm + 'mm';
    if (j && d.joints) j.textContent = 'J1:' + d.joints.at(0) + '° J2:' + d.joints.at(1) + '° J3:' + d.joints.at(2) + '°';
    if (s) s.textContent = 'STIFF: ' + d.stiff_nm + ' Nm/rad [' + (d.locked ? 'LOCK' : 'FREE') + ']';
  }
  pollIK(); setInterval(pollIK, 1300);
})();