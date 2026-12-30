#!/usr/bin/env bash
set -euo pipefail

BASE="$HOME/projects/GIT-BASH"
REPOS=(
  "$HOME/projects/GIT-BASH"
  "$HOME/astra-enterprise-core"
  "$HOME/live-command-center"
  "$HOME/alstra-workspace-live-command-center"
  "$HOME/eagle-eyes"
)

echo "=== 1. REFRESHING 12/12 CRYPTOGRAPHIC SEAL & PLATFORM MANIFEST ==="
curl -sf "http://localhost:8355/api/virtualization/single-gpu-seal" >/dev/null || true
SEAL_JSON=$(curl -sf "http://localhost:8355/api/virtualization/verify-seal" || echo '{"verified":false}')
echo "$SEAL_JSON"

cat << MANIFEST > "$BASE/powerhouse_platform_manifest.json"
{
  "platform": "ASTRA-POWERHOUSE-DC-CRYPTO-V1",
  "node": "GREENSBORO-MASTER-CONTROL-01",
  "sealed_timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "subsystems": [
    "merkle_hmac_vault_watchdog_30s",
    "coinbase_advanced_vm_bot_guard",
    "proxmox_ve_epyc_512gb_zfs_oracle_autoupgrade",
    "mdt_grpc_protobuf_prometheus_metrics",
    "bgp_evpn_vxlan_napalm_ansible_clos",
    "rtx5090_vfio_hyperv_gpup_esxi_vws_error43_glsl"
  ],
  "seal_verification": $SEAL_JSON
}
MANIFEST

echo "=== 2. SYMLINKING & COMMITTING ACROSS ALL 5 REPOSITORIES ==="
for r in "${REPOS[@]}"; do
  if [ -d "$r/.git" ]; then
    if [ "$r" != "$BASE" ]; then
      mkdir -p "$r/scripts"
      ln -sf "$BASE/scripts/deploy_powerhouse_platform.sh" "$r/scripts/deploy_powerhouse_platform.sh"
      ln -sf "$BASE/powerhouse_platform_manifest.json" "$r/powerhouse_platform_manifest.json"
    fi
    git -C "$r" add -A
    git -C "$r" commit -m "release(powerhouse-platform): seal unified DC, VFIO/vWS, EVPN & Coinbase VM stack" 2>/dev/null || true
  fi
done

echo "=== 3. PUSHING ALL 5 REPOSITORIES TO ORIGIN ==="
for r in "${REPOS[@]}"; do
  if [ -d "$r/.git" ]; then
    br=$(git -C "$r" rev-parse --abbrev-ref HEAD)
    echo "--- Pushing $(basename "$r") ($br) ---"
    git -C "$r" push origin "$br" || echo "[!] Check remote/auth for $(basename "$r")"
  fi
done
