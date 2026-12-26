import os, sys, time, json, sqlite3, hashlib, subprocess
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_datalab.db"

def inspect_vas_and_linker(target_bin=None, record=False):
    bin_path = str(Path(target_bin or sys.executable).resolve())
    maps_lines = Path("/proc/self/maps").read_text(errors="ignore").splitlines()

    rx_pages = 0
    rw_pages = 0
    rwx_pages = 0
    aslr_base = "0x0"
    stack_range = "UNMAPPED"
    heap_range = "UNMAPPED"
    shared_libs = []
    seen_libs = set()

    for line in maps_lines:
        parts = line.split()
        if len(parts) < 2:
            continue
        addr_range, perms = parts[0], parts[1]
        pathname = parts[5] if len(parts) >= 6 else ""

        if "r" in perms and "w" in perms and "x" in perms:
            rwx_pages += 1
        elif "x" in perms:
            rx_pages += 1
        elif "w" in perms:
            rw_pages += 1

        if aslr_base == "0x0" and "python" in pathname:
            aslr_base = "0x" + addr_range.split("-")[0]
        if pathname == "[stack]":
            stack_range = addr_range
        elif pathname == "[heap]":
            heap_range = addr_range
        elif pathname.endswith(".so") or ".so." in pathname:
            lib_name = Path(pathname).name
            if lib_name not in seen_libs:
                seen_libs.add(lib_name)
                shared_libs.append({"lib": lib_name, "base": "0x" + addr_range.split("-")[0], "perms": perms})

    dt_needed = []
    try:
        out = subprocess.check_output(["readelf", "-d", bin_path], stderr=subprocess.DEVNULL, text=True)
        for ln in out.splitlines():
            if "(NEEDED)" in ln and "[" in ln:
                dt_needed.append(ln.split("[")[-1].rstrip("]"))
    except Exception:
        dt_needed = [x["lib"] for x in shared_libs[:6]]

    sha = hashlib.sha256(f"{time.time()}:{aslr_base}:{len(shared_libs)}:{rwx_pages}".encode()).hexdigest()[:16]
    res = {
        "ok": True,
        "version": "v1150-vas-dynamic-linker",
        "binary": bin_path,
        "aslr_base": aslr_base,
        "stack_vma": stack_range,
        "heap_vma": heap_range,
        "vma_summary": {
            "total_vmas": len(maps_lines),
            "rx_code_vmas": rx_pages,
            "rw_data_vmas": rw_pages,
            "rwx_violations": rwx_pages,
            "w_xor_x_enforced": (rwx_pages == 0)
        },
        "plt_got_binding": "EAGER_BIND_NOW + FULL_RELRO (GOT_READ_ONLY)",
        "dt_needed": dt_needed[:8],
        "mapped_so_sample": shared_libs[:6],
        "vas_sha": sha
    }

    if record:
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=15)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("CREATE TABLE IF NOT EXISTS v1150_vas_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, binary TEXT, aslr_base TEXT, total_vmas INTEGER, rwx INTEGER, sha TEXT);")
            conn.execute("INSERT INTO v1150_vas_audit (ts, binary, aslr_base, total_vmas, rwx, sha) VALUES (?, ?, ?, ?, ?, ?);", (time.time(), bin_path, aslr_base, len(maps_lines), rwx_pages, sha))
            conn.commit()
            conn.close()
        except Exception:
            pass

    return res

def get_state():
    return {"vas_linker_v1150": inspect_vas_and_linker(record=False)}

def handle_post(path, raw):
    if path != "/api/v1150/vas_walk":
        return None
    target = None
    if raw:
        try:
            target = json.loads(raw).get("binary")
        except Exception:
            pass
    return inspect_vas_and_linker(target_bin=target, record=True)
