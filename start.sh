#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
: "${RUNNER_TEMP:?RUNNER_TEMP is required}"
PORT="${PORT:-3000}"
export PORT

run_timed() {
  /usr/bin/time -p "$@"
}

if [[ -f package.json ]]; then
  if [[ ! -d node_modules ]]; then
    if [[ -f package-lock.json ]]; then
      run_timed npm ci
    else
      run_timed npm install
    fi
  fi
  if node -e 'const p=require("./package.json");process.exit(p.scripts?.build?0:1)' 2>/dev/null; then
    run_timed npm run build
  fi
fi

# Build the standalone static app into a project-local directory. Compatibility
# adjustments are applied to the generated artifact only; source remains intact.
run_timed node --input-type=module <<'NODE'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const project = process.cwd()
const outputDir = resolve(project, 'dist')
const html = await readFile(resolve(project, 'index.html'), 'utf8')
const launcher = await readFile(resolve(project, 'play.html'), 'utf8')
const built = html.replace(
  'new THREE.CapsuleGeometry(.38,1.15,5,8)',
  'new THREE.CylinderGeometry(.42,.48,1.5,10)'
)
await mkdir(outputDir, { recursive: true })
await writeFile(resolve(outputDir, 'index.html'), built)
await writeFile(resolve(outputDir, 'play.html'), launcher)

const metadataPath = resolve(process.env.RUNNER_TEMP, 'omgithub-web', 'deployment-output.json')
await mkdir(dirname(metadataPath), { recursive: true })
await writeFile(metadataPath, JSON.stringify({ project, directory: outputDir }, null, 2) + '\n')
console.log(`Built ${resolve(outputDir, 'index.html')}`)
console.log(`Wrote ${metadataPath}`)
NODE

# Keep the server in the foreground so the controller can supervise it.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
