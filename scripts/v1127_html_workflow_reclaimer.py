import os
import json
import socket
import urllib.request

WORKFLOW_TARGETS = [
    {"port": 8321, "name": "3D Spatial Cockpit & NASA/HPE Mesh", "url": "http://localhost:8321/"},
    {"port": 8325, "name": "HyperMesh 30-Node Matrix", "url": "http://localhost:8325/"},
    {"port": 8095, "name": "ASTRA Jet HUD & Command Deck", "url": "http://localhost:8095/"},
    {"port": 8090, "name": "Forensic & Core System Workflows", "url": "http://localhost:8090/"},
    {"port": 8088, "name": "RTSA Ingress & Sovereign Gateway", "url": "http://localhost:8088/"},
]

def probe_port_build_status():
    results = []
    for item in WORKFLOW_TARGETS:
        p = item["port"]
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.25)
        is_open = (s.connect_ex(("localhost", p)) == 0)
        s.close()

        mode = "OFFLINE"
        if is_open:
            try:
                req = urllib.request.Request(item["url"], headers={"Accept": "text/html"})
                with urllib.request.urlopen(req, timeout=0.6) as resp:
                    ct = resp.headers.get("Content-Type", "").lower()
                    head = resp.read(256).decode("utf-8", errors="ignore").lstrip()
                    if "text/html" in ct or head.startswith(chr(60)):
                        mode = "FULL_HTML_BUILD"
                    else:
                        mode = "RAW_JSON_ONLY"
            except Exception:
                mode = "PORT_LOCKED"

        results.append({
            "port": p,
            "name": item["name"],
            "url": item["url"],
            "open": is_open,
            "mode": mode
        })
    return results

if __name__ == "__main__":
    print(json.dumps(probe_port_build_status(), indent=2))
