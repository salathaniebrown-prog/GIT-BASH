#!/usr/bin/env python3
import http.server, json, pathlib, socket, socketserver, sys, threading, time

sys.path.insert(0, str(pathlib.Path.home() / "projects/shell-catcher"))
import shell_catcher_dc_v536 as dc
import verify_merkle_spine as auditor
import htop_model_recorder_v539 as htop_rec
import sovereign_5region_dc_v541 as reg5
import hw_fleet_v543 as hwf
import homelab_index_sync_v547 as hlab
import pc_graphics_intel_v548 as pcgfx
import crypto_card_delivery_v550 as ccard
import memory_space_guard_v551 as memguard
import ibmz_dat_vmm_v552 as zdat
import mmu_tlb_2d_walker_v554 as mmu
import numa_moesi_iommu_v555 as numa
import cxl_100layer_numa_v556 as vdc
import multi_port_gateway_v557 as mpgw

HTML_PATH = pathlib.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html"
HOMELAB_PATH = pathlib.Path.home() / "projects/shell-catcher/ui/homelab_gui.html"
LATEST_HTOP = {}

def _syslog_udp_listener():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(("127.0.0.1", 5514))
    while True:
        data, (src, _) = sock.recvfrom(2048)
        msg = data.decode("utf-8", "ignore").strip()
        if msg:
            dc.seal_event(f"SYSLOG[{src}]: {msg[:180]}", "POSIX-LEGACY-BRIDGE")

def _htop_continuous_loop():
    global LATEST_HTOP
    htop_rec.acquire_wakelock()
    while True:
        try:
            LATEST_HTOP = htop_rec.record_sample("HARD-THINKING-PILOTS-100")
            if LATEST_HTOP.get("recorded_rows", 0) % 25 == 0:
                memguard.enforce_space_budget()
        except Exception:
            pass
        time.sleep(5)

class _ReusableTCP(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, ct, b):
        self.send_response(200)
        self.send_header("Content-Type", ct)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/api/health":
            return self._send("application/json", b'{"ok":true,"port":8329}')
        if p == "/homelab":
            return self._send("text/html; charset=utf-8", HOMELAB_PATH.read_bytes())
        if p == "/api/shell_catcher_dc":
            return self._send("application/json", json.dumps(dc.get_dashboard_state()).encode())
        if p == "/api/verify_spine":
            return self._send("application/json", json.dumps(auditor.audit_chain()).encode())
        if p == "/api/htop_stream":
            return self._send("application/json", json.dumps(LATEST_HTOP or htop_rec.record_sample("HARD-THINKING-PILOTS-100")).encode())
        if p == "/api/regions_5dc":
            return self._send("application/json", json.dumps(reg5.get_mesh_quorum()).encode())
        if p == "/api/hw_fleet":
            return self._send("application/json", json.dumps(hwf.sync_fleet()).encode())
        if p == "/api/homelab_sync":
            return self._send("application/json", json.dumps(hlab.sync_index()).encode())
        if p == "/api/pc_gfx_intel":
            return self._send("application/json", json.dumps(pcgfx.get_state()).encode())
        if p == "/api/crypto_card":
            return self._send("application/json", json.dumps(ccard.get_ledger()).encode())
        if p == "/api/memory_space":
            return self._send("application/json", json.dumps(memguard.enforce_space_budget()).encode())
        if p == "/api/ibmz_dat":
            return self._send("application/json", json.dumps(zdat.translate_64bit_dat()).encode())
        if p == "/api/mmu_walk":
            return self._send("application/json", json.dumps(mmu.simulate_mmu_walk()).encode())
        if p == "/api/numa_iommu":
            return self._send("application/json", json.dumps(numa.get_coherency_topology()).encode())
        if p == "/api/vdc_cxl":
            return self._send("application/json", json.dumps(vdc.get_vdc_cxl_state()).encode())
        return self._send("text/html; charset=utf-8", HTML_PATH.read_bytes())

    def do_POST(self):
        p = self.path.split("?")[0]
        ln = int(self.headers.get("Content-Length", 0))
        raw = json.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
        if p == "/api/homelab_sync":
            return self._send("application/json", json.dumps(hlab.sync_index(raw.get("yaml"))).encode())
        if p == "/api/pc_gfx_intel":
            return self._send("application/json", json.dumps(pcgfx.get_state(raw.get("profile"))).encode())
        if p == "/api/crypto_card":
            out = ccard.record_purchase(raw.get("card_tier", "VIRTUAL-CARD"), raw.get("asset", "USDC"), float(raw.get("amount_usd", 0)), raw.get("item", "BUILD_ORDER"), raw.get("stage", "AUTHORIZED"))
            return self._send("application/json", json.dumps(out).encode())
        if p == "/api/ibmz_dat":
            return self._send("application/json", json.dumps(zdat.translate_64bit_dat(raw.get("vaddr", "0x00000180A4002000"), raw.get("page_mode", "1MB_EDAT1"))).encode())
        if p == "/api/mmu_walk":
            out = mmu.simulate_mmu_walk(raw.get("arch", "ARM64_TTBR0"), raw.get("vaddr", "0x00007F8A4C201040"), bool(raw.get("nested_2d", True)), bool(raw.get("write_op", False)), bool(raw.get("ro_page", False)))
            return self._send("application/json", json.dumps(out).encode())
        return self._send("application/json", json.dumps(dc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode())

if __name__ == "__main__":
    mpgw.start_all_ports()
    threading.Thread(target=_syslog_udp_listener, daemon=True).start()
    threading.Thread(target=_htop_continuous_loop, daemon=True).start()
    _ReusableTCP(("0.0.0.0", 8329), H).serve_forever()
