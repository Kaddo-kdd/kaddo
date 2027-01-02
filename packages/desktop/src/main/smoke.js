'use strict'
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const http = require('node:http')

/** Minimal cookie-aware GET against the loopback Admin Server. */
function get(url, cookie) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { headers: cookie ? { cookie } : {} }, (res) => {
      let body = ''
      res.on('data', (c) => (body += c))
      res.on('end', () =>
        resolve({ status: res.statusCode, setCookie: res.headers['set-cookie'], body }),
      )
    })
    req.on('error', reject)
    req.setTimeout(8000, () => req.destroy(new Error('timeout')))
  })
}

/**
 * Headless end-to-end smoke of the Desktop backend under Electron:
 *  - open a real Kaddo project (starts SQLiteAdminStorage + createAdminServer)
 *  - health, then a SQLite-backed session, then two reused Core endpoints
 *  - clean shutdown, assert no leftover listener on the port
 * Writes result.json next to the app and exits with code 0 (pass) or 1 (fail).
 */
async function runSmoke({ projectDir, openProject, stopBackend, getBackend, getWebContents, getChromeWebContents, app }) {
  const result = {
    runtime: { electron: process.versions.electron, node: process.versions.node, platform: process.platform },
    projectDir,
    steps: {},
    pass: false,
  }
  try {
    // Preload bridge check (regression guard): on the welcome page, the sandboxed
    // preload must expose window.kaddo with the openProject functions. A broken
    // preload (e.g. pulling in a Node builtin it cannot require) leaves the
    // "Open project" button inert, so assert it before navigating away.
    const wc = getWebContents && getWebContents()
    if (wc) {
      if (wc.isLoading()) {
        await new Promise((r) => wc.once('did-finish-load', r))
      }
      result.steps.bridge = await wc.executeJavaScript(
        '({ kaddo: typeof window.kaddo, openDialog: window.kaddo && typeof window.kaddo.openProjectDialog, openPath: window.kaddo && typeof window.kaddo.openProjectPath })',
      )
    }

    // The in-app top bar is a separate WebContentsView with its own bridge.
    const cwc = getChromeWebContents && getChromeWebContents()
    if (cwc) {
      if (cwc.isLoading()) {
        await new Promise((r) => cwc.once('did-finish-load', r))
      }
      result.steps.chromeBridge = await cwc.executeJavaScript(
        '({ chrome: typeof window.kaddoChrome, goToStart: window.kaddoChrome && typeof window.kaddoChrome.goToStart, openDialog: window.kaddoChrome && typeof window.kaddoChrome.openDialog })',
      )
    }

    const opened = await openProject(projectDir)
    result.steps.openProject = { ok: opened.ok, url: opened.url, project: opened.project, reason: opened.reason }
    if (!opened.ok) throw new Error('openProject failed: ' + opened.reason)
    const base = opened.url

    const health = await get(`${base}/api/v1/admin/health`)
    result.steps.health = { status: health.status }

    // Session is created + validated through SQLiteAdminStorage -> exercises node:sqlite.
    const session = await get(`${base}/api/v1/admin/session`)
    const cookie = (session.setCookie || []).map((c) => c.split(';')[0]).join('; ')
    result.steps.session = { status: session.status, gotCookie: !!cookie }

    // Reused Core projections (same code path as `kaddo admin`).
    const overview = await get(`${base}/api/v1/admin/overview`, cookie)
    result.steps.overview = { status: overview.status, bytes: overview.body.length }
    const workItems = await get(`${base}/api/v1/admin/work-items`, cookie)
    let wiCount = null
    try {
      const parsed = JSON.parse(workItems.body)
      wiCount = Array.isArray(parsed) ? parsed.length : Array.isArray(parsed.items) ? parsed.items.length : null
    } catch { /* leave null */ }
    result.steps.workItems = { status: workItems.status, count: wiCount }

    const portBefore = getBackend() ? getBackend().port : null
    await stopBackend()
    // After stop, the port must be free again (clean shutdown, AC-08).
    const afterHealth = await get(`${base}/api/v1/admin/health`).catch((e) => ({ status: 'ECONN:' + e.message }))
    result.steps.afterStop = { portBefore, healthAfterStop: afterHealth.status }

    const bridgeOk =
      (!result.steps.bridge ||
        (result.steps.bridge.kaddo === 'object' &&
          result.steps.bridge.openDialog === 'function' &&
          result.steps.bridge.openPath === 'function')) &&
      (!result.steps.chromeBridge ||
        (result.steps.chromeBridge.chrome === 'object' &&
          result.steps.chromeBridge.goToStart === 'function' &&
          result.steps.chromeBridge.openDialog === 'function'))

    result.pass =
      bridgeOk &&
      health.status === 200 &&
      session.status === 200 &&
      !!cookie &&
      overview.status === 200 &&
      workItems.status === 200 &&
      afterHealth.status !== 200
  } catch (err) {
    result.error = String(err && err.message ? err.message : err)
  }

  // Write to a writable location (the bundle lives inside a read-only asar when packaged).
  const out = process.env.KADDO_DESKTOP_SMOKE_OUT || path.join(os.tmpdir(), 'kaddo-desktop-smoke-result.json')
  try {
    fs.writeFileSync(out, JSON.stringify(result, null, 2))
  } catch {
    /* stdout below is the primary channel */
  }
  process.stdout.write('\n__SMOKE__' + JSON.stringify(result) + '__END__\n')
  app.exit(result.pass ? 0 : 1)
}

module.exports = { runSmoke }
