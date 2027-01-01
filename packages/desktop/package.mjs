// Package the bundled Kaddo Desktop app into a runnable Windows app directory
// with @electron/packager (WI-123 Phase 4). This is the same packaging step
// Electron Forge wraps; we call it directly because Forge's maker-squirrel is
// blocked by the workspace pnpm supply-chain policy. The Windows .exe installer
// is produced from this output by installer/make-installer.mjs (electron-winstaller).
import packager from '@electron/packager'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const appPaths = await packager({
  dir: __dirname,
  out: resolve(__dirname, 'out'),
  overwrite: true,
  platform: 'win32',
  arch: 'x64',
  name: 'KaddoDesktop',
  appBundleId: 'org.kaddo.desktop',
  appCopyright: 'Kaddo',
  // Everything is bundled into build/; never ship node_modules or sources.
  prune: false,
  derefSymlinks: true,
  asar: { unpack: '**/admin-dist/**' },
  ignore: [
    /^\/src($|\/)/,
    /^\/node_modules($|\/)/,
    /^\/out($|\/)/,
    /^\/installer($|\/)/,
    /^\/\.gitignore$/,
    /^\/README\.md$/,
    /^\/build\.mjs$/,
    /^\/package\.mjs$/,
    /^\/smoke-result\.json$/,
  ],
})

console.log('[package] packaged app at:', appPaths.join(', '))
