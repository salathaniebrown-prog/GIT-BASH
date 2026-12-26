#!/data/data/com.termux/files/usr/bin/bash
set -e
source "$HOME/.astra_sentinel.env"
IN_FILE="$1"
OUT_FILE="$2"
if [ -z "$IN_FILE" ] || [ -z "$OUT_FILE" ]; then
  echo "Usage: bash v1141_vault_decrypt.sh <file.enc> <output_file>"
  exit 1
fi
VAULT_PASS="$ASTRA_VAULT_KEY" openssl enc -d -aes-256-cbc -pbkdf2 -pass env:VAULT_PASS -in "$IN_FILE" -out "$OUT_FILE"
echo "DECRYPTED -> $OUT_FILE"
