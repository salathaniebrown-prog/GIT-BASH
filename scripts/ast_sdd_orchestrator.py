import ast, json, os, time

ROOT = os.path.expanduser("~/projects/GIT-BASH")
OUT = os.path.join(ROOT, "reports", "ast_sdd_index.json")

def build_index():
    symbols, files = [], 0
    for base, _, fnames in os.walk(ROOT):
        if ".git" in base or "enterprise_modules" in base: continue
        for fn in fnames:
            if fn.endswith(".py"):
                files += 1
                p = os.path.join(base, fn)
                try:
                    tree = ast.parse(open(p, errors="ignore").read())
                    for node in ast.walk(tree):
                        if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
                            symbols.append({"file": fn, "type": type(node).__name__, "name": node.name, "line": node.lineno})
                except Exception:
                    pass
    data = {"ts": int(time.time()), "py_files": files, "ast_symbols": len(symbols), "sample": symbols[:40]}
    open(OUT, "w").write(json.dumps(data, indent=2))
    print(f"AST-SDD Indexed: {files} files, {len(symbols)} AST symbols -> {OUT}")

if __name__ == "__main__":
    build_index()
