#!/bin/sh
# Builds the Go renderer to bench/go/main.wasm and copies Go's wasm_exec.js glue beside it.
set -e
cd "$(dirname "$0")"
GOOS=js GOARCH=wasm go build -trimpath -ldflags='-s -w' -o main.wasm .
# The glue is Go's, not ours: the repo's type check skips it.
{ echo '// @ts-nocheck'; cat "$(go env GOROOT)/lib/wasm/wasm_exec.js"; } > wasm_exec.js
