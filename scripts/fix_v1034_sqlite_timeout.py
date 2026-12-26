import pathlib, py_compile

HOME = pathlib.Path.home()
for folder in (HOME / "projects/GIT-BASH/scripts", HOME / "projects/shell-catcher/scripts"):
    for p in folder.glob("*.py"):
        src = p.read_text(encoding="utf-8")
        if "timeout=10.0" in src or "timeout=10.0" in src:
            src = src.replace("timeout=10.0", "timeout=10.0").replace("timeout=10.0", "timeout=10.0")
            p.write_text(src, encoding="utf-8")
            py_compile.compile(str(p), doraise=True)
print("[✓] Upgraded SQLite busy_timeout=10.0s across all scripts")
