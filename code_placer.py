import pathlib, py_compile, re, shutil, subprocess, sys

BASE = pathlib.Path.home() / "projects/GIT-BASH"
SRV = BASE / "mcp-servers/guard_hud_api.py"

def heal_guard_hud():
    if not SRV.exists():
        return
    txt = SRV.read_text()
    txt = re.sub(r'(\s+)try:\n\1(self\.wfile\.write\(out\))', r'\1try:\n\1    \2', txt)
    SRV.write_text(txt)
    py_compile.compile(str(SRV), doraise=True)
    print("[OK] Healed & compiled:", SRV.name)

def place_code(target_rel, content, mode="write", vault_tag=None):
    target = (BASE / target_rel).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        shutil.copy2(target, target.with_suffix(target.suffix + ".bak"))
    if mode == "append" and target.exists():
        target.write_text(target.read_text(errors="ignore") + "\n" + content)
    else:
        target.write_text(content)
    if target.suffix == ".py":
        py_compile.compile(str(target), doraise=True)
    print(f"[PLACED] {target} ({mode})")
    if vault_tag:
        fv = next((BASE.rglob("Forever_vault.py")), None)
        if fv:
            subprocess.run([sys.executable, str(fv), "save", vault_tag, f"Placed {target_rel}"], check=False)


def list_placed():
    import datetime, json
    print("=== BACKED-UP MODULES (.bak) ===")
    baks = sorted(BASE.rglob("*.bak"))
    if not baks:
        print("  (none)")
    for b in baks:
        ts = datetime.datetime.fromtimestamp(b.stat().st_mtime).strftime("%Y-%m-%d %H:%M")
        print(f"  {b.relative_to(BASE)}  [{b.stat().st_size}B | {ts}]")
    print("=== RECENT FOREVER VAULT TAGS ===")
    for jf in sorted(BASE.rglob("*vault*.json")):
        try:
            data = json.loads(jf.read_text(errors="ignore"))
            items = list(data.items())[-8:] if isinstance(data, dict) else (data[-8:] if isinstance(data, list) else [])
            for entry in items:
                print(" ", str(entry)[:110])
        except Exception:
            pass

if __name__ == "__main__" and "--heal" in sys.argv:
    heal_guard_hud()

if __name__ == "__main__" and len(sys.argv) >= 2:
    if sys.argv[1] == "--list":
        list_placed()
        sys.exit(0)
    rel = sys.argv[1]
    tag = sys.argv[2] if len(sys.argv) >= 3 else None
    mode = "append" if "--append" in sys.argv else "write"
    src_file = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--file=")), None)
    code = pathlib.Path(src_file).read_text(errors="ignore") if src_file else sys.stdin.read()
    place_code(rel, code, mode=mode, vault_tag=tag)
