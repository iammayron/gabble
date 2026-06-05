#!/bin/bash
#
# Build the native notification helper for macOS.
# Outputs: gchat-notify binary in the same directory.
#
# Usage: ./build.sh
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTPUT="$SCRIPT_DIR/gchat-notify"

echo "Building gchat-notify..."
swiftc \
  -o "$OUTPUT" \
  "$SCRIPT_DIR/gchat-notify.swift" \
  -framework UserNotifications \
  -framework Foundation \
  -O

chmod +x "$OUTPUT"
echo "Built: $OUTPUT"
