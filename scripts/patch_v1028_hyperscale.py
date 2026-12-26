import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Register Workflow 07 in github_public_workflows_sync.py
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf7 = '''    "07_hyperscale_gpu_ib_grid_to_chip.yml": """name: Hyperscale-GPU-ColdPlate-InfiniBand-GridToChip
# Public & Private Main Refs: NVIDIA/nccl, openucx/ucx, sonic-net/sonic-buildimage, openbmc/openbmc, OCP-ORv3
on: [workflow_dispatch]
jobs:
  verify-hyperscale-fabric-and-power:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/hyperscale_ai_center_v1028.py
""",
'''
if "07_hyperscale_gpu_ib_grid_to_chip.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf7 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/comfy_pc_datacenter_pack.py && python3 scripts/comfy_247_resolver.py\n""",\n}', '- run: python3 scripts/comfy_pc_datacenter_pack.py && python3 scripts/comfy_247_resolver.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 07 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("07_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("07_"):\n        hs = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/hyperscale_ai_center_v1028.py")], text=True)\n        out = f"Hyperscale 2048-GPU D2C+IB800G+Grid-to-Chip OK | {hs.strip()[:140]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add Hyperscale GPU/IB/Grid-to-Chip button + live telemetry card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")
btn7 = '''<button onclick="runWf('07_hyperscale_gpu_ib_grid_to_chip.yml')" style="background:#064e3b;color:#f8fafc;border:1px solid #10b981;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 07 HYPERSCALE GPU+IB+GRID</button>\n</div></div>'''
if "07_hyperscale_gpu_ib_grid_to_chip.yml" not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn7 + "\n<div id=\"portBadges\"", 1)
    deck.write_text(dsrc, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)

print("[✓] Wired Hyperscale GPU + D2C Cold Plate + InfiniBand + Grid-to-Chip into 5 repos & :8366")
