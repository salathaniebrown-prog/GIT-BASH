#!/usr/bin/env python3
import ctypes, gc, os, signal, sqlite3, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
class Cockpit8321Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=os.path.expanduser('~/projects/GIT-BASH'), **kw)
    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        if self.path in ('/', '/index.html'): self.path = '/constellation_ui.html'
        return super().do_GET()
    def log_message(self, *a): pass
import vdc_crypto_bridge as bridge, vdc_autoscale_mesh as mesh, vdc_perf_telemetry as perf
import vdc_rebalancer as rebal, vdc_crypto_exchange as exch, vdc_yield_harvester as harv
import vdc_port_controller as portctl, vdc_audit_export as audit, vdc_airgap_vault as vault
import vdc_enterprise_hsm as hsm, vdc_vault_backup as bkp, vdc_gpu_ram_fabric as gpuram
import vdc_nano as nano, vdc_nano_master as nmaster, vdc_dev_bounties as devb
import vdc_evm_sandbox as evms, vdc_zk_sequencer as zks, vdc_ai_trainer as ait

ThreadingHTTPServer.allow_reuse_address = True
signal.signal(signal.SIGHUP, signal.SIG_IGN)
gc.set_threshold(350, 4, 4)
DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
perf.TARGETS = {"vdc_unified_core": "vdc_unified_core.py"}

def trim_mem():
    gc.collect()
    try:
        with sqlite3.connect(DB_PATH) as c:
            c.execute("PRAGMA wal_checkpoint(TRUNCATE);"); c.execute("PRAGMA cache_size=-1500;")
        ctypes.CDLL("libc.so").malloc_trim(0)
    except Exception: pass

def loop():
    last_brief = last_bkp = last_zk = time.time()
    while True:
        try:
            mesh.evaluate_autoscale_and_slashing(); rebal.rebalance_zones(); harv.harvest_yield()
            exch.sync_all_online_wallets(); perf.record_perf_snapshot()
            if time.time() - last_zk >= 900: zks.seal_zk_batch(); last_zk = time.time()
            if time.time() - last_brief >= 3600: bridge.speak_hourly_briefing(force=False); audit.export_dossier(); last_brief = time.time()
            if time.time() - last_bkp >= 86400: audit.export_dossier(); bkp.run_daily_snapshot(); last_bkp = time.time()
        except Exception: pass
        portctl.enforce_lean_mode(); trim_mem(); time.sleep(20)

if __name__ == "__main__":
    bridge.init_db(); exch.init_crypto_db(); exch.sync_all_online_wallets(); vault.init_vault(); hsm.init_hsm(); trim_mem()
    threading.Thread(target=loop, daemon=True).start()
    routes = [(8321, Cockpit8321Handler), (8374, bridge.VDCBridgeHandler), (8376, mesh.AutoscaleSpatialHandler), (8378, perf.PerfHandler), (8380, rebal.RebalanceHandler), (8382, exch.CryptoExchangeHandler), (8384, harv.HarvestHandler), (8386, portctl.PortControlHandler), (8388, vault.AirgapVaultHandler), (8390, hsm.EnterpriseHSMHandler), (8392, gpuram.GPURAMHandler), (8394, nano.NanoHandler), (8396, nmaster.NanoMasterHandler), (8398, devb.DevBountyHandler), (8400, evms.EVMSandboxHandler), (8402, zks.ZKSequencerHandler), (8404, ait.AITrainerHandler)]
    for p, h in routes[:-1]:
        threading.Thread(target=lambda pt=p, hd=h: ThreadingHTTPServer(("127.0.0.1", pt), hd).serve_forever(), daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", routes[-1][0]), routes[-1][1]).serve_forever()
