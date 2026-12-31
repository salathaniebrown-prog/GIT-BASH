import os, time, socket, subprocess

LOG_DIR = os.path.join(os.getenv("PREFIX", "/data/data/com.termux/files/usr"), "tmp")
BASE = os.path.expanduser("~/projects/GIT-BASH")

def is_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0

def ensure_services():
    if not is_open(8321):
        subprocess.Popen(
            ["python3", os.path.join(BASE, "mcp-servers", "mesh_3d.py")],
            env={**os.environ, "PYTHONPATH": BASE},
            stdout=open(os.path.join(LOG_DIR, "mesh_3d_8321.log"), "a"),
            stderr=subprocess.STDOUT
        )
    model = os.path.expanduser("~/models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf")
    llama = os.path.expanduser("~/llama.cpp/build/bin/llama-server")
    if not is_open(8085) and os.path.exists(llama) and os.path.exists(model):
        subprocess.Popen(
            [llama, "-m", model, "--host", "127.0.0.1", "--port", "8085", "-c", "2048", "--no-mmap"],
            stdout=open(os.path.join(LOG_DIR, "llama_8085.log"), "a"),
            stderr=subprocess.STDOUT
        )

if __name__ == "__main__":
    while True:
        ensure_services()
        time.sleep(15)
