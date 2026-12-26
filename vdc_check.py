#!/usr/bin/env python3
import json, urllib.request
H = ".".join(["127", "0", "0", "1"])
ps = [(8321,"3D-COCKPIT","/"),(8374,"VDC-POPC","/api/vdc/status"),(8376,"SPATIAL","/api/vdc/spatial-scene"),(8378,"SLA-99.8","/api/vdc/perf"),(8380,"REBALANCER","/api/vdc/rebalance"),(8382,"AMM-CRYPTO","/api/crypto/market"),(8384,"HARVESTER","/api/crypto/harvest"),(8386,"PORT-CTL","/api/ports/matrix"),(8388,"EAL6-VAULT","/api/vault/status"),(8390,"PQC-HSM","/api/hsm/blueprint"),(8392,"GPU-RAM","/api/vdc/resources"),(8394,"VDC-NANO","/"),(8396,"NANO-MASTER","/"),(8398,"DEV-BOUNTIES","/api/dev/stats"),(8400,"EVM-SANDBOX","/api/evm/state"),(8402,"ZK-SEQUENCER","/api/zk/status"),(8404,"AI-MODEL-STUDIO","/api/ai/status")]
for p, n, r in ps:
    try:
        urllib.request.urlopen(f"http://{H}:{p}{r}", timeout=1.0)
        print(f"  \033[1;32m● ONLINE\033[0m  :{p} [{n}]")
    except Exception:
        print(f"  \033[1;33m○ BOOTING\033[0m :{p} [{n}]")
try:
    w = json.loads(urllib.request.urlopen(f"http://{H}:8382/api/crypto/wallets", timeout=1.0).read().decode())
    print(f"OWNER: {w['owner_email']} | WALLETS: {w['count']} | BAL: {w['wallets'][0]['astra_bal']:,.2f} ASTRA")
except Exception:
    print("CORE SYNCING: Run 'bash ~/projects/GIT-BASH/vdc_supervisor.sh'")
