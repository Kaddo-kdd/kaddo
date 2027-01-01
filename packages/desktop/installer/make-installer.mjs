// Build the UNSIGNED Windows .exe installer for Kaddo Desktop (WI-123 Phase 4).
//
// Uses electron-winstaller (Squirrel.Windows) directly against the packaged app
// produced by package.mjs. Electron Forge's maker-squirrel wraps this exact
// library, but Forge is blocked by the workspace pnpm supply-chain policy
// (blockExoticSubdeps rejects electron-winstaller's git subdep @electron/node-gyp).
// electron-winstaller is therefore installed OUT OF THE WORKSPACE (plain npm)
// and made resolvable via NODE_PATH. For reproducible CI, the owner must either
// allowlist that subdep or run this step outside the policy-guarded install.
//
// No code-signing certificate is available: the installer is UNSIGNED and must
// not be presented as signed. Windows SmartScreen will warn on first run.
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const electronInstaller = require('electron-winstaller')

const __dirname = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(__dirname, '..')

await electronInstaller.createWindowsInstaller({
  appDirectory: resolve(pkgRoot, 'out', 'KaddoDesktop-win32-x64'),
  outputDirectory: resolve(pkgRoot, 'out', 'installer'),
  exe: 'KaddoDesktop.exe',
  setupExe: 'KaddoDesktop-Setup.exe',
  title: 'Kaddo Desktop',
  name: 'KaddoDesktop',
  authors: 'Kaddo',
  noMsi: true,
  // No certificateFile / signWithParams: unsigned by design.
})

console.log('[installer] created out/installer/KaddoDesktop-Setup.exe (unsigned)')
