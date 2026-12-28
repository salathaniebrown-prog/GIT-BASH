#!/usr/bin/env bash
set -euo pipefail

EXPECTED_SHA="2881d78cf2e27e22d931aca22051d33e123fabd7fe148ad531347deedc709df8"
PKG="${1:-$HOME/downloads/eagle-eyes-server-setup-1.1.0.zip}"
STAGE_DIR="$HOME/projects/eagle-eyes/stage_1_1_0"

if [ ! -f "$PKG" ]; then
  echo "[STANDBY] Kit not found at $PKG (Expected SHA256: $EXPECTED_SHA)"
  exit 0
fi

ACTUAL_SHA=$(sha256sum "$PKG" | awk '{print $1}')
if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "[ABORT] SHA256 MISMATCH! Expected $EXPECTED_SHA, got $ACTUAL_SHA"
  exit 1
fi

mkdir -p "$STAGE_DIR"
unzip -q -o "$PKG" -d "$STAGE_DIR"
echo "[VERIFIED_STAGED] Eagle Eyes 1.1.0 staged at $STAGE_DIR (SHA256=$ACTUAL_SHA)"
