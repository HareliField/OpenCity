#!/bin/bash
set -eu
base="$(cd "$(dirname "$0")" && pwd)"
blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
scene="${1:-$base/Garment.blend}"
if [[ ! -f "$scene" ]]; then
    printf 'Save your fitted scene as Garment.blend beside this launcher, or pass its path. See Lab/README.md.\n'
    exit 1
fi
if [[ $# -gt 0 ]]; then shift; fi
exec "$blender" -b "$scene" --python-exit-code 1 -P "$base/Lab/build.py" -- "$@"
