import json, os, re, time
from http.server import BaseHTTPRequestHandler, HTTPServer

LOG_PATH = os.environ.get("UE5_LOG_PATH", os.path.expanduser("~/projects/GIT-BASH/ue5_hooks/ue5_rhi.log"))
HOST, PORT = "127.0.0.1", 8396

SCOPES = [
    "Datacenter.CameraIngestAndPersonIntel",
    "Camera.GMSL_Coax_ZeroCopyIngest",
    "Camera.RealSense_DepthRGB_Align",
    "Camera.Local_RTSP_NDI_Decode",
    "PersonIntel.AsyncCompute_Inference",
]

def collect_local_state():
    queues, breadcrumbs = {}, []
    if os.path.exists(LOG_PATH):
        with open(LOG_PATH, "r", encoding="utf-8", errors="ignore") as f:
            lines = f.readlines()[-400:]
        q_re = re.compile(r"GPU(\d+)\s+(Graphics|Compute|Copy).*?Busy:\s*([\d.]+)ms.*?Wait:\s*([\d.]+)ms.*?Idle:\s*([\d.]+)ms")
        b_re = re.compile(r"\[Breadcrumb\]\s+([\w./-]+)\s+\|\s+Inc:\s*([\d.]+)ms\s+\|\s+Exc:\s*([\d.]+)ms")
        for line in lines:
            if (qm := q_re.search(line)):
                queues[f"GPU{qm.group(1)}_{qm.group(2)}"] = {
                    "busy_ms": float(qm.group(3)),
                    "wait_ms": float(qm.group(4)),
                    "idle_ms": float(qm.group(5)),
                }
            if (bm := b_re.search(line)):
                breadcrumbs.append({
                    "scope": bm.group(1),
                    "inc_ms": float(bm.group(2)),
                    "exc_ms": float(bm.group(3)),
                })
    return {
        "timestamp": time.time(),
        "airgapped_local": True,
        "mesh3d_port": 8321,
        "bridge_port": PORT,
        "camera_feeds": ["GMSL_Coax", "RealSense_DepthRGB", "Local_RTSP_NDI"],
        "rhi_targets": ["Vulkan", "DX12"],
        "registered_breadcrumbs": SCOPES,
        "queues": queues,
        "live_breadcrumbs": breadcrumbs[-25:],
    }

class Handler(BaseHTTPRequestHandler):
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

        if self.path in ("/api/rhi_camera", "/health"):
            body = json.dumps(collect_local_state()).encode("utf-8")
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
    HTTPServer((HOST, PORT), Handler).serve_forever()
