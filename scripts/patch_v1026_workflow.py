import pathlib, py_compile

HOME = pathlib.Path.home()
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")

if "comfy_pc_datacenter_pack.py" not in wsrc:
    wsrc = wsrc.replace(
        '    elif wf_name.startswith("06_"):\n        out = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py")], text=True)[:210].strip()',
        '    elif wf_name.startswith("06_"):\n        r1 = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_pc_datacenter_pack.py")], text=True)\n        r2 = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py")], text=True)\n        out = f"PC-Packs+Crystools+Resolver OK | {r1.strip()[:90]} | {r2.strip()[:90]}"',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# Update workflow 06 YAML across all 5 repos to include Crystools, Impact-Pack, GGUF, Manager & ControlNet Aux
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
gsrc = gsrc.replace(
    "# Upstream patterns: comfyanonymous/ComfyUI, ltdrdata/ComfyUI-Manager, huggingface/huggingface_hub",
    "# Upstream patterns: ComfyUI, ComfyUI-Manager, ComfyUI-Crystools, ComfyUI-Impact-Pack, ComfyUI-GGUF, comfyui_controlnet_aux",
)
gsrc = gsrc.replace(
    "- run: python3 scripts/comfy_247_resolver.py",
    "- run: python3 scripts/comfy_pc_datacenter_pack.py && python3 scripts/comfy_247_resolver.py",
)
gh_sync.write_text(gsrc, encoding="utf-8")
py_compile.compile(str(gh_sync), doraise=True)
print("[✓] Wired Crystools + Impact-Pack + GGUF + Manager + ControlNet Aux into Workflow 06")
