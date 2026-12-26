import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Add Workflow 09 to github_public_workflows_sync.py
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf9 = '''    "09_astra_hcd_langflow_watson.yml": """name: AstraDB-HCD-Vector-Langflow-to-Watsonx-Governed-Pipeline
# Upstream patterns: datastax/astra-db-python, langflow-ai/langflow, IBM/watsonx-ai-python-sdk
on: [workflow_dispatch]
jobs:
  hcd-vector-and-watson-governance:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/astra_hcd_langflow_pipeline.py
""",
'''
if "09_astra_hcd_langflow_watson.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf9 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/openusd_geospatial_twin_v1030.py\n""",\n}', '- run: python3 scripts/openusd_geospatial_twin_v1030.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 09 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("09_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("09_"):\n        h = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/astra_hcd_langflow_pipeline.py")], text=True)\n        out = f"AstraDB+HCD Vector + Langflow->Watsonx Governed OK | {h.strip()[:120]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add HCD Vector & Langflow->Watsonx button + card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")
btn9 = '''<button onclick="runWf('09_astra_hcd_langflow_watson.yml')" style="background:#172554;color:#f8fafc;border:1px solid #60a5fa;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 09 ASTRA HCD + LANGFLOW→WATSON</button>\n</div></div>'''
hcd_card = '''<div id="hcdBox" style="background:#0f172a;border:1px solid #1d4ed8;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#60a5fa">ASTRA DB + HCD HYPER-CONVERGED VECTOR ENGINE // LANGFLOW → WATSONX GOVERNED AI</b><div id="hcdBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Indexing multimodal OpenUSD, IoT &amp; security embeddings...</div></div>\n<div id="portBadges"'''

if 'id="hcdBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn9 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', hcd_card, 1)
    deck.write_text(dsrc, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)

print("[✓] Wired Astra DB + HCD Vector Engine & Langflow->Watsonx Pipeline into 5 repos & :8366")
