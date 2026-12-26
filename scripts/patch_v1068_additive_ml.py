import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Append Workflow 14 to github_public_workflows_sync.py
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf14 = '''    "14_pyod_adtk_autoencoder_kafka_egads.yml": """name: PyOD-ADTK-IForest-LOF-DBSCAN-TF-Autoencoder-Anomalib-Kafka-Flink-EGADS
# Upstream patterns: yzhao062/pyod, arundo/adtk, scikit-learn, openvinotoolkit/anomalib, yahoo/egads, apache/flink
on: [workflow_dispatch]
jobs:
  run-ml-anomaly-ensemble:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/ml_anomaly_ensemble_v1068.py
""",
'''
if "14_pyod_adtk_autoencoder_kafka_egads.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf14 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/sat_ground_station_sdr_v1067.py\n""",\n}', '- run: python3 scripts/sat_ground_station_sdr_v1067.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Append Workflow 14 to workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("14_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("14_"):\n        ml = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/ml_anomaly_ensemble_v1068.py")], text=True)\n        out = f"PyOD+ADTK+TF-Autoencoder+Anomalib+Kafka/Flink+EGADS OK | {ml.strip()[:100]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Append /ml-anomaly endpoint, Workflow 14 button & card to :8366 (zero overwrites)
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

ml_route = '''        if self.path.startswith("/ml-anomaly"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("ml_ens", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/ml_anomaly_ensemble_v1068.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.run_ml_anomaly_ensemble()).encode(), "application/json")
            return
        if self.path.startswith("/satcom"):'''

if 'startswith("/ml-anomaly")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/satcom"):', ml_route, 1)

btn14 = '''<button onclick="runWf('14_pyod_adtk_autoencoder_kafka_egads.yml');loadMlAnomaly();" style="background:#31102f;color:#f8fafc;border:1px solid #e879f9;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 14 PYOD+ADTK+AUTOENCODER+KAFKA</button>\n</div></div>'''
ml_box = '''<div id="mlAnomBox" style="background:#0f172a;border:1px solid #a21caf;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#e879f9">ML/DL OUTLIER &amp; STREAMING ANOMALY SUITE // PYOD + ADTK + IFOREST/LOF/DBSCAN + TF-AUTOENCODER + ANOMALIB + KAFKA/FLINK + EGADS</b><div id="mlAnomBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Running Isolation Forest, LOF, DBSCAN, Autoencoder MSE &amp; EGADS residual filter...</div></div>\n<div id="portBadges"'''
ml_js = '''async function loadMlAnomaly(){{const r=await fetch('/ml-anomaly');const d=await r.json();const s=d.scores||{{}};const b=document.getElementById('mlAnomBody');if(b)b.innerHTML=`<b>Verdict:</b> <b style="color:#4ade80">${{d.verdict}}</b> (${{d.latency_ms}} ms) | <b>IForest:</b> ${{s.iforest}} | <b>LOF:</b> ${{s.lof}} | <b>Cluster:</b> <code>${{s.dbscan}}</code><br><b>TF-Autoencoder MSE:</b> <code>${{s.tf_autoencoder_mse}}</code> | <b>Yahoo EGADS Residual:</b> <code>${{s.egads_residual}}</code> | <b>Stream:</b> ${{d.streaming}}`;}}loadMlAnomaly();\nasync function loadSatCom()'''

if 'id="mlAnomBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn14 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', ml_box, 1)
    dsrc = dsrc.replace("async function loadSatCom()", ml_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Appended PyOD + ADTK + TF-Autoencoder + Anomalib + Kafka/Flink + EGADS into :8366 (zero overwrites)")
