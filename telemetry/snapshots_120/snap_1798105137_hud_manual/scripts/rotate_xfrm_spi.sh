#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
OUT="$HOME/projects/GIT-BASH/telemetry/edge_ipsec_bundle"
mkdir -p "$OUT"
NEW_SPI_IN="0x$(openssl rand -hex 4)"
NEW_SPI_OUT="0x$(openssl rand -hex 4)"
NEW_KEY_IN="0x$(openssl rand -hex 36)"
NEW_KEY_OUT="0x$(openssl rand -hex 36)"
EPOCH="$(date +%s)"
TS="$(date -u -d "@$EPOCH" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u +%Y-%m-%dT%H:%M:%SZ)"
DC_BETA_WEBHOOK="${DC_BETA_WEBHOOK:-http://localhost:8336/api/dc_beta/spi_ingest}"
OUTBOX="$OUT/dc_beta_outbox.jsonl"

cat << EOF > "$OUT/rollover_ip_xfrm.sh"
#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi $NEW_SPI_OUT reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' $NEW_KEY_OUT 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi $NEW_SPI_IN reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' $NEW_KEY_IN 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != $NEW_SPI_OUT 2>/dev/null || true
EOF
chmod +x "$OUT/rollover_ip_xfrm.sh"

# Flush queued outbox records first if DC-BETA is reachable
if [ -s "$OUTBOX" ] && curl -sf --max-time 2 http://localhost:8336/ >/dev/null 2>&1; then
  REMAINING="$OUT/dc_beta_outbox.tmp"
  : > "$REMAINING"
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    if ! curl -sf --max-time 2 -X POST -H "Content-Type: application/json" -d "$line" "$DC_BETA_WEBHOOK" >/dev/null 2>&1; then
      printf '%s\n' "$line" >> "$REMAINING"
    fi
  done < "$OUTBOX"
  mv "$REMAINING" "$OUTBOX"
fi

BUNDLE_SHA="$(sha256sum "$OUT/rollover_ip_xfrm.sh" | awk '{print $1}')"
PAYLOAD=$(printf '{"ts":"%s","epoch":%s,"spi_in":"%s","spi_out":"%s","bundle_sha256":"%s"}' "$TS" "$EPOCH" "$NEW_SPI_IN" "$NEW_SPI_OUT" "$BUNDLE_SHA")

if curl -sf --max-time 2 -X POST -H "Content-Type: application/json" -d "$PAYLOAD" "$DC_BETA_WEBHOOK" >/dev/null 2>&1; then
  PEER_STATUS="SYNCED_DC_BETA"
else
  printf '%s\n' "$PAYLOAD" >> "$OUTBOX"
  PEER_STATUS="QUEUED_DC_BETA"
fi

printf '{"ts":"%s","epoch":%s,"spi_in":"%s","spi_out":"%s","bundle_sha256":"%s","peer_sync":"%s"}\n' "$TS" "$EPOCH" "$NEW_SPI_IN" "$NEW_SPI_OUT" "$BUNDLE_SHA" "$PEER_STATUS" > "$OUT/active_spi.json"
echo "[✓] SPI Rotated ($TS): SPI_OUT=$NEW_SPI_OUT | PEER=$PEER_STATUS"
