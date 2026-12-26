import pathlib

HOME = pathlib.Path.home()
for rc_name in (".bashrc", ".zshrc"):
    rc = HOME / rc_name
    if not rc.exists():
        continue
    lines = rc.read_text(encoding="utf-8").splitlines()
    cleaned = [ln for ln in lines if "log_exit_event.py" not in ln and "_sc_log_last_exit" not in ln]
    rc.write_text("\n".join(cleaned) + "\n", encoding="utf-8")
print("[✓] Removed per-command python3 fork hook from .bashrc/.zshrc")
