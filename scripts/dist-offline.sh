#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"

echo "=== Building TypeScript app ==="
( cd "$DIR" && npm run build )

rm -rf site
mkdir site
cp -r "$DIR/dist/." site

echo "=== Done: site/ (entry: site/circuitjs.html) ==="
