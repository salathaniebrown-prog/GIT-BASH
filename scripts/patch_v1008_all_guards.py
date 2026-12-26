import pathlib, py_compile, re

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

m = re.search(r'^([ \t]*)def\s+_get_v1004_telemetry\s*\(', src, re.M)
ind = m.group(1) if m else ""

fn = f"""
{ind}def _get_security_suite():
{ind}    import importlib.util, pathlib, sqlite3
{ind}    base = pathlib.Path.home() / "projects/shell-catcher/scripts"
{ind}    res = {{"port_sentinel": {{}}, "tamper_guard": {{}}, "honeypot_8499": {{"hits": 0, "status": "ARMED"}}}}
{ind}    for key, fname, attr in [("port_sentinel", "port_sentinel.py", "audit_sockets"), ("tamper_guard", "tamper_guard.py", "check_tamper")]:
{ind}        try:
{ind}            spec = importlib.util.spec_from_file_location(key, str(base / fname))
{ind}            mod = importlib.util.module_from_spec(spec)
{ind}            spec.loader.exec_module(mod)
{ind}            res[key] = getattr(mod, attr)()
{ind}        except Exception as e:
{ind}            res[key] = {{"status": "ERR", "error": str(e)}}
{ind}    try:
{ind}        db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"
{ind}        con = sqlite3.connect(str(db), timeout=10.0)
{ind}        row = con.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='honeypot_hits'").fetchone()
{ind}        if row and row[0]:
{ind}            res["honeypot_8499"]["hits"] = con.execute("SELECT COUNT(*) FROM honeypot_hits").fetchone()[0]
{ind}        con.close()
{ind}    except Exception:
{ind}        pass
{ind}    return res
"""

if "_get_security_suite" not in src:
    src = src.replace(f"{ind}def _get_v1004_telemetry", fn + f"{ind}def _get_v1004_telemetry", 1)
    src = src.replace(
        '"watchdog_health": _get_v1004_telemetry()[2],',
        '"watchdog_health": _get_v1004_telemetry()[2],\n            "security_suite": _get_security_suite(),',
        1,
    )

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired Port Sentinel + Tamper Guard + Honeypot :8499 into :8435")
