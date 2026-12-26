(function(){
  if (window.__ASTRA_V367__) return;
  window.__ASTRA_V367__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let armed = false;

  const apexBar = document.getElementById('astra-v366-apex-bar');
  if (apexBar) {
    const pxBtn = document.createElement('button');
    pxBtn.id = 'v367-arm-btn';
    pxBtn.style.cssText = 'background:#ffb34722;border:1px solid #ffb347;color:#ffd280;font-size:7.5px;padding:1px 6px;border-radius:3px;cursor:pointer;font-weight:bold;';
    pxBtn.textContent = 'PX4: ARM';
    pxBtn.onclick = () => {
      armed = !armed;
      pxBtn.textContent = armed ? 'PX4: ARMED' : 'PX4: ARM';
      pxBtn.style.borderColor = armed ? '#ff5577' : '#ffb347';
      pxBtn.style.color = armed ? '#ff8da1' : '#ffd280';
      pollPx4();
    };
    apexBar.appendChild(pxBtn);
  }

  async function pollPx4() {
    const d = await fetch('/api/v367/px4_mavlink?arm=' + (armed ? '1' : '0')).then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    const st = document.getElementById('v366-st');
    if (st) {
      st.textContent = d.link + ' | ' + (d.armed ? 'ARMED ' : 'STBY ') + d.lat + ',' + d.lon + ' ALT:' + d.alt_m + 'm HDG:' + d.hdg + '°';
    }
    if (window.ASTRA_BUS) window.ASTRA_BUS.px4 = d;
  }
  setTimeout(pollPx4, 1500);
  setInterval(pollPx4, 2500);
})();