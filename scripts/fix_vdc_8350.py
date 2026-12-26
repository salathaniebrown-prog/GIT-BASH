import pathlib, py_compile

vdc = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"
lines = vdc.read_text(encoding="utf-8").splitlines()
out = []
for ln in lines:
    if ln.lstrip().startswith("html = f'<!doctype html>"):
        idx = ln.find("html = f'") + len("html = f'")
        end = ln.rfind("'.encode()")
        body = ln[idx:end].replace("\\'", "'").replace("'", "\\'")
        ln = ln[:idx] + body + ln[end:]
    out.append(ln)
vdc.write_text("\n".join(out) + "\n", encoding="utf-8")
py_compile.compile(str(vdc), doraise=True)
print("[✓] Fixed :8350 vdc_chrome_portal.py syntax cleanly!")
