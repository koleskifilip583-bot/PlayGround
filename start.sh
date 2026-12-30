#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
: "${RUNNER_TEMP:?RUNNER_TEMP is required}"
PORT="${PORT:-3000}"
export PORT

if [[ -f package.json ]]; then
  if [[ ! -d node_modules ]]; then
    if [[ -f package-lock.json ]]; then
      /usr/bin/time -p npm ci
    else
      /usr/bin/time -p npm install
    fi
  fi
  if node -e 'const p=require("./package.json");process.exit(p.scripts?.build?0:1)' 2>/dev/null; then
    /usr/bin/time -p npm run build
  fi
fi

# This static project has no dependency toolchain. Build the served artifact in
# dist, keeping source files and output together. The two compatibility edits
# are deliberately applied only to the built copy, never to index.html.
/usr/bin/time -p node --input-type=module <<'NODE'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
const project = process.cwd()
const source = resolve(project, 'index.html')
const outputDir = resolve(project, 'dist')
const output = resolve(outputDir, 'index.html')
let html = await readFile(source, 'utf8')
const patches = [
  ['new THREE.CapsuleGeometry(.38,1.15,5,8)', 'new THREE.CylinderGeometry(.42,.48,1.5,10)'],
  ["let hits=ray.intersectObjects(obstacles.map(o=>new THREE.Object3({})),false);", '']
]
for (const [before, after] of patches) {
  if (!html.includes(before)) throw new Error(`Expected build compatibility patch not found: ${before}`)
  html = html.replace(before, after)
}
await mkdir(outputDir, { recursive: true })
await writeFile(output, html)
const metadataPath = resolve(process.env.RUNNER_TEMP, 'omgithub-web', 'deployment-output.json')
await mkdir(dirname(metadataPath), { recursive: true })
await writeFile(metadataPath, JSON.stringify({ project, directory: outputDir }, null, 2) + '\n')
console.log(`Built ${output}`)
console.log(`Wrote ${metadataPath}`)
NODE

# Keep the server in the foreground so the controller can supervise it.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
