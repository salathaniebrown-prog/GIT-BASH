import json, time
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST, PORT = "127.0.0.1", 8398

RIG_PROFILES = {
    "hasselblad_h6d_100c": {
        "sensor": "100MP_53.4x40mm_16bit",
        "shutter": "Leaf_1_2000s",
        "interface": "USB3_TypeC_5Gbps",
        "raw_file_mb": 212.0,
        "market_tier_usd": [9000, 27000]
    },
    "phase_one_xf_iq4_150mp": {
        "sensor": "151MP_BSI_16bit",
        "shutter": "Leaf_Electronic_ES",
        "interface": "Ethernet_1GbE_USB_C",
        "raw_file_mb": 310.0,
        "market_tier_usd": [20000, 58039]
    },
    "cinema_12g_sdi_rig": {
        "models": ["RED_V_Raptor_XL_8K", "ARRI_Alexa_35_Xtreme"],
        "interface": "Dual_12G_SDI_Genlock_LBUS",
        "stream_gbps": 24.0,
        "ue5_rhi_target": "127.0.0.1:8396"
    }
}

class CameraRigHandler(BaseHTTPRequestHandler):
    def do_GET(self):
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

        if self.path in ("/api/cinema_rigs", "/health"):
            payload = {
                "timestamp": time.time(),
                "local_only": True,
                "bridge_port": PORT,
                "linked_ports": {"mesh_3d": 8321, "rhi_camera": 8396, "studio_lighting": 8397},
                "rigs": RIG_PROFILES
            }
            body = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "http://127.0.0.1:8321")
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()
    def log_message(self, *args):
        return

if __name__ == "__main__":
    HTTPServer((HOST, PORT), CameraRigHandler).serve_forever()
