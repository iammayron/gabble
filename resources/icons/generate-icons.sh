#!/bin/bash
#
# Generate tray template icons for macOS.
# Requires: ImageMagick (brew install imagemagick)
#
# macOS tray icons should be "template images":
# - Named with "Template" suffix (Electron handles this)
# - Black pixels with alpha channel
# - 16x16 @1x, 32x32 @2x
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Normal tray icon — simple chat bubble
# Using a basic SVG → PNG conversion
cat > /tmp/tray-normal.svg << 'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <path d="M6 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-6l-5 4v-4H6a0 0 0 0 1 0 0V8z"
        fill="black" opacity="0.9"/>
</svg>
SVG

cat > /tmp/tray-unread.svg << 'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <path d="M6 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-6l-5 4v-4H6a0 0 0 0 1 0 0V8z"
        fill="black" opacity="0.9"/>
  <circle cx="24" cy="6" r="5" fill="black"/>
</svg>
SVG

cat > /tmp/tray-offline.svg << 'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <path d="M6 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-6l-5 4v-4H6a0 0 0 0 1 0 0V8z"
        fill="black" opacity="0.3"/>
</svg>
SVG

# Convert SVG to PNG using sips or ImageMagick
if command -v magick &> /dev/null; then
  magick /tmp/tray-normal.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate.png"
  magick /tmp/tray-normal.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate@2x.png"
  magick /tmp/tray-unread.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate-unread.png"
  magick /tmp/tray-unread.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate-unread@2x.png"
  magick /tmp/tray-offline.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate-offline.png"
  magick /tmp/tray-offline.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate-offline@2x.png"
  echo "Icons generated."
elif command -v convert &> /dev/null; then
  convert /tmp/tray-normal.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate.png"
  convert /tmp/tray-normal.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate@2x.png"
  convert /tmp/tray-unread.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate-unread.png"
  convert /tmp/tray-unread.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate-unread@2x.png"
  convert /tmp/tray-offline.svg -resize 32x32 "$SCRIPT_DIR/trayTemplate-offline.png"
  convert /tmp/tray-offline.svg -resize 64x64 "$SCRIPT_DIR/trayTemplate-offline@2x.png"
  echo "Icons generated."
else
  echo "ImageMagick not found. Install with: brew install imagemagick"
  echo "SVGs saved to /tmp/ — convert manually."
  exit 1
fi

echo "Done. Icons in: $SCRIPT_DIR"
