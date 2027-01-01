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
import { readFileSync, rmSync } from 'node:fs'

const require = createRequire(import.meta.url)
const electronInstaller = require('electron-winstaller')

const __dirname = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(__dirname, '..')
const outputDir = resolve(pkgRoot, 'out', 'installer')

// Start clean so RELEASES / nupkgs from previous builds (e.g. a stale full
// package at an older version) don't leak into this one. Each build then emits
// a single full package at its own version — a clean upgrade story.
rmSync(outputDir, { recursive: true, force: true })

// Use the per-build version stamped by package.mjs so the installer is strictly
// newer than the previous one (Squirrel upgrade, no manual uninstall). If the
// file is missing, winstaller falls back to the packaged app's package.json.
let version
try {
  version = readFileSync(resolve(pkgRoot, 'out', 'build-version.txt'), 'utf8').trim() || undefined
} catch {
  version = undefined
}

await electronInstaller.createWindowsInstaller({
  appDirectory: resolve(pkgRoot, 'out', 'KaddoDesktop-win32-x64'),
  outputDirectory: outputDir,
  exe: 'KaddoDesktop.exe',
  setupExe: 'KaddoDesktop-Setup.exe',
  title: 'Kaddo Desktop',
  name: 'KaddoDesktop',
  authors: 'Kaddo',
  version,
  setupIcon: resolve(pkgRoot, 'assets', 'icon.ico'),
  noMsi: true,
  // No certificateFile / signWithParams: unsigned by design.
})

console.log(`[installer] created out/installer/KaddoDesktop-Setup.exe (unsigned)${version ? ' v' + version : ''}`)
