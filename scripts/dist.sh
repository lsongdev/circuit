#!/usr/bin/env bash
set -euo pipefail

num=${1:?Usage: scripts/dist.sh VERSION}
DIR="$(cd "$(dirname "$0")/.." && pwd)"

# The normal build already emits flat, hashed assets and their service worker.
# Keep the historically versioned HTML filename without rewriting bundled URLs.
bash "$DIR/scripts/dist-offline.sh"
cp "$DIR/site/index.html" "$DIR/site/circuitjs$num.html"

echo "=== Versioned entry: site/circuitjs$num.html ==="
