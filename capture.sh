#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"
export CAPTURE_URL CAPTURE_DIR
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'

const project = resolve(process.cwd())
const output = resolve(process.env.CAPTURE_DIR)
const url = process.env.CAPTURE_URL
let parsedUrl
try { parsedUrl = new URL(url) } catch { throw new Error('CAPTURE_URL must be an absolute URL') }
if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('CAPTURE_URL must use HTTP or HTTPS')
if (output === project || output.startsWith(project + '/')) throw new Error('CAPTURE_DIR must be outside the project source tree')
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
let chromium, config
try {
  ;({ chromium } = require('playwright'))
  config = JSON.parse(await readFile(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
  if (process.platform === 'linux') process.env.DISPLAY ||= ':' + (await readFile(join(runtime, 'display'), 'utf8')).trim()
} catch (error) {
  console.error(`Browser runtime unavailable: ${error.message}`)
  process.exitCode = 75
  process.exit()
}
await mkdir(output, { recursive: true })
const timed = async (label, action) => {
  const start = performance.now()
  try { return await action() }
  finally { console.log(`${label}: ${(performance.now() - start).toFixed(0)}ms`) }
}
const temporary = error => { throw Object.assign(error, { exitCode: 75 }) }
let browser
let exitCode = 0
try {
  browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(temporary))
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 844, 390]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: name === 'mobile' ? 1 : undefined, isMobile: name === 'mobile', hasTouch: name === 'mobile' }).catch(temporary)
    page.setDefaultTimeout(30000)
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('requestfailed', request => {
      if (new URL(request.url()).origin === new URL(url).origin) pageErrors.push(`Request failed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`)
    })
    const response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'commit', timeout: 45000 }).catch(temporary))
    const status = typeof response?.status === 'function' ? response.status() : response?.status
    if (!Number.isInteger(status) || status < 200 || status >= 300) {
      throw Object.assign(new Error(`Preview navigation returned HTTP ${status ?? 'no response'}`), {
        exitCode: !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
      })
    }
    await timed(`${name} page readiness`, async () => {
      await page.locator('#start').waitFor({ state: 'visible' })
      await page.waitForSelector('#game canvas')
      await page.evaluate(() => document.fonts.ready)
    })
    await timed(`${name} game startup`, async () => {
      await page.locator('#start').click()
      await page.locator('#cover.hidden').waitFor({ state: 'attached' })
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#game canvas')
        if (!canvas || canvas.width < 100 || canvas.height < 100) return false
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
        return Boolean(gl && gl.getParameter(gl.VERSION))
      })
      await page.waitForTimeout(1100)
    })
    const screenshot = join(output, `final-${name}.png`)
    await timed(`${name} screenshot`, () => page.screenshot({ path: screenshot, timeout: 30000 }).catch(error => {
      if (error.name === 'TimeoutError' || !browser.isConnected()) throw temporary(error)
      throw error
    }))
    await page.close()
    if (pageErrors.length) throw new Error(`${name} render/runtime errors: ${pageErrors.join('; ')}`)
    console.log(`Saved ${screenshot}`)
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try { await timed('browser close', () => browser.close()) }
    catch (error) { console.error(error); exitCode ||= 75 }
  }
}
process.exitCode = exitCode
NODE
