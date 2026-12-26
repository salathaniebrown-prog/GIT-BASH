---
library_name: transformers
tags:
  - quantitative-finance
  - x402-payments
  - base-mainnet
  - blackwell-10x-rtx5060ti
license: apache-2.0
---

# ASTRA Sovereign Quant & Workflow Models (`astra-z8-blackwell-quant`)

Hosted on **HP Z8 Dual-Socket Xeon + 10x NVIDIA RTX 5060 Ti (160 GB GDDR7 VRAM)** in Greensboro, NC.

## Live Paid API Endpoints (`x402` Base Mainnet USDC)
- **OpenAI-Compatible Chat Completions**: `POST /v1/chat/completions` (Port `8420`)
- **Models Catalog**: `GET /v1/models` (Port `8420`)
- **x402 Discovery Manifest**: `GET /.well-known/x402.json` (Port `8418`)
- **Settlement Rail**: `0.05 USDC` per inference call on **Base Mainnet (Chain ID 8453)** -> `0x38435Eb469549166185b266c25c0391C650f0006`
