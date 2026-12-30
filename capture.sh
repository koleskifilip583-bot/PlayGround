#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

run_timed() {
  printf '+ '
  printf '%q ' "$@"
  printf '\n'
  /usr/bin/time -p "$@"
}

if [[ -z "${CAPTURE_URL:-}" || -z "${CAPTURE_DIR:-}" ]]; then
  echo 'Set CAPTURE_URL and CAPTURE_DIR.' >&2
  exit 1
fi
run_timed mkdir -p "$CAPTURE_DIR"
run_timed test -f "$PROJECT_DIR/public/index.html"
CAPTURE_STRICT=1 run_timed node "${RUNTIME_DIR:?}/scripts/default-capture.mjs"
