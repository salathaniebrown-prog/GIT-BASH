import os, json, socket, shutil, subprocess

PORTS = (8085, 8090, 8125, 8310, 8321, 8329, 8355, 8395)
REPOS = ("~/projects/GIT-BASH", "~/astra-enterprise-core", "~/live-command-center")

def check_ports():
    res = {}
    for p in PORTS:
        with socket.socket() as s:
            s.settimeout(0.2)
            res[str(p)] = "OPEN" if s.connect_ex(("127.0.0.1", p)) == 0 else "CLOSED"
    return res

def check_repos():
    out = {}
    for r in REPOS:
        path = os.path.expanduser(r)
        if os.path.isdir(os.path.join(path, ".git")):
            br = subprocess.check_output(["git", "-C", path, "branch", "--show-current"], text=True).strip()
            cm = subprocess.check_output(["git", "-C", path, "log", "-1", "--oneline"], text=True).strip()
            out[os.path.basename(path)] = {"branch": br, "head": cm}
    return out

du = shutil.disk_usage(os.getenv("PREFIX", "/data/data/com.termux/files/usr"))
print(json.dumps({
    "disk_free_gb": round(du.free / (1024 ** 3), 2),
    "ports": check_ports(),
    "repos": check_repos()
}, indent=2))
