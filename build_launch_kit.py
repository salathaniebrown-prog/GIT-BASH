import json
from pathlib import Path

OUT = Path("/data/data/com.termux/files/home/projects/GIT-BASH/exports/platform_launch_kit.json")
EVM = "0x38435Eb469549166185b266c25c0391C650f0006"
SOL = "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf"

kit = {
    "provider": "ASTRA Sovereign Compute & AI Lab",
    "payout_destinations": {
        "coinbase_base_usdc": EVM,
        "ethereum_mainnet": EVM,
        "solana_mainnet": SOL
    },
    "platforms": {
        "1_coinbase_cdp_x402": {
            "protocol": "x402 HTTP 402 Payment Required",
            "local_port": 8420,
            "endpoints": ["/v1/models", "/v1/chat/completions"],
            "manifest_url": "http://localhost:8418/.well-known/x402.json",
            "rate": "0.05 USDC per inference call (Base Chain ID 8453)"
        },
        "2_akash_decentralized_gpu": {
            "hardware_profile": "HP Z8 Dual-Xeon + 10x NVIDIA RTX 5060 Ti (160GB GDDR7 VRAM)",
            "pricing_tier": "$2.40/hr ($0.24/GPU-hr)",
            "payout_rail": "AKT / USDC -> Coinbase"
        },
        "3_antseed_and_modal_workflows": {
            "api_standard": "OpenAI-Compatible REST (/v1/chat/completions)",
            "local_port": 8420,
            "monetization": "Per-token / per-workflow USDC settlement"
        },
        "4_hugging_face_and_kaggle": {
            "artifacts": "Fine-tuned LoRA adapters & quant weights from :8404 / :8408",
            "monetization": "Bounties, enterprise inference endpoints & dataset licensing"
        }
    }
}

OUT.write_text(json.dumps(kit, indent=2))
print(f"LAUNCH KIT GENERATED -> {OUT}")
