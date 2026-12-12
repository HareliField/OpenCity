#!/bin/bash
set -eu
cd "$(dirname "$0")"
blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
source_file="${1:-Motion.blend}"
if [[ ! -f "$source_file" ]]; then
    printf '%s\n' 'Save your edited rig here as Motion.blend, or pass the path to a copy of Field Jacket.blend.'
    exit 1
fi
target="Jacket $(date +%Y%m%d-%H%M%S)"
"$blender" -b "$source_file" --python-exit-code 1 -P solver/rebake.py -- "$target.blend"
printf 'Saved %s.blend and %s.html\n' "$target" "$target"
