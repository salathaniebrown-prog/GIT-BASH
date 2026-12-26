#!/usr/bin/env python3
import ast, datetime, hashlib, json, pathlib, sqlite3, sys

HOME = pathlib.Path.home()
DB_PATH = HOME / "projects/GIT-BASH/astra_datalab.db"
REPOS = [
    HOME / "projects/GIT-BASH",
    HOME / "astra-enterprise-core",
    HOME / "alstra-workspace/live-command-center",
    HOME / "eagle-eyes",
    HOME / "projects/shell-catcher",
]
SENSITIVE_PREFIXES = ("subprocess.", "socket.", "os.system", "os.popen", "urllib.", "http.client")
SENSITIVE_NAMES = {"eval", "exec", "compile", "__import__", "Popen"}

def _full_name(node):
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        base = _full_name(node.value)
        return f"{base}.{node.attr}" if base else node.attr
    return ""

def extract_sensitive_calls(py_file):
    raw = py_file.read_bytes()
    sig_hash = hashlib.sha256(raw).hexdigest()[:24]
    tree = ast.parse(raw.decode("utf-8", errors="ignore"), filename=str(py_file))
    found = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            fn = _full_name(node.func)
            if fn in SENSITIVE_NAMES or any(fn.startswith(p) for p in SENSITIVE_PREFIXES):
                found.add(f"{fn}@L{getattr(node, 'lineno', 0)}")
    return sig_hash, sorted(found)

def run_ast_diff(commit_baseline=True):
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB_PATH, timeout=15.0, timeout=15.0), timeout=30.0)
    con.execute('PRAGMA busy_timeout=30000;')
    con.execute('PRAGMA journal_mode=WAL;')
    con.execute("PRAGMA journal_mode=WAL;")
    new_alerts = []

    for repo in REPOS:
        if not repo.exists():
            continue
        rname = repo.name
        for py_file in sorted(repo.rglob("*.py")):
            if ".git" in py_file.parts:
                continue
            rel = str(py_file.relative_to(repo))
            try:
                sig_hash, calls = extract_sensitive_calls(py_file)
            except Exception:
                continue

            row = con.execute(
                "SELECT sig_hash, calls_json FROM sc_ast_baseline WHERE repo=? AND rel_path=?",
                (rname, rel),
            ).fetchone()

            if row is not None:
                old_hash, old_json = row
                if old_hash != sig_hash:
                    old_set = set(json.loads(old_json))
                    added = sorted(set(calls) - old_set)
                    if added:
                        added_str = ", ".join(added[:8])
                        new_alerts.append({"ts": ts, "repo": rname, "file": rel, "added": added_str})
                        con.execute(
                            "INSERT INTO sc_ast_diff_alerts (ts, repo, rel_path, added_calls) VALUES (?, ?, ?, ?)",
                            (ts, rname, rel, added_str),
                        )

            if commit_baseline:
                con.execute(
                    "INSERT OR REPLACE INTO sc_ast_baseline (repo, rel_path, sig_hash, calls_json, updated_at) VALUES (?, ?, ?, ?, ?)",
                    (rname, rel, sig_hash, json.dumps(calls), ts),
                )

    con.execute("DELETE FROM sc_ast_diff_alerts WHERE id NOT IN (SELECT id FROM sc_ast_diff_alerts ORDER BY id DESC LIMIT 100);")
    con.commit()
    recent = con.execute(
        "SELECT ts, repo, rel_path, added_calls FROM sc_ast_diff_alerts ORDER BY id DESC LIMIT 6"
    ).fetchall()
    con.close()
    return {
        "new_drift_count": len(new_alerts),
        "recent_diffs": [{"ts": r[0], "repo": r[1], "file": r[2], "added": r[3]} for r in recent],
    }

if __name__ == "__main__":
    print(json.dumps(run_ast_diff(commit_baseline="--check-only" not in sys.argv), indent=2))
