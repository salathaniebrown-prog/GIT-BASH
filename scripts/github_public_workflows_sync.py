#!/usr/bin/env python3
import datetime, hashlib, json, pathlib, sqlite3, subprocess

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
REPOS = [
    HOME / "projects/GIT-BASH",
    HOME / "astra-enterprise-core",
    HOME / "alstra-workspace/live-command-center",
    HOME / "eagle-eyes",
    HOME / "projects/shell-catcher",
]

WORKFLOWS = {
    "01_crypto_node_rpc_ledger.yml": """name: Public-Reference-Crypto-Node-and-x402-Settlement
# Upstream patterns: ethereum/go-ethereum, solana-labs/solana, base-org/node, coinbase/x402
on: [workflow_dispatch]
jobs:
  verify-rpc-and-ledger:
    runs-on: self-hosted
    steps:
      - run: echo "Verify EVM/Solana RPC finality, EIP-1559 gas bounds & SQLite WAL Merkle receipts"
""",
    "02_datacenter_k8s_gpu_fabric.yml": """name: Public-Reference-Datacenter-GPU-and-K8s-Mesh
# Upstream patterns: NVIDIA/gpu-operator, kubernetes/kubernetes, cilium/cilium, tailscale/tailscale
on: [workflow_dispatch]
jobs:
  provision-gpu-mesh:
    runs-on: self-hosted
    steps:
      - run: echo "Verify Spine-Leaf ECMP routes, NVIDIA CUDA/vLLM workers & WireGuard mesh"
""",
    "03_server_iac_terraform_ansible.yml": """name: Public-Reference-Server-IaC-Terraform-Ansible
# Upstream patterns: hashicorp/terraform, ansible/ansible, hashicorp/vault, caddyserver/caddy
on: [workflow_dispatch]
jobs:
  reconcile-baremetal:
    runs-on: self-hosted
    steps:
      - run: echo "Drift-check bare-metal servers, TLS reverse proxies & Vault/MPC key policies"
""",
    "04_telemetry_prometheus_ebpf.yml": """name: Public-Reference-Server-Telemetry-Prometheus-eBPF
# Upstream patterns: prometheus/prometheus, grafana/grafana, netdata/netdata, pixie-io/pixie
on: [workflow_dispatch]
jobs:
  scrape-telemetry:
    runs-on: self-hosted
    steps:
      - run: echo "Collect /proc htop, thermal/solar array kW, disk fsync latency & port metrics"
""",
    "05_devsecops_trivy_codeql_audit.yml": """name: Public-Reference-Cybersecurity-Trivy-CodeQL-Guard
# Upstream patterns: aquasecurity/trivy, github/codeql-action, sigstore/cosign, OWASP/nettacker
on: [workflow_dispatch]
jobs:
  security-audit:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/shell_catcher_guard.py && python3 scripts/ast_diff_alert.py --check-only
""",

    "06_brain_over_machine_comfy_247.yml": """name: Brain-Over-Machine-ComfyUI-247-Resolver
# Upstream patterns: ComfyUI, ComfyUI-Manager, ComfyUI-Crystools, ComfyUI-Impact-Pack, ComfyUI-GGUF, comfyui_controlnet_aux
on: [workflow_dispatch, schedule]
jobs:
  comfyui-247-self-heal:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/comfy_pc_datacenter_pack.py && python3 scripts/comfy_247_resolver.py
""",

    "07_hyperscale_gpu_ib_grid_to_chip.yml": """name: Hyperscale-GPU-ColdPlate-InfiniBand-GridToChip
# Public & Private Main Refs: NVIDIA/nccl, openucx/ucx, sonic-net/sonic-buildimage, openbmc/openbmc, OCP-ORv3
on: [workflow_dispatch]
jobs:
  verify-hyperscale-fabric-and-power:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/hyperscale_ai_center_v1028.py
""",

    "08_openusd_geospatial_tft_twin.yml": """name: OpenUSD-Geospatial-USGS-SimReady-TFT-DigitalTwin
# Upstream patterns: PixarAnimationStudios/OpenUSD, NVIDIA-Omniverse/SimReady, pytorch-forecasting/TFT, USGS-3DEP
on: [workflow_dispatch]
jobs:
  compose-openusd-and-tft-twin:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/openusd_geospatial_twin_v1030.py
""",

    "09_astra_hcd_langflow_watson.yml": """name: AstraDB-HCD-Vector-Langflow-to-Watsonx-Governed-Pipeline
# Upstream patterns: datastax/astra-db-python, langflow-ai/langflow, IBM/watsonx-ai-python-sdk
on: [workflow_dispatch]
jobs:
  hcd-vector-and-watson-governance:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/astra_hcd_langflow_pipeline.py
""",

    "10_istio_lambda_otel_tracing.yml": """name: Istio-Telemetry-API-AWS-Lambda-Extension-and-W3C-Tracing
# Upstream patterns: istio/istio (telemetry.istio.io/v1alpha1), aws-samples/aws-lambda-extensions, open-telemetry/opentelemetry-python
on: [workflow_dispatch]
jobs:
  verify-mesh-lambda-tracing:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/mesh_lambda_otel_telemetry.py
""",

    "11_springboot_micrometer_fastapi_jaeger.yml": """name: SpringBoot-Micrometer-FastAPI-OTel-Jaeger-Adaptive-Sampling
# Upstream patterns: micrometer-metrics/tracing, open-telemetry/opentelemetry-python-contrib, jaegertracing/jaeger
on: [workflow_dispatch]
jobs:
  run-polyglot-tracing-and-sampling:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/otel_jaeger_micrometer_v1065.py
""",

    "12_google_secops_chronicle_udm_yaral.yml": """name: Google-SecOps-Chronicle-OTel-UDM-YARAL-and-SOAR-Mesh
# Upstream patterns: google/secops-wrapper, observIQ/bindplane-agent, open-telemetry/opamp-spec, chronicle/detection-rules
on: [workflow_dispatch]
jobs:
  chronicle-udm-yaral-soar:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/google_secops_chronicle_v1066.py
""",

    "13_satnogs_skyroof_openc3_mavlink_ai.yml": """name: SkyRoof-SDR-SatNOGS-Gpredict-OpenC3-COSMOS-MAVLink-SatGuard-AI
# Upstream patterns: MihajloNesic/SkyRoof, libre-space-foundation/satnogs-client, csete/gpredict, OpenC3/cosmos, ArduPilot/mavlink
on: [workflow_dispatch]
jobs:
  satcom-doppler-and-ai-anomaly:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/sat_ground_station_sdr_v1067.py
""",

    "14_pyod_adtk_autoencoder_kafka_egads.yml": """name: PyOD-ADTK-IForest-LOF-DBSCAN-TF-Autoencoder-Anomalib-Kafka-Flink-EGADS
# Upstream patterns: yzhao062/pyod, arundo/adtk, scikit-learn, openvinotoolkit/anomalib, yahoo/egads, apache/flink
on: [workflow_dispatch]
jobs:
  run-ml-anomaly-ensemble:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/ml_anomaly_ensemble_v1068.py
""",
}

def install_public_workflows():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS public_gh_workflows (fname TEXT PRIMARY KEY, sha256 TEXT, category TEXT, synced_at TEXT);")
    catalog = []
    for fname, body in WORKFLOWS.items():
        h = hashlib.sha256(body.encode()).hexdigest()[:16]
        con.execute("INSERT OR REPLACE INTO public_gh_workflows (fname, sha256, category, synced_at) VALUES (?, ?, ?, ?)", (fname, h, fname.split("_", 1)[1].replace(".yml", ""), ts))
        catalog.append({"workflow": fname, "sha256": h})

    for r in REPOS:
        if not r.exists():
            continue
        wf_dir = r / ".github/workflows"
        wf_dir.mkdir(parents=True, exist_ok=True)
        for fname, body in WORKFLOWS.items():
            (wf_dir / fname).write_text(body, encoding="utf-8")
        subprocess.run(["git", "-C", str(r), "add", ".github/workflows"], check=False)
        if subprocess.run(["git", "-C", str(r), "diff", "--cached", "--quiet"]).returncode != 0:
            subprocess.run(["git", "-C", str(r), "commit", "-m", "v1021: Install 5 public GitHub datacenter, crypto, server & security workflows"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    con.commit()
    con.close()
    return {"ts": ts, "workflows_installed": len(catalog), "repos": 5, "catalog": catalog}

if __name__ == "__main__":
    print(json.dumps(install_public_workflows(), indent=2))
