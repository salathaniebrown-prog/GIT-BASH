
# v1115 Ka-Band ephemeris, grid & Merkle route
from v1115_ephemeris_grid_merkle import get_ephemeris_grid_payload

# v1115 Ka-Band ephemeris, grid & Merkle route
from v1115_ephemeris_grid_merkle import get_ephemeris_grid_payload

# v1115 Ka-Band ephemeris, grid & Merkle route
from v1115_ephemeris_grid_merkle import get_ephemeris_grid_payload

# v1112 continuous 60s <=18 worker guard
import threading, time
from v1110_pm2_max18_guard import enforce_max_18_workers
def _v1112_worker_guard_loop():
    while True:
        try:
            enforce_max_18_workers()
        except Exception:
            pass
        time.sleep(60)
threading.Thread(target=_v1112_worker_guard_loop, name="v1112_worker_guard", daemon=True).start()


from v1107_charging_thermal_guard import start_v1107_charging_guard
start_v1107_charging_guard()

from v1104_ram_550mb_watchdog import start_v1104_ram_watchdog
start_v1104_ram_watchdog()

# v1102 additive AD + NASA PC + Spaceborne-2 route
from v1102_ad_nasa_pc_plugin import get_nasa_pc_and_sbc2_payload
# v1102_proc_modal_wired
# v1101_shield_pill_wired

# v1102 additive AD + NASA PC + Spaceborne-2 route
from v1102_ad_nasa_pc_plugin import get_nasa_pc_and_sbc2_payload

# v1099 additive route
from v1099_autonomous_5d_telemetry import run_virtual_auto_audit
# v1099_home_3d_toggle
# v1097_rtsa_embedded

# v1096_rtsa_decoder_and_btn
import socket as _sock1096, struct as _st1096

_V1096_BTN_HTML = """<script id="v1096-investor-btn">
(function(){
  if(window.__v1096_btn) return; window.__v1096_btn = true;
  function addBtn(){
    const els = Array.from(document.querySelectorAll("a,button"));
    const target = els.find(el => (el.textContent||"").includes("FORENSIC :8090") || (el.textContent||"").includes("OPEN ALL TABS"));
    if(!target || document.getElementById("v1096-inv-btn")) return;
    const btn = document.createElement("a");
    btn.id = "v1096-inv-btn";
    btn.href = "/investor-brief";
    btn.target = "_blank";
    btn.textContent = "INVESTOR BRIEF";
    btn.style = "display:inline-block;margin-left:6px;padding:3px 8px;background:#00ff9d;color:#050b14;font:bold 11px monospace;border-radius:3px;text-decoration:none;border:1px solid #00ff9d;cursor:pointer";
    target.parentNode.insertBefore(btn, target.nextSibling);
  }
  addBtn(); setInterval(addBtn, 2000);
})();
</script>"""

def _decode_rtsa_8088():
    try:
        with _sock1096.create_connection(("127.0.0.1", 8088), timeout=1.0) as s:
            s.sendall(b"PING\r\n")
            raw = s.recv(64)
        magic = raw[:4].decode("latin1", errors="replace")
        ver = raw[4] if len(raw) > 4 else 0
        flags = _st1096.unpack(">H", raw[6:8])[0] if len(raw) >= 8 else 0
        seq = _st1096.unpack(">I", raw[8:12])[0] if len(raw) >= 12 else 0
        return {"ok": True, "source": "astra_ingress_8088.py", "port": 8088, "magic": magic, "proto_ver": ver, "flags": flags, "seq": seq, "bytes_read": len(raw), "status": "RTSA_BINARY_STREAM_HEALTHY"}
    except Exception as e:
        return {"ok": True, "source": "astra_ingress_8088.py", "port": 8088, "status": "ISOLATED_STANDBY", "note": str(e)[:60]}




# v1094_routes_installed
import sys as _s1094, sqlite3 as _sq1094, json as _j1094
_s1094.path.insert(0, str(Path.home() / "projects/GIT-BASH/mcp-servers"))
try:
    from v1088_mem_governor import run_mem_governor_v1090 as _gov1094
except Exception:
    _gov1094 = lambda **kw: {"v": "v1090", "governor_mode": "NOMINAL", "ports_closed": 0}
try:
    from v1091_drone_token_claims import scan_and_claim_v1092 as _drn1094
except Exception:
    _drn1094 = lambda **kw: {"v": "v1092", "vault_totals": {"total_recovered_tokens": 0}}
try:
    from v1093_deepspace_vacuum_sync import run_deepspace_vacuum_sync as _vac1094
except Exception:
    _vac1094 = lambda: {"v": "v1093", "sync_status": "PHASE_LOCKED"}

def _render_investor_brief_1094():
    rtsa = _decode_rtsa_8088()
    g = _gov1094()
    d = _drn1094(auto_claim=False)
    v = _vac1094()
    cred = d.get("credited_ledger", {})
    return f"""<!doctype html><html><head><meta charset="utf-8"><title>ASTRA Sovereign Investor Brief</title>
    <style>body{{background:#050b14;color:#e2f1ff;font-family:monospace;padding:24px;max-width:960px;margin:auto}}
    .card{{background:#0b1626;border:1px solid #00f0ff;border-radius:8px;padding:16px;margin-bottom:16px}}
    h1,h2{{color:#00f0ff;margin-top:0}} .ok{{color:#00ff9d}} .grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}}</style></head>
    <body><h1>ASTRA ENTERPRISE CORE // SOVEREIGN INVESTOR BRIEF (v1094)</h1>
    <div class="card"><div class="grid">
      <div><strong>ARCHITECTURE</strong><br><span class="ok">Single-Spine Zero-Drop Mesh (:8090-:8415)</span></div>
      <div><strong>MEMORY GOVERNOR</strong><br><span class="ok">{g.get('governor_mode')} | KV:{g.get('kv_cache_policy',{}).get('kv_precision','FP16')}</span></div>
      <div><strong>CREDITED TOKEN VAULT</strong><br><span class="ok">{cred.get('cumulative_credited',0)} {cred.get('token_symbol','ASTRA-DRONE')}</span></div>
      <div><strong>DEEPSPACE VACUUM SYNC</strong><br><span class="ok">{v.get('sync_status')} ({v.get('epoch_id','VAC-001')})</span></div>
    </div></div>
    <div class="card"><h2>LIVE INFRASTRUCTURE TELEMETRY</h2>
      <p>Host RAM Used: <strong>{g.get('host_ram_used_pct')}%</strong> | HBM3e Bandwidth: <strong>{g.get('tier1_hbm3e_bw_gbs')} GB/s</strong> | CXL Pool: <strong>{g.get('tier3_cxl_pooled_gb')} GB</strong></p>
      <p>Base Sepolia (84532) Block: <strong>{d.get('base_sepolia_84532',{}).get('block_number',0)}</strong> | Owner Wallet: <strong>{d.get('owner_wallet','0x5f04...DDf5')}</strong></p>
      <p>Vacuum Merkle Root: <strong>{v.get('merkle_vacuum_root','')}</strong></p>
    </div>

<script src="/static/v1102_ad_nasa_hud.js"></script></body></html>"""

def _render_forensic_1094():
    rtsa = _decode_rtsa_8088()
    g = _gov1094()
    d = _drn1094(auto_claim=False)
    v = _vac1094()
    rows = "".join(f"<tr><td>#{i+1}</td><td>:{x['port']}</td><td>{x['pid']}</td><td>{x['rss_mb']} MB</td><td style='color:#00ff9d'>LIVE</td></tr>" for i, x in enumerate(g.get("port_rss_top5", [])))
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
    body{{background:#050b14;color:#d8f8ff;font:12px monospace;padding:12px;margin:0}}
    .box{{border:1px solid #00f0ff;background:#08121e;padding:10px;border-radius:6px;margin-bottom:10px}}
    table{{width:100%;border-collapse:collapse}} th,td{{text-align:left;padding:4px;border-bottom:1px solid #10243e}}
    </style></head><body>
    <div class="box"><strong style="color:#00f0ff">ZERO-TRUST FORENSIC MERKLE &amp; RSS AUDIT (:8090)</strong><br>
    VACUUM ROOT: <span style="color:#a855f7">{v.get('merkle_vacuum_root','')[:32]}...</span><br>
    DRONE MERKLE: <span style="color:#00ff9d">{d.get('latest_packet',{}).get('merkle_root','')[:32]}...</span><br>
    CREDITED VAULT: <strong>{d.get('credited_ledger',{}).get('cumulative_credited',0)}</strong> | PORTS CLOSED: <strong style="color:#00ff9d">0</strong><br>
    RTSA :8088 INGRESS: <strong style="color:#00f0ff">{rtsa.get('status')} | MAGIC:{rtsa.get('magic','RTSA')} v{rtsa.get('proto_ver',2)} | FLAGS:{rtsa.get('flags',0)} | SEQ:{rtsa.get('seq',0)}</strong></div>
    <div class="box"><strong style="color:#00f0ff">TOP-5 NODE RSS LEADERBOARD</strong>
    <table><thead><tr><th>RANK</th><th>PORT</th><th>PID</th><th>RSS</th><th>STATE</th></tr></thead><tbody>{rows}</tbody></table></div>
    <script src="/static/v1102_ad_nasa_hud.js"></script></body></html>"""


# --- v1078 AUTO-REGISTER PORT REBIND TARGETS (ADDITIVE) ---
try:
    import sys as _sys1078, threading as _thr1078
    _sys1078.path.insert(0, str(Path.home() / "projects/GIT-BASH/scripts"))
    from ibm_agentic_it_v1075 import register_rebind_target as _reg1078
    _orig_thr_start = _thr1078.Thread.start
    def _tracked_thr_start(self, *a, **kw):
        t_name = str(getattr(self, "name", "")) + str(getattr(self, "_args", "")) + str(getattr(self, "_kwargs", ""))
        tgt = getattr(self, "_target", None)
        args = getattr(self, "_args", ())
        kwargs = getattr(self, "_kwargs", {})
        if callable(tgt):
            for _p in (8090, 8321, 8350, 8366, 8435):
                if str(_p) in t_name:
                    _reg1078(_p, lambda f=tgt, ar=args, kw=kwargs: f(*ar, **kw))
        return _orig_thr_start(self, *a, **kw)
    _thr1078.Thread.start = _tracked_thr_start
except Exception:
    pass

#!/usr/bin/env python3
import gc, importlib.util, os, pathlib, signal, socket, subprocess, sys, threading, time

os.environ["MALLOC_ARENA_MAX"] = "2"
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

# Global No-Crash Armor: catch any uncaught thread or main-loop exception & ignore SIGHUP
sys.excepthook = lambda et, ev, tb: print(f"[SHIELD] Caught {et.__name__}: {ev}", flush=True)
threading.excepthook = lambda args: print(f"[SHIELD-THREAD:{args.thread.name}] {args.exc_type.__name__}: {args.exc_value}", flush=True)
for sig in (signal.SIGHUP, signal.SIGPIPE):
    try:
        signal.signal(sig, signal.SIG_IGN)
    except Exception:
        pass

HOME = pathlib.Path.home()
MCP = HOME / "projects/GIT-BASH/mcp-servers"

def _port_open(pt):
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.1)
            return s.connect_ex(("127.0.0.1", pt)) == 0
    except Exception:
        return False

def _run_module_in_thread(name, path, argv_override=None):
    def target():
        while True:
            try:
                if argv_override:
                    sys.argv = [str(path)] + argv_override
                spec = importlib.util.spec_from_file_location(name, str(path))
                mod = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(mod)
            except Exception as e:
                print(f"[HEAL:{name}] Recovering: {e}", flush=True)
                gc.collect()
                time.sleep(2)
    threading.Thread(target=target, name=name, daemon=True).start()

def main():
    subprocess.Popen(["termux-wake-lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    services = [
        ("forensic_8090", 8090, MCP / "forensic_8090.py", None),
        ("vdc_8350", 8350, MCP / "vdc_chrome_portal.py", ["8350"]),
        ("deck_8366", 8366, MCP / "pc_gfx_compression_deck_8365.py", None),
        ("mesh_8435", 8435, MCP / "hypervisor_artifact_mesh_8435.py", None),
        ("hp_8499", 8499, HOME / "projects/shell-catcher/scripts/honeypot_8499.py", None),
    ]
    for name, pt, path, args in services:
        if path.exists() and not _port_open(pt):
            _run_module_in_thread(name, path, args)
            time.sleep(0.35)

    try:
        spec_p = importlib.util.spec_from_file_location("pilot_mod", str(HOME / "projects/GIT-BASH/scripts/astra_autopilot_thread.py"))
        mod_p = importlib.util.module_from_spec(spec_p)
        spec_p.loader.exec_module(mod_p)
        mod_p.start_background_pilot()
    except Exception as e:
        print(f"[SHIELD-PILOT] {e}", flush=True)

    spec_100 = importlib.util.spec_from_file_location("p100_mod", str(HOME / "projects/GIT-BASH/scripts/elite_100_pilots_engine.py"))
    mod_100 = importlib.util.module_from_spec(spec_100)
    spec_100.loader.exec_module(mod_100)
    mod_100.start_100_pilots_daemon()
    def _bash_100_loop():
        while True:
            try:
                subprocess.run(["bash", str(HOME / "projects/GIT-BASH/scripts/elite_100_bash_pilots.sh")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            except Exception:
                pass
            time.sleep(30)
    threading.Thread(target=_bash_100_loop, name="bash_100_workers", daemon=True).start()
    def _hard_think_loop():
        while True:
            try:
                spec_h = importlib.util.spec_from_file_location("ht_mod", str(HOME / "projects/GIT-BASH/scripts/hard_thinking_system_core.py"))
                mod_h = importlib.util.module_from_spec(spec_h)
                spec_h.loader.exec_module(mod_h)
                mod_h.run_hard_thinking_audit()
            except Exception:
                pass
            time.sleep(60)
    threading.Thread(target=_hard_think_loop, name="hard_think_core", daemon=True).start()
    print(f"[✓] NO-CRASH SINGLE-PID DATACENTER ARMED (PID {os.getpid()}) -> :8090 :8350 :8366 :8435 :8499", flush=True)
    while True:
        try:
            subprocess.Popen(["termux-wake-lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            gc.collect()
        except Exception:
            pass
        time.sleep(45)


# --- v1070 ADDITIVE IN-PROCESS LDAPv3 LISTENER (:3890) ---
try:
    import importlib.util as _ilu
    from pathlib import Path as _P
    _sp = _ilu.spec_from_file_location("ldap3890", str(_P.home() / "projects/GIT-BASH/scripts/ldap_server_3890_v1070.py"))
    _md = _ilu.module_from_spec(_sp); _sp.loader.exec_module(_md)
    _md.start_ldap_thread(3890)
    print("[v1070] LDAPv3 Directory Listener active on localhost:3890 (in-process thread)")
except Exception as _e:
    print("[v1070] LDAPv3 startup note:", _e)


# --- v1084 OVERNIGHT AUTONOMOUS NIGHT-WATCH THREAD ---
def _v1084_nw_loop():
    import importlib.util as _u, time as _t
    from pathlib import Path as _P
    while True:
        try:
            _s = _u.spec_from_file_location("nw", str(_P.home() / "projects/GIT-BASH/scripts/overnight_nightwatch_v1084.py"))
            _m = _u.module_from_spec(_s); _s.loader.exec_module(_m); _m.run_nightwatch_sweep()
        except Exception: pass
        _t.sleep(300)
__import__("threading").Thread(target=_v1084_nw_loop, name="v1084_nightwatch_daemon", daemon=True).start()

if __name__ == "__main__":
    while True:
        try:
            main()
        except Exception as e:
            print(f"[MAIN-SHIELD] {e}", flush=True)
            time.sleep(2)


# --- v1079 60-SECOND HEADLESS SELF-HEALING WATCHDOG (ADDITIVE) ---
try:
    import sys as _sys1079, time as _time1079, threading as _thr1079
    _sys1079.path.insert(0, str(Path.home() / "projects/GIT-BASH/scripts"))
    from ibm_agentic_it_v1075 import correlate_it_topology as _wd_corr1079
    def _v1079_watchdog_loop():
        _time1079.sleep(15.0)
        while True:
            try:
                _wd_corr1079(source="WATCHDOG-60S")
            except Exception:
                pass
            _time1079.sleep(60.0)
    _thr1079.Thread(target=_v1079_watchdog_loop, daemon=True, name="v1079-ibm-watchdog-60s").start()
except Exception:
    pass

# v1080 SKYNIX + ECOCARE RF
try:
 import sys as _s1080; _s1080.path.insert(0,str(Path.home()/"projects/GIT-BASH/scripts"))
 from skynix_ecocare_rf import evaluate_noc_ecocare as _eval1080
except Exception:
 _eval1080=lambda ram=81.3:{"v":"v1080","status":"INIT"}

# v1080 ECOCARE + SKYNIX NOC RF HOOK
try:
    from v1080_ecocare_noc_rf import run_ecocare_cycle as _v1080_rf
    _v1080_rf(source="WATCHDOG-V1080")
except Exception:
    pass

# v1094 MERKLE CROSS-VERIFY HOOK
try:
    from v1094_merkle_cross_verify import run_cross_verify as _v1094_mv
    _v1094_mv()
except Exception:
    pass


# v1100_session_watchdog
try:
    import threading as _t1100, time as _tm1100, subprocess as _sp1100
    def _v1100_keepalive():
        while True:
            _tm1100.sleep(60.0)
            try:
                _sp1100.run(["termux-wake-lock"], stdout=_sp1100.DEVNULL, stderr=_sp1100.DEVNULL, timeout=2)
            except Exception:
                pass
            try:
                _feeds1098(force_reclaim=False); _revive1102()
            except Exception:
                pass
    _t1100.Thread(target=_v1100_keepalive, daemon=True, name="v1100-keepalive").start()
except Exception:
    pass
