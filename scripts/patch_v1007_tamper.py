import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

fn = '''
def _get_tamper_guard():
    try:
        import importlib.util, pathlib
        spec = importlib.util.spec_from_file_location("tg_mod", str(pathlib.Path.home() / "projects/shell-catcher/scripts/tamper_guard.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.check_tamper()
    except Exception as e:
        return {"crontab": "ERR", "error": str(e)}
'''

if "_get_tamper_guard" not in src:
    src = src.replace("def _get_port_sentinel():", fn + "\ndef _get_port_sentinel():", 1)
    src = src.replace('"port_sentinel": _get_port_sentinel(),', '"port_sentinel": _get_port_sentinel(),\n            "tamper_guard": _get_tamper_guard(),', 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired Wake-Lock & Crontab Tamper Guard into :8435")
