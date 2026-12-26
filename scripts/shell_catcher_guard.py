#!/usr/bin/env python3
import ast, hashlib, json, os, pathlib, sqlite3, time

HOME = pathlib.Path.home()
REPOS = [
    HOME / "projects/GIT-BASH",
    HOME / "astra-enterprise-core",
    HOME / "alstra-workspace/live-command-center",
    HOME / "eagle-eyes",
    HOME / "projects/shell-catcher",
]
DANGEROUS_CALLS = {"eval", "exec", "compile", "__import__"}

def get_ast_diff_summary(limit=6):
    db = HOME / "projects/GIT-BASH/astra_datalab.db"
    if not db.exists():
        return []
    try:
        con = sqlite3.connect(str(db), timeout=10.0)
        rows = con.execute("SELECT ts, repo, rel_path, added_calls FROM sc_ast_diff_alerts ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        con.close()
        return [{"ts": r[0], "repo": r[1], "file": r[2], "added": r[3]} for r in rows]
    except Exception:
        return []

def get_recent_exit_traps(limit=8):
    db = HOME / "projects/GIT-BASH/astra_datalab.db"
    if not db.exists():
        return []
    try:
        con = sqlite3.connect(str(db), timeout=10.0)
        rows = con.execute("SELECT ts, session_id, exit_code, cwd, cmd FROM shell_catcher_events ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        con.close()
        return [{"ts": r[0], "session": r[1], "exit_code": r[2], "cwd": r[3].replace(str(HOME), "~"), "cmd": r[4]} for r in rows]
    except Exception:
        return []

def scan_5_repos():
    findings, file_count = [], 0
    h = hashlib.sha256()
    for repo in REPOS:
        if not repo.exists():
            continue
        for py_file in sorted(repo.rglob("*.py")):
            if ".git" in py_file.parts:
                continue
            file_count += 1
            try:
                raw = py_file.read_bytes()
                h.update(raw)
                tree = ast.parse(raw.decode("utf-8", errors="ignore"), filename=str(py_file))
                for node in ast.walk(tree):
                    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in DANGEROUS_CALLS:
                        findings.append({"repo": repo.name, "file": py_file.name, "line": getattr(node, "lineno", 0), "rule": f"AST_CALL:{node.func.id}"})
            except Exception:
                findings.append({"repo": repo.name, "file": py_file.name, "rule": "PARSE_ERR"})
    return {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "repos_monitored": sum(1 for r in REPOS if r.exists()),
        "py_files_audited": file_count,
        "merkle_sha256": h.hexdigest()[:24],
        "alerts": findings[:15],
        "ast_diffs": get_ast_diff_summary(6),
        "exit_traps": get_recent_exit_traps(8),
        "status": "CLEAN" if not findings else f"{len(findings)}_WARNINGS",
    }

if __name__ == "__main__":
    print(json.dumps(scan_5_repos(), indent=2))
