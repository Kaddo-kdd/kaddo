'use strict'
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { findFreePort } = require('./find-port.js')

/**
 * Desktop adapter over the Kaddo Admin Server (WI-123 §4.3).
 *
 * We deliberately DO NOT reuse the CLI's runAdmin(): it calls process.exit(),
 * opens an external browser, registers SIGINT/SIGTERM handlers and uses cwd()
 * as the project root — all of which fight Electron's lifecycle. Instead we
 * reuse the maintainable primitives `createAdminServer` and `SQLiteAdminStorage`
 * directly, driven by the project folder the user selected.
 */

const HOST = '127.0.0.1'

/**
 * Load the Kaddo Admin Server module. The specifier is a static string so that
 * esbuild inlines @kaddo/admin-server (and its Fastify + Kaddo Core graph) into
 * the packaged bundle; at dev time the same bare specifier resolves through the
 * package's linked node_modules. node:sqlite stays an external runtime import,
 * satisfied by Electron's Node 24 runtime.
 */
async function loadAdminServerModule() {
  return import('@kaddo/admin-server')
}

/**
 * Resolve the bundled Kaddo Admin frontend (static SPA) directory. The build
 * step copies @kaddo/admin/dist next to the main bundle as `admin-dist`; when
 * packaged it also lives under the app resources.
 * @returns {string|null}
 */
function resolveStaticDir() {
  const candidates = [
    path.join(__dirname, 'admin-dist'),
    process.resourcesPath ? path.join(process.resourcesPath, 'admin-dist') : null,
  ].filter(Boolean)
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'index.html'))) return c
  }
  return null
}

/** Poll the Admin Server health endpoint until it answers or we time out. */
function waitForHealth(url, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs
  const healthUrl = `${url}/api/v1/admin/health`
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(healthUrl, (res) => {
        res.resume()
        if (res.statusCode === 200) return resolve(true)
        retry()
      })
      req.on('error', retry)
      req.setTimeout(1000, () => req.destroy())
    }
    const retry = () => {
      if (Date.now() > deadline) return reject(new Error('Admin Server did not become ready in time.'))
      setTimeout(attempt, 150)
    }
    attempt()
  })
}

/**
 * Start an Admin Server bound to loopback for the given project.
 * @param {string} projectDir absolute path to a validated Kaddo project
 * @param {{ staticDir?: string }} [options] staticDir override (used by tests); defaults to the
 *   bundled Admin build.
 * @returns {Promise<{ url: string, port: number, stop: () => Promise<void> }>}
 */
async function startAdminServer(projectDir, options = {}) {
  const staticDir = options.staticDir || resolveStaticDir()
  if (!staticDir) {
    throw new Error('The Kaddo Admin frontend build was not found. Build @kaddo/admin first.')
  }

  const { createAdminServer, SQLiteAdminStorage } = await loadAdminServerModule()

  // Per-project SQLite lives inside the project (.kaddo/admin/admin.db): Desktop
  // never creates a second source of truth (WI-123 §4.6, AC-06/AC-12).
  const dbDir = path.join(projectDir, '.kaddo', 'admin')
  fs.mkdirSync(dbDir, { recursive: true })
  const dbPath = path.join(dbDir, 'admin.db')
  const storage = new SQLiteAdminStorage(dbPath)
  await storage.initialize()

  const port = await findFreePort(HOST)
  const server = await createAdminServer({ projectDir, storage, staticDir, host: HOST, port })
  const url = await server.start()
  await waitForHealth(url)

  let stopped = false
  const stop = async () => {
    if (stopped) return
    stopped = true
    await server.stop() // invalidates sessions, closes Fastify, closes SQLite storage
  }
  return { url, port, stop }
}

module.exports = { startAdminServer, resolveStaticDir }
