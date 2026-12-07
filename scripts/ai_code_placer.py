#!/data/data/com.termux/files/usr/bin/python3
import ast, os, sys, time, shutil, py_compile, subprocess, urllib.request

REPO = os.path.expanduser("~/projects/GIT-BASH")
SRV_PY = os.path.join(REPO, "mcp-servers/mesh_3d.py")
HUD_HTML = os.path.join(REPO, "mcp-servers/hud_3d.html")

def backup(path):
    bak = f"{path}.bak"
    shutil.copy2(path, bak)
    return bak

def restore(path, bak):
    if os.path.exists(bak):
        shutil.copy2(bak, path)

def inject_get_route(route_path, body_lines):
    bak = backup(SRV_PY)
    try:
        src = open(SRV_PY).read()
        if f'"{route_path}"' in src:
            print(f"[SKIP] Route {route_path} already exists")
            return True
        tree = ast.parse(src)
        target_line = None
        indent = "        "
        for node in ast.walk(tree):
            if isinstance(node, ast.FunctionDef) and node.name == "do_GET":
                first_stmt = node.body[0]
                target_line = first_stmt.lineno - 1
                indent = " " * first_stmt.col_offset
                break
        if target_line is None:
            raise RuntimeError("do_GET not found in AST")

        b2 = indent + "    "
        block = [f'{indent}if self.path.split("?")[0] == "{route_path}":\n']
        for bl in body_lines:
            block.append(f"{b2}{bl}\n")

        lines = src.splitlines(True)
        lines[target_line:target_line] = block
        new_src = "".join(lines)
        ast.parse(new_src)
        open(SRV_PY, "w").write(new_src)
        py_compile.compile(SRV_PY, doraise=True)
        print(f"[OK] AST-verified route {route_path} placed in {SRV_PY}")
        return True
    except Exception as e:
        restore(SRV_PY, bak)
        print(f"[ROLLBACK] {route_path} failed: {e}")
        return False

def inject_hud_script(marker_id, js_code):
    bak = backup(HUD_HTML)
    try:
        html = open(HUD_HTML).read()
        if marker_id in html:
            print(f"[SKIP] HUD module {marker_id} already exists")
            return True
        if js_code.count("{") != js_code.count("}"):
            raise ValueError("Unbalanced curly braces in JS payload")
        if js_code.count("(") != js_code.count(")"):
            raise ValueError("Unbalanced parentheses in JS payload")

        tag = f"\n<!-- {marker_id} -->\n<script>\n{js_code.strip()}\n</script>\n"
        if "</html>" in html:
            idx = html.rfind("</html>")
            html = html[:idx] + tag + html[idx:]
        else:
            html += tag

        open(HUD_HTML, "w").write(html)
        print(f"[OK] Placed HUD module {marker_id} in {HUD_HTML}")
        return True
    except Exception as e:
        restore(HUD_HTML, bak)
        print(f"[ROLLBACK] {marker_id} failed: {e}")
        return False

def safe_restart_8321():
    for p in os.listdir("/proc"):
        if p.isdigit() and int(p) != os.getpid():
            try:
                comm = open(f"/proc/{p}/comm").read().strip()
                cmd = open(f"/proc/{p}/cmdline").read()
                if comm.startswith("python") and "mesh_3d.py" in cmd:
                    os.kill(int(p), 9)
            except Exception:
                pass
    time.sleep(0.8)
    logf = open(os.path.join(REPO, "logs/mesh_3d.log"), "a")
    subprocess.Popen(
        ["python", "-u", SRV_PY],
        cwd=REPO, stdout=logf, stderr=logf, start_new_session=True
    )
    time.sleep(1.0)
    code = urllib.request.urlopen("http://127.0.0", timeout=2.0).getcode()
    print(f"[HEALTH] 127.0.0.1:8321 HTTP {code}")

if __name__ == "__main__":
    safe_restart_8321()
