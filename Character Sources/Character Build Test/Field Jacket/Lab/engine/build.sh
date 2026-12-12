#!/bin/sh
set -eu
cd "$(dirname "$0")"
scratch="$(mktemp -d "${TMPDIR:-/tmp}/jacket-wasm.XXXXXXXX")"
trap 'rm -rf -- "$scratch"' EXIT
export ZIG_GLOBAL_CACHE_DIR="$scratch/global" ZIG_LOCAL_CACHE_DIR="$scratch/local"
python3 -m ziglang c++ -target wasm32-freestanding -std=c++20 -O3 -ffast-math \
  -nostdlib -fno-exceptions -fno-rtti -fno-builtin -Wl,--no-entry \
  -Wl,--export=buffer -Wl,--export=init -Wl,--export=reset -Wl,--export=step -Wl,--export=pinch \
  -Wl,--export=checkpoint -Wl,--export=accept -Wl,--export-memory \
  -Wl,-z,stack-size=1048576 kernel.cpp -o ../web/kernel.wasm
