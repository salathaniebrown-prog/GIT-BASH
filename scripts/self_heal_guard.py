#!/usr/bin/env python3
import pathlib, py_compile, subprocess

REPO = pathlib.Path.home() / "projects/GIT-BASH"

def verify_or_rollback(rel_path):
    full = REPO / rel_path
    try:
        py_compile.compile(str(full), doraise=True)
        return "PASS"
    except Exception:
        commits = subprocess.check_output(["git", "-C", str(REPO), "log", "-n", "10", "--format=%H", "--", rel_path], text=True).splitlines()
        for sha in commits:
            blob = subprocess.check_output(["git", "-C", str(REPO), "show", f"{sha}:{rel_path}"])
            tmp = full.with_suffix(".tmp.py")
            tmp.write_bytes(blob)
            try:
                py_compile.compile(str(tmp), doraise=True)
                tmp.replace(full)
                return f"HEALED_FROM_{sha[:7]}"
            except Exception:
                tmp.unlink(missing_ok=True)
        return "NO_CLEAN_COMMIT"

if __name__ == "__main__":
    print("[✓] Self-Heal Check:", verify_or_rollback("mcp-servers/hypervisor_artifact_mesh_8435.py"))
