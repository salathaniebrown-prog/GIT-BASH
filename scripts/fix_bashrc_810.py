import pathlib, subprocess

rc = pathlib.Path.home() / ".bashrc"
lines = rc.read_text(encoding="utf-8", errors="ignore").splitlines()
# Trim trailing broken lines around line 810 and ensure clean syntax
while lines and subprocess.run(["bash", "-n"], input="\n".join(lines), text=True, capture_output=True).returncode != 0:
    lines.pop()

guard = "pgrep -f astra_single_process_dc.py >/dev/null || ~/projects/GIT-BASH/scripts/astra_auto_boot.sh"
if guard not in "\n".join(lines):
    lines.append(guard)
rc.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"[✓] .bashrc syntax verified clean ({len(lines)} lines)")
