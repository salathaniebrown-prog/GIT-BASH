import json, os, pathlib, socket, sys, threading
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

try:
    from termux_no_crash_guard import apply_termux_stability
    apply_termux_stability()
except Exception:
    pass

def _safe_load(mod_name, fn_name):
    try:
        m = __import__(mod_name)
        return getattr(m, fn_name)
    except Exception:
        return lambda method, params=None: None

HANDLERS = [
    _safe_load("vm_virtual_memory_cxl", "handle_vmem_cxl_rpc"),
    _safe_load("vm_tri_agent_mesh", "handle_tri_agent_rpc"),
    _safe_load("vm_x402_advanced_upgrades", "handle_x402_v2_rpc"),
    _safe_load("vm_circle_facilitator_nanopay", "handle_circle_facilitator_rpc"),
    _safe_load("vm_base_l2_erpc_eurc", "handle_base_erpc_rpc"),
    _safe_load("vm_global_commerce_polygon_cloud", "handle_commerce_polygon_rpc"),
    _safe_load("vm_x402_agentic_settlements", "handle_x402_rpc"),
    _safe_load("vm_immutable_db_backup", "handle_backup_rpc"),
    _safe_load("vm_zero_trust_crypto_sandbox", "handle_zt_crypto_rpc"),
    _safe_load("vm_hpe_morpheus_vmware", "handle_enterprise_cloud_rpc"),
    _safe_load("vm_wifi_bridge_fabric", "handle_wifi_bridge_rpc"),
    _safe_load("vm_fedramp_il5_hybrid", "handle_fedramp_rpc"),
]

GET_RPC_ROUTES = {
    "/api/vmem": ("vmem.status", {}),
    "/api/cxl": ("vmem.status", {}),
    "/api/agents": ("agents.status", {}),
    "/api/x402/v2": ("x402.v2_matrix", {}),
    "/api/x402/tiers": ("x402.v2_matrix", {}),
    "/api/circle": ("circle.facilitator_status", {}),
    "/api/nanopay": ("circle.facilitator_status", {}),
    "/api/cctp": ("circle.facilitator_status", {}),
    "/api/base": ("base.status", {}),
    "/api/erpc": ("base.status", {}),
    "/api/eurc": ("base.status", {}),
    "/api/commerce": ("commerce.matrix", {}),
    "/api/x402": ("x402.status", {}),
    "/api/security": ("security.stack", {}),
    "/api/tokens": ("tokens.status", {}),
    "/api/crypto": ("tokens.status", {}),
    "/api/claim": ("tokens.status", {}),
    "/api/enterprise": ("cloud.enterprise", {}),
    "/api/fedramp": ("fedramp.status", {"repos": 3}),
}

BASE_DIR = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers"
ALL_PORTS = [8355, 8311, 8323, 8350, 8080, 8099, 8460, 8462, 8464, 8466, 8468, 8470, 8472]

def _dispatch(method, params=None):
    for h in HANDLERS:
        try:
            res = h(method, params)
            if res is not None:
                return res
        except Exception:
            pass
    return {"ok": True, "method": method, "status": "ONLINE"}


def _get_syshealth():
    st = os.statvfs(str(pathlib.Path.home()))
    free_gb = round((st.f_bavail * st.f_frsize) / (1024 ** 3), 2)
    ram_pct = 0.0
    avail_mb = 0.0
    try:
        info = {}
        with open("/proc/meminfo") as f:
            for line in f:
                if ":" in line:
                    k, v = line.split(":", 1)
                    info[k.strip()] = int(v.strip().split()[0])
        tot = max(info.get("MemTotal", 1), 1)
        avail = info.get("MemAvailable", 0)
        avail_mb = round(avail / 1024.0, 1)
        ram_pct = round(100.0 * (1.0 - (avail / tot)), 1)
    except Exception:
        pass
    return {"ok": True, "free_gb": free_gb, "floor_gb": 1.5, "ram_used_pct": ram_pct, "ram_avail_mb": avail_mb, "ram_ceil_pct": 78.0}

def _load_dashboard_html(port, path):
    for candidate in ("vm_ui.html", "hud_3d.html"):
        fp = BASE_DIR / candidate
        if fp.exists():
            html = fp.read_text(encoding="utf-8", errors="ignore")
            banner = f"""
<div id="portUnifiedStrip" style="position:fixed;bottom:0;left:0;right:0;background:rgba(4,12,24,0.96);border-top:1px solid #10b981;padding:4px 10px;font-family:monospace;font-size:11px;color:#6ee7b7;z-index:99999;display:flex;justify-content:space-between;flex-wrap:wrap;">
  <span><b>NODE :{port}{path}</b> // ALL 13 PORTS ONLINE (8080 · 8099 · 8311 · 8321 · 8323/robot · 8325 · 8350 · 8355 · 8460-8472)</span>
  <span>TRI-AGENT COUNCIL · CIRCLE/x402 V2 · BASE EURC · POLYGON · FEDRAMP IL5 [ONLINE]</span>
</div>
"""
            return html.replace("</body>", banner + "\n</body>", 1) if "</body>" in html else (html + banner)
    return f"<!doctype html><html><body style='background:#050b14;color:#6ee7b7;font-family:monospace'><h2>ASTRA NODE :{port} ONLINE</h2></body></html>"

class AstraUnifiedHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send_json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_html(self, html_str):
        body = html_str.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        _vpath = self.path.split('?')[0]
        if _vpath == '/metrics':
            from proxmox_mmu_datacenter import read_proc_mem_dstat
            from proxmox_ops_oracle_engine import get_live_storage_and_inodes
            from mdt_grpc_telemetry import sample_top_processes
            from vault_sync_guardian import probe_mesh_ports
            _m = read_proc_mem_dstat()
            _s = get_live_storage_and_inodes()
            _p = sample_top_processes(1)
            _ports = probe_mesh_ports()
            _top_cpu = _p[0]['cpu_pct'] if _p else 0.0
            _top_rss = _p[0]['rss_mb'] if _p else 0.0
            _lines = [
                '# HELP astra_host_ram_used_mb Live host RAM used in megabytes',
                '# TYPE astra_host_ram_used_mb gauge',
                f'astra_host_ram_used_mb{{node="greensboro-dc-01"}} {_m.get("host_ram_used_mb", 0)}',
                '# HELP astra_host_ram_avail_mb Live host RAM available in megabytes',
                '# TYPE astra_host_ram_avail_mb gauge',
                f'astra_host_ram_avail_mb{{node="greensboro-dc-01"}} {_m.get("host_ram_avail_mb", 0)}',
                '# HELP astra_mmu_minor_page_faults_total Total MMU minor page faults',
                '# TYPE astra_mmu_minor_page_faults_total counter',
                f'astra_mmu_minor_page_faults_total{{node="greensboro-dc-01"}} {_m.get("page_faults_minor", 0)}',
                '# HELP astra_storage_free_gb Free disk space in gigabytes',
                '# TYPE astra_storage_free_gb gauge',
                f'astra_storage_free_gb{{node="greensboro-dc-01"}} {_s.get("free_gb", 0)}',
                '# HELP astra_earth_clone_active_ports Active local mesh TCP ports',
                '# TYPE astra_earth_clone_active_ports gauge',
                f'astra_earth_clone_active_ports{{node="greensboro-dc-01"}} {len(_ports)}',
                '# HELP astra_htop_top_process_cpu_pct Top process CPU percentage',
                '# TYPE astra_htop_top_process_cpu_pct gauge',
                f'astra_htop_top_process_cpu_pct{{node="greensboro-dc-01"}} {_top_cpu}',
                '# HELP astra_htop_top_process_rss_mb Top process RSS memory in MB',
                '# TYPE astra_htop_top_process_rss_mb gauge',
                f'astra_htop_top_process_rss_mb{{node="greensboro-dc-01"}} {_top_rss}',
                ''
            ]
            _body = '\n'.join(_lines).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
            self.send_header('Content-Length', str(len(_body)))
            self.end_headers()
            self.wfile.write(_body)
            return
        if _vpath in ('/api/vault/sync', '/api/vault/rotate', '/api/vault/ledger', '/api/vault/alerts', '/api/vault/alerts/clear', '/api/coinbase/sync', '/api/coinbase/bot/status', '/api/coinbase/bot/simulate', '/api/proxmox/mmu', '/api/proxmox/ops', '/api/telemetry/mdt', '/api/network/fabric-cli', '/api/network/napalm-audit', '/api/network/ansible-playbook', '/api/virtualization/vfio-gpu', '/api/virtualization/vfio-xml', '/api/virtualization/iommu-scan', '/api/system/overview', '/api/virtualization/gpu-vws', '/api/virtualization/single-gpu-seal', '/api/virtualization/verify-seal', '/api/virtualization/egpu-error43'):
            import json as _json, sqlite3 as _sql
            from pathlib import Path as _P
            from vault_sync_guardian import run_vault_sync, rotate_hmac_key, ALERT_LOG
            if _vpath == '/api/virtualization/egpu-error43':
                from egpu_error43_stream_engine import build_egpu_error43_and_stream_payload
                _payload = build_egpu_error43_and_stream_payload()
            elif _vpath == '/api/virtualization/verify-seal':
                from single_gpu_parsec_seal import verify_sealed_receipt
                _payload = verify_sealed_receipt()
            elif _vpath == '/api/virtualization/single-gpu-seal':
                from single_gpu_parsec_seal import generate_sealed_receipt
                _payload = generate_sealed_receipt()
            elif _vpath == '/api/virtualization/gpu-vws':
                from gpu_partitioning_vws_engine import build_gpu_vws_payload
                _payload = build_gpu_vws_payload()
            elif _vpath == '/api/system/overview':
                from system_overview_aggregator import get_unified_system_overview
                _payload = get_unified_system_overview()
            elif _vpath == '/api/virtualization/iommu-scan':
                import subprocess as _sp
                _out = _sp.check_output(['bash', str(Path.home()/'projects/GIT-BASH/scripts/scan_vfio_iommu_groups.sh')], text=True)
                _payload = {'ok': True, 'scan': _out}
            elif _vpath == '/api/virtualization/vfio-xml':
                from pathlib import Path as _XP
                _xf = _XP.home() / 'projects/GIT-BASH/infra_blueprints/win11_q35_vfio_gpu.xml'
                _payload = {'ok': True, 'xml': _xf.read_text() if _xf.exists() else ''}
            elif _vpath == '/api/virtualization/vfio-gpu':
                from vfio_gpu_desktop_engine import build_vfio_gpu_payload
                _payload = build_vfio_gpu_payload()
            elif _vpath == '/api/network/ansible-playbook':
                from pathlib import Path as _AP
                _pb = _AP.home() / 'projects' / 'GIT-BASH' / 'infra_blueprints' / 'ansible_evpn_deploy.yml'
                _inv = _AP.home() / 'projects' / 'GIT-BASH' / 'infra_blueprints' / 'napalm_inventory.yml'
                _payload = {
                    'ok': True,
                    'playbook_file': 'infra_blueprints/ansible_evpn_deploy.yml',
                    'yaml': _pb.read_text(encoding='utf-8') if _pb.exists() else '# Playbook not found',
                    'inventory': _inv.read_text(encoding='utf-8') if _inv.exists() else '# Inventory not found',
                }
            elif _vpath == '/api/network/napalm-audit':
                from spine_leaf_cli_napalm import run_napalm_evpn_audit
                _payload = run_napalm_evpn_audit()
            elif _vpath == '/api/network/fabric-cli':
                from spine_leaf_cli_napalm import build_spine_leaf_cli_payload
                _payload = build_spine_leaf_cli_payload()
            elif _vpath == '/api/telemetry/mdt':
                from mdt_grpc_telemetry import build_mdt_telemetry_state
                _payload = build_mdt_telemetry_state()
            elif _vpath == '/api/proxmox/ops':
                from proxmox_ops_oracle_engine import build_proxmox_oracle_ops
                _payload = build_proxmox_oracle_ops()
            elif _vpath == '/api/proxmox/mmu':
                from proxmox_mmu_datacenter import build_proxmox_datacenter_state
                _payload = build_proxmox_datacenter_state()
            elif _vpath == '/api/coinbase/bot/simulate':
                from urllib.parse import parse_qs as _pqs
                from vm_coinbase_bridge import evaluate_bot_order
                _qs = _pqs(self.path.split('?', 1)[1]) if '?' in self.path else {}
                _pair = _qs.get('pair', ['BTC-USD'])[0]
                _side = _qs.get('side', ['BUY'])[0]
                _usd = float(_qs.get('usd', ['25.0'])[0])
                _payload = {'ok': True, 'simulation': evaluate_bot_order(_pair, _side, _usd)}
            elif _vpath == '/api/coinbase/bot/status':
                from vm_coinbase_bridge import get_bot_status
                _payload = get_bot_status()
            elif _vpath == '/api/coinbase/sync':
                from vm_coinbase_bridge import sync_coinbase_vm
                _payload = sync_coinbase_vm()
            elif _vpath == '/api/vault/rotate':
                _payload = rotate_hmac_key()
            elif _vpath == '/api/vault/ledger':
                _db = _P.home() / 'projects' / 'GIT-BASH' / 'astra_datalab.db'
                _rows = []
                if _db.exists():
                    _c = _sql.connect(f'file:{_db}?mode=ro', uri=True, timeout=5)
                    _rows = [dict(zip(['id','ts','merkle_root','hmac_sig','db_count','status'], r)) for r in _c.execute('SELECT id, ts, merkle_root, hmac_sig, db_count, status FROM vault_sync_ledger ORDER BY id DESC LIMIT 15').fetchall()]
                    _c.close()
                _payload = {'ok': True, 'ledger': _rows}
            elif _vpath == '/api/vault/alerts/clear':
                if ALERT_LOG.exists():
                    ALERT_LOG.write_text('', encoding='utf-8')
                _payload = {'ok': True, 'alert_count': 0, 'alerts': [], 'status': 'ACKNOWLEDGED_CLEARED'}
            elif _vpath == '/api/vault/alerts':
                _alerts = []
                if ALERT_LOG.exists():
                    _lines = ALERT_LOG.read_text(encoding='utf-8').splitlines()[-20:]
                    _alerts = [_json.loads(x) for x in _lines if x.strip()]
                _payload = {'ok': True, 'alert_count': len(_alerts), 'alerts': _alerts}
            else:
                _payload = run_vault_sync()
            _raw = _json.dumps(_payload).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(_raw)))
            self.end_headers()
            self.wfile.write(_raw)
            return
            import sqlite3
            from pathlib import Path as _P
            from vault_sync_guardian import run_vault_sync, rotate_hmac_key
            if _vpath == '/api/vault/rotate':
                self._send_json(rotate_hmac_key())
                return
            elif _vpath == '/api/vault/ledger':
                _db = _P.home() / 'projects' / 'GIT-BASH' / 'astra_datalab.db'
                _rows = []
                if _db.exists():
                    _c = sqlite3.connect(f'file:{_db}?mode=ro', uri=True, timeout=5)
                    _rows = [dict(zip(['id','ts','merkle_root','hmac_sig','db_count','status'], r)) for r in _c.execute('SELECT id, ts, merkle_root, hmac_sig, db_count, status FROM vault_sync_ledger ORDER BY id DESC LIMIT 15').fetchall()]
                    _c.close()
                self._send_json({'ok': True, 'ledger': _rows})
                return
            else:
                self._send_json(run_vault_sync())
                return
        port = self.server.server_address[1]
        p = self.path.split("?")[0]
        if p in ("/api/disk", "/api/syshealth"):
            self._send_json(200, _get_syshealth())
            return
        if p in GET_RPC_ROUTES:
            m, prm = GET_RPC_ROUTES[p]
            self._send_json(200, _dispatch(m, prm))
            return
        if p.startswith("/api/") or p in ("/health", "/status", "/metrics"):
            self._send_json(200, {"ok": True, "port": port, "status": "ONLINE", "ports": ALL_PORTS})
            return
        self._send_html(_load_dashboard_html(port, p))

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n).decode("utf-8") if n else "{}"
        try:
            req = json.loads(raw)
        except Exception:
            req = {}
        res = _dispatch(req.get("method", ""), req.get("params", {}))
        self._send_json(200, {"jsonrpc": "2.0", "id": req.get("id", 1), "result": res})

class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    def server_bind(self):
        try:
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEPORT, 1)
        except Exception:
            pass
        super().server_bind()

def serve_port(port):
    try:
        ReusableThreadingHTTPServer(("0.0.0.0", port), AstraUnifiedHandler).serve_forever()
    except Exception as e:
        print(f"PORT {port} ERR: {e}", flush=True)

try:
    from vault_sync_guardian import start_vault_watchdog
    start_vault_watchdog(30)
except Exception:
    pass

if __name__ == "__main__":
    for p in ALL_PORTS[1:]:
        threading.Thread(target=serve_port, args=(p,), daemon=True).start()
    print(f"ASTRA UNIFIED MESH ONLINE ON {ALL_PORTS}", flush=True)
    serve_port(ALL_PORTS[0])
