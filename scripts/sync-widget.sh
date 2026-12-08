#!/usr/bin/env bash
# Copy and bundle packages/widget from the platform monorepo into this plugin.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MONOREPO="${1:-}"

if [[ -z "$MONOREPO" || ! -d "$MONOREPO/packages/widget/src" ]]; then
  echo "Usage: $0 /path/to/betterthread-monorepo" >&2
  exit 1
fi

SRC="$MONOREPO/packages/widget/src"
DEST="$ROOT/assets/widget"
WIDGET_JS="$DEST/betterthread-widget.js"

mkdir -p "$DEST/src"
rm -f "$DEST/src"/*
cp "$SRC"/*.ts "$SRC"/*.css "$DEST/src/"
rm -f "$DEST/src"/*.test.ts
cp "$SRC/widget.css" "$DEST/betterthread-widget.css"
cp "$MONOREPO/packages/widget/LICENSE" "$DEST/LICENSE"

(
  cd "$MONOREPO"
  pnpm dlx esbuild packages/widget/src/index.ts \
    --bundle \
    --format=iife \
    --global-name=BetterThreadWidget \
    --outfile="$WIDGET_JS" \
    --platform=browser \
    --target=es2020
)

{
  printf '%s\n' '// Built from assets/widget/src by scripts/sync-widget.sh.'
  cat "$WIDGET_JS"
} > "$WIDGET_JS.tmp"
mv "$WIDGET_JS.tmp" "$WIDGET_JS"

echo "Synced widget into $DEST"
