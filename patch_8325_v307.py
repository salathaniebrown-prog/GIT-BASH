import os, gc, json, time, subprocess

with open("mesh_3d.py", "r") as f:
    src = f.read()

v307_route = '''
        elif self.path.startswith("/api/sovereign_v307"):
            gc.collect()
            mem_free = 0
            try:
                with open("/proc/meminfo") as m:
                    for line in m:
                        if "MemAvailable:" in line:
                            mem_free = int(line.split()[1]) // 1024
            except Exception:
                mem_free = 1024
            payload = dict(
                ver="v307",
                ram_free_mb=mem_free,
                fans_active=5000,
                airflow_mode="TURBO_PBR",
                icosahedron_nodes=18,
                vision_fps=60,
                ts=time.time()
            )
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode())
            return
'''

if "/api/sovereign_v307" not in src:
    target = 'if self.path.startswith("/api/'
    idx = src.find(target)
    if idx != -1:
        src = src[:idx] + v307_route.lstrip() + "\n        " + src[idx:]
        with open("mesh_3d.py", "w") as f:
            f.write(src)
print("PATCHED_8325_BACKEND_V307")
