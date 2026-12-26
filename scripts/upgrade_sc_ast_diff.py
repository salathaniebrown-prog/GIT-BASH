import os, pathlib, sqlite3

HOME = pathlib.Path.home()
DB_PATH = HOME / "projects/GIT-BASH/astra_datalab.db"

# 1. Add SQLite WAL tables for AST baseline signatures and diff alerts
con = sqlite3.connect(str(DB_PATH))
con.execute("PRAGMA journal_mode=WAL;")
con.execute("""
CREATE TABLE IF NOT EXISTS sc_ast_baseline (
    repo TEXT NOT NULL,
    rel_path TEXT NOT NULL,
    sig_hash TEXT NOT NULL,
    calls_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (repo, rel_path)
);
""")
con.execute("""
CREATE TABLE IF NOT EXISTS sc_ast_diff_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts TEXT NOT NULL,
    repo TEXT NOT NULL,
    rel_path TEXT NOT NULL,
    added_calls TEXT NOT NULL
);
""")
con.commit()
con.close()

# 2. Write AST Diff & Baseline Scanner (ast_diff_alert.py)
diff_script = HOME / "projects/shell-catcher/scripts/ast_diff_alert.py"
diff_code = '''#!/usr/bin/env python3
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
    con = sqlite3.connect(str(DB_PATH), timeout=2.0)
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
'''
diff_script.write_text(diff_code, encoding="utf-8")
os.chmod(diff_script, 0o755)

# 3. Integrate AST diff alerts into shell_catcher_guard.py
guard_path = HOME / "projects/shell-catcher/scripts/shell_catcher_guard.py"
g_src = guard_path.read_text(encoding="utf-8")

diff_reader = '''
def get_ast_diff_summary(limit=6):
    db = HOME / "projects/GIT-BASH/astra_datalab.db"
    if not db.exists():
        return []
    try:
        import sqlite3
        con = sqlite3.connect(str(db), timeout=10.0)
        rows = con.execute(
            "SELECT ts, repo, rel_path, added_calls FROM sc_ast_diff_alerts ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        con.close()
        return [{"ts": r[0], "repo": r[1], "file": r[2], "added": r[3]} for r in rows]
    except Exception:
        return []
'''

if "def get_ast_diff_summary" not in g_src:
    g_src = g_src.replace("def get_recent_exit_traps", diff_reader + "\ndef get_recent_exit_traps", 1)
    g_src = g_src.replace(
        '"exit_traps": get_recent_exit_traps(8),',
        '"exit_traps": get_recent_exit_traps(8),\n        "ast_diffs": get_ast_diff_summary(6),',
        1,
    )
    guard_path.write_text(g_src, encoding="utf-8")

# 4. Add AST Diff Drift section to :8435 HTML UI
mesh_path = HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
m_src = mesh_path.read_text(encoding="utf-8")

diff_html = '''<div id="scDiffBox" style="font-size:11px;margin-top:6px;color:#fbbf24">AST Diff Drift: scanning...</div>'''
diff_js = '''
const scDiffEl = document.getElementById('scDiffBox');
if (scDiffEl && Array.isArray(sc.ast_diffs)) {
  scDiffEl.innerHTML = sc.ast_diffs.length
    ? '<b>AST CALL DRIFT:</b> ' + sc.ast_diffs.map(x => `<code>[${x.repo}/${x.file}: +${x.added}]</code>`).join(' ')
    : '<span style="color:#4ade80">AST Diff Drift: 0 unreviewed subprocess/socket additions</span>';
}
'''

if 'id="scDiffBox"' not in m_src:
    m_src = m_src.replace('<div id="scStatus"', diff_html + '\n<div id="scStatus"', 1)
    m_src = m_src.replace("const scTbl = document.getElementById('scTrapTbl');", diff_js + "\nconst scTbl = document.getElementById('scTrapTbl');", 1)
    mesh_path.write_text(m_src, encoding="utf-8")

print("[✓] Added AST diff baseline & drift alerting across 5 repos")
