#!/bin/bash
set -eu
base="$(cd "$(dirname "$0")" && pwd)"
blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
scene="${1:-$base/Fabric Lab.html}"
target="${2:-$base/Measurements $(date +%Y%m%d-%H%M%S).json}"
"$blender" -b --factory-startup -t 2 --python-exit-code 1 -P "$base/Lab/archive.py" -- "$scene" --report "$target"
printf 'Saved %s\n' "$target"
