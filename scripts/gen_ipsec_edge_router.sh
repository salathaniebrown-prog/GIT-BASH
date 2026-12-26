#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
OUT="$HOME/projects/GIT-BASH/telemetry/edge_ipsec_bundle"
mkdir -p "$OUT"
SPI_IN="0x$(openssl rand -hex 4)"
SPI_OUT="0x$(openssl rand -hex 4)"
KEY_IN="0x$(openssl rand -hex 36)"
KEY_OUT="0x$(openssl rand -hex 36)"

cat << EOF > "$OUT/swanctl_dc_bridge.conf"
connections {
  dc-alpha-to-beta {
    version = 2
    local_addrs = 10.88.1.1
    remote_addrs = 10.88.2.1
    proposals = aes256gcm16-prfsha384-ecp384
    rekey_time = 3600s
    local { auth = pubkey; id = dc-alpha.astra.local }
    remote { auth = pubkey; id = dc-beta.astra.local }
    children {
      crypto-enclave-dwdm {
        local_ts = 10.88.10.0/24
        remote_ts = 10.88.20.0/24
        esp_proposals = aes256gcm16-ecp384
        rekey_time = 1800s
        start_action = trap
      }
    }
  }
}
EOF

cat << EOF > "$OUT/apply_ip_xfrm.sh"
#!/usr/bin/env bash
ip xfrm state flush && ip xfrm policy flush
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi $SPI_OUT reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' $KEY_OUT 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi $SPI_IN reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' $KEY_IN 128
ip xfrm policy add src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy add src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
EOF
chmod +x "$OUT/apply_ip_xfrm.sh"
echo "[✓] Generated strongSwan + ip xfrm configs in $OUT (SPI_OUT=$SPI_OUT)"
