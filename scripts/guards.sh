#!/usr/bin/env bash
# Cheap static guards that catch the shortcuts that broke v1. Part of `npm run verify`.
set -u
fail=0
check() {
  local pattern="$1" why="$2"
  local hits
  hits=$(grep -rnE "$pattern" src tests e2e 2>/dev/null || true)
  if [ -n "$hits" ]; then
    echo "GUARD FAILED: $why"
    echo "$hits" | head -10
    fail=1
  fi
}
check 'as unknown as' 'double casts hide real type errors (v1 crashed this way)'
check '@ts-(ignore|expect-error|nocheck)' 'type checks must not be silenced'
check '\b(it|test|describe)\.(skip|only|todo)\(' 'tests must not be skipped or focused'
# WebGPU is only allowed inside src/render/backend/ (with WebGL2 fallback for Playwright headless)
webgpu_hits=$(grep -rnE 'three/webgpu' src tests e2e 2>/dev/null | grep -v '^src/render/backend/' || true)
if [ -n "$webgpu_hits" ]; then
  echo "GUARD FAILED: three/webgpu must stay isolated behind src/render/backend/"
  echo "$webgpu_hits" | head -10
  fail=1
fi
lines=$(find src -name '*.ts' -exec wc -l {} + 2>/dev/null | awk '$2 != "total" && $1 > 400 {print $2" ("$1" lines)"}')
if [ -n "$lines" ]; then
  echo "GUARD FAILED: files over 400 lines, split them into modules:"
  echo "$lines"
  fail=1
fi
exit $fail
