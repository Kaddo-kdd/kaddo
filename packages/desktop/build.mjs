// Build step for @kaddo/desktop (WI-123 Phase 4).
// Bundles the Electron main + preload into self-contained CJS files so the
// packaged app does not depend on pnpm's symlinked node_modules at runtime.
// @kaddo/admin-server (Fastify + Kaddo Core) is inlined; node:sqlite and electron
// stay external and are provided by Electron's Node 24 runtime. The Admin SPA is
// copied next to the bundle as `admin-dist`.
import { build } from 'esbuild'
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const outDir = join(__dirname, 'build')

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const common = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  logLevel: 'info',
  // Electron provides these at runtime; never bundle them.
  external: ['electron', 'node:sqlite'],
}

await build({
  ...common,
  entryPoints: [join(__dirname, 'src/main/index.js')],
  outfile: join(outDir, 'main.cjs'),
  // Shim import.meta.url for the CJS output. The only consumer in the reused
  // server graph is the Dockerized audit-discovery sandbox (out of MVP scope);
  // this keeps it well-formed instead of empty. Main-only: a sandboxed preload
  // cannot require('url'), so this shim must never reach the preload bundle.
  define: { 'import.meta.url': 'import_meta_url' },
  banner: { js: "const import_meta_url = require('url').pathToFileURL(__filename).href;" },
})

// Preload runs sandboxed (sandbox:true): it may require only 'electron'. Build it
// with no url shim / define so nothing pulls in a Node builtin at load time.
await build({
  ...common,
  entryPoints: [join(__dirname, 'src/preload/index.js')],
  outfile: join(outDir, 'preload.cjs'),
})

// Top-bar preload (also sandboxed, electron-only).
await build({
  ...common,
  entryPoints: [join(__dirname, 'src/preload/chrome.js')],
  outfile: join(outDir, 'chrome-preload.cjs'),
})

// Renderer (welcome screen) is static — copy as-is.
cpSync(join(__dirname, 'src/renderer'), join(outDir, 'renderer'), { recursive: true })

// App icon, for the runtime BrowserWindow (the exe icon is set by the packager).
cpSync(join(__dirname, 'assets', 'icon.ico'), join(outDir, 'icon.ico'))

// Kaddo Admin SPA build output.
function resolveAdminDist() {
  const candidates = []
  try {
    candidates.push(join(dirname(require.resolve('@kaddo/admin/package.json')), 'dist'))
  } catch {
    /* not linked via node_modules */
  }
  candidates.push(resolve(__dirname, '..', 'admin', 'dist'))
  for (const c of candidates) {
    if (existsSync(join(c, 'index.html'))) return c
  }
  throw new Error('Could not locate @kaddo/admin dist (build @kaddo/admin first).')
}
cpSync(resolveAdminDist(), join(outDir, 'admin-dist'), { recursive: true })

console.log('[build] bundle ready in build/ (main.cjs, preload.cjs, renderer/, admin-dist/)')
