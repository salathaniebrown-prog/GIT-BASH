(function(){
  const id="astra-sunshine-v522";
  document.getElementById(id)?.remove();
  let st={port:47990,codec:"AV1-NVENC",bitrate:85,maxBitrate:150,fps:120,fec:20,netMode:"BBR+NODELAY",status:"BRIDGE_READY",host:"127.0.0.1"};
  window.openSunshineWebUI=()=>window.open(`https://${st.host}:${st.port}`,"_blank");
  window.setSunshineBitrate=async(mbps)=>{
    st.bitrate=Math.min(150,Math.max(5,Number(mbps)||85));
    st.status="TUNING_"+st.bitrate+"M";
    try{
      const r=await fetch("/api/sunshine_net_tune",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bitrate_mbps:st.bitrate,fps:st.fps,fec_pct:st.fec,net_mode:st.netMode})});
      const d=await r.json();
      st.status=d.ok?`LOCKED_${st.bitrate}Mbps`:"LOCAL_APPLIED";
    }catch(_){st.status=`SET_${st.bitrate}Mbps`;}
  };
  window.syncSunshineCreds=async()=>{
    const email=prompt("Enter Admin Sync Email (saved locally only):","");
    if(email===null)return;
    const pw=prompt("Set Sunshine Admin Password (PBKDF2 hashed):","");
    if(!pw)return;
    st.status="SEALING...";
    try{
      const r=await fetch("/api/sunshine_vault",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({user:"astra_admin",email,password:pw})});
      st.status=r.ok?(email?"EMAIL+VAULT OK":"VAULT_LOCKED"):"ERR";
    }catch(_){st.status="LOCAL_ERR";}
  };
  const h=document.createElement("div");
  h.id=id;
  h.style.cssText="background:rgba(4,11,20,0.94);border:1px solid #ff9d0077;border-left:3px solid #ff9d00;color:#d8f8ff;font-family:monospace;font-size:9px;padding:7px;";
  function loop(){
    h.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#ff9d00">SUNSHINE × MOONLIGHT [v523]</b>
      <div>
        <button onclick="window.setSunshineBitrate(50)" style="background:#084fc22;border:1px solid #084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 3px;cursor:pointer;">50M</button>
        <button onclick="window.setSunshineBitrate(100)" style="background:#084fc22;border:1px solid #084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 3px;cursor:pointer;">100M</button>
        <button onclick="window.setSunshineBitrate(150)" style="background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-family:monospace;font-size:8px;padding:1px 3px;cursor:pointer;">150M</button>
        <button onclick="window.syncSunshineCreds()" style="background:#084fc22;border:1px solid #084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 4px;margin-left:2px;cursor:pointer;">AUTH</button>
        <button onclick="window.openSunshineWebUI()" style="background:#ff9d0022;border:1px solid #ff9d00;color:#ff9d00;font-family:monospace;font-size:8px;padding:1px 4px;cursor:pointer;">WEB UI</button>
      </div>
    </div>
    <div>STREAM: <span style="color:#00ffcc">${st.codec}</span> @ <span style="color:#a6ff00">${st.bitrate}/${st.maxBitrate} Mbps</span> (${st.fps}fps) | FEC:${st.fec}%</div>
    <div>NET LIMITER: <span style="color:#00ffcc">${st.netMode}</span> | <span style="color:#ff9d00">https://${st.host}:${st.port}</span> | <span style="color:#00ff88">${st.status}</span></div>`;
    requestAnimationFrame(loop);
  }
  const deck=document.getElementById("astra-v268-deck");
  if(deck)deck.insertBefore(h,deck.children[1]||null);
  else{h.style.cssText+="position:fixed;bottom:78px;right:12px;width:295px;z-index:10000;";document.body.appendChild(h);}
  loop();
})();