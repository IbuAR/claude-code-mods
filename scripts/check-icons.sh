#!/usr/bin/env bash
# Every mod's icon must be a byte-identical copy of assets/icon.png.
set -euo pipefail
status=0
for d in mods/*/; do
  if ! cmp -s assets/icon.png "${d}.claude-plugin/icon.png"; then
    echo "icon differs from assets/icon.png: ${d}.claude-plugin/icon.png" >&2
    status=1
  fi
done
exit $status
