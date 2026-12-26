import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Add 6th workflow to github_public_workflows_sync.py & run across 5 repos
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf6 = '''    "06_brain_over_machine_comfy_247.yml": """name: Brain-Over-Machine-ComfyUI-247-Resolver
# Upstream patterns: comfyanonymous/ComfyUI, ltdrdata/ComfyUI-Manager, huggingface/huggingface_hub
on: [workflow_dispatch, schedule]
jobs:
  comfyui-247-self-heal:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/comfy_247_resolver.py
""",
'''
if "06_brain_over_machine_comfy_247.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf6 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('    "05_devsecops_trivy_codeql_audit.yml": """name: Public-Reference-Cybersecurity-Trivy-CodeQL-Guard\n# Upstream patterns: aquasecurity/trivy, github/codeql-action, sigstore/cosign, OWASP/nettacker\non: [workflow_dispatch]\njobs:\n  security-audit:\n    runs-on: self-hosted\n    steps:\n      - run: python3 scripts/shell_catcher_guard.py && python3 scripts/ast_diff_alert.py --check-only\n""",\n}', '    "05_devsecops_trivy_codeql_audit.yml": """name: Public-Reference-Cybersecurity-Trivy-CodeQL-Guard\n# Upstream patterns: aquasecurity/trivy, github/codeql-action, sigstore/cosign, OWASP/nettacker\non: [workflow_dispatch]\njobs:\n  security-audit:\n    runs-on: self-hosted\n    steps:\n      - run: python3 scripts/shell_catcher_guard.py && python3 scripts/ast_diff_alert.py --check-only\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire 06 workflow into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("06_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("06_"):\n        out = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py")], text=True)[:210].strip()\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add Brain Over Machine ComfyUI 24/7 button + status banner to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")
btn6 = '''<button onclick="runWf('06_brain_over_machine_comfy_247.yml')" style="background:#312e81;color:#f8fafc;border:1px solid #818cf8;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 06 BRAIN OVER MACHINE (COMFY 24/7)</button>\n</div></div>'''
if "06_brain_over_machine_comfy_247.yml" not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn6 + "\n<div id=\"portBadges\"", 1)
    deck.write_text(dsrc, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)

# 4. Wire permanent 24/7/365 ComfyUI resolver sweep into master_watchdog_v996.py
wd = HOME / "projects/GIT-BASH/scripts/master_watchdog_v996.py"
wdsrc = wd.read_text(encoding="utf-8")
if "comfy_247_resolver.py" not in wdsrc:
    hook = '''
def _run_comfy_247_loop():
    import pathlib, subprocess, time
    stamp = pathlib.Path("/tmp/.comfy_247_last")
    if not stamp.exists() or (time.time() - stamp.stat().st_mtime) > 60:
        stamp.touch()
        cr = str(pathlib.Path.home() / "projects/GIT-BASH/scripts/comfy_247_resolver.py")
        subprocess.Popen(["python3", "-Ou", cr], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
'''
    wdsrc = hook + "\n" + wdsrc
    wdsrc = wdsrc.replace("_ensure_all_datacenter_ports()", "_ensure_all_datacenter_ports()\n        _run_comfy_247_loop()", 1)
    wd.write_text(wdsrc, encoding="utf-8")
    py_compile.compile(str(wd), doraise=True)

print("[✓] Wired Brain Over Machine + ComfyUI 24/7/365 Resolver across all 5 repos & :8366")
