#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
WEB_DIR="$PROJECT_DIR/public"
METADATA_DIR="${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-web"

run_timed() {
  printf '+ '
  printf '%q ' "$@"
  printf '\n'
  /usr/bin/time -p "$@"
}

run_timed npm install --no-audit --no-fund
if run_timed node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts.build ? 0 : 1)"; then
  run_timed npm run build
fi
run_timed test -f "$WEB_DIR/index.html"
run_timed mkdir -p "$METADATA_DIR"
run_timed node -e 'const fs=require("node:fs"); const [file, project, directory]=process.argv.slice(1); fs.writeFileSync(file, JSON.stringify({project,directory}, null, 2) + "\n")' \
  "$METADATA_DIR/deployment-output.json" "$PROJECT_DIR" "$WEB_DIR"

export PORT
printf 'Serving %s on port %s\n' "$WEB_DIR" "$PORT"
exec /usr/bin/time -p node "$PROJECT_DIR/server.js"
