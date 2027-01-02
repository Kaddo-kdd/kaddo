'use strict'
// Runs the real two-project switch scenario under plain Node (node:sqlite works
// natively here; Vite/vitest cannot transform the node:sqlite import, so the
// AC-09 integration test drives this out-of-process). Prints one JSON line.
// argv: <projA> <projB> <staticDir>
const { startAdminServer } = require('../../src/main/admin-adapter.js')

async function cookie(base) {
  const res = await fetch(`${base}/api/v1/admin/session`)
  return (res.headers.get('set-cookie') || '').split(';')[0]
}
const status = async (url, c) =>
  (await fetch(url, c ? { headers: { cookie: c } } : undefined)).status
const rejects = async (url) => {
  try { await fetch(url); return false } catch { return true }
}

;(async () => {
  const [projA, projB, staticDir] = process.argv.slice(2)
  const out = {}
  try {
    const a = await startAdminServer(projA, { staticDir })
    const cookieA = await cookie(a.url)
    out.cookieA = cookieA
    out.healthA = await status(`${a.url}/api/v1/admin/health`)
    out.overviewA = await status(`${a.url}/api/v1/admin/overview`, cookieA)
    await a.stop()
    out.afterStopARejects = await rejects(`${a.url}/api/v1/admin/health`)

    const b = await startAdminServer(projB, { staticDir })
    out.healthB = await status(`${b.url}/api/v1/admin/health`)
    out.crossOverStatus = await status(`${b.url}/api/v1/admin/overview`, cookieA) // A's cookie on B
    const cookieB = await cookie(b.url)
    out.overviewB = await status(`${b.url}/api/v1/admin/overview`, cookieB)
    out.samePort = a.url === b.url
    await b.stop()
    out.afterStopBRejects = await rejects(`${b.url}/api/v1/admin/health`)
    out.ok = true
  } catch (err) {
    out.ok = false
    out.error = String((err && err.message) || err)
  }
  process.stdout.write(JSON.stringify(out))
  process.exit(0)
})()
