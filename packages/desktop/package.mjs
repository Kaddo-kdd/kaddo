// Package the bundled Kaddo Desktop app into a runnable Windows app directory
// with @electron/packager (WI-123 Phase 4). This is the same packaging step
// Electron Forge wraps; we call it directly because Forge's maker-squirrel is
// blocked by the workspace pnpm supply-chain policy. The Windows .exe installer
// is produced from this output by installer/make-installer.mjs (electron-winstaller).
import packager from '@electron/packager'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Build version. In CI the desktop release workflow sets KADDO_DESKTOP_VERSION
// from the pushed tag (desktop-vX.Y.Z -> X.Y.Z), so the installer and
// app.getVersion() report the released version. For local builds (no env) it
// falls back to a strictly increasing value (seconds since epoch) so each
// regenerated installer is seen as NEWER than the installed one — Squirrel then
// treats a re-run as an upgrade instead of requiring a manual uninstall. The
// source package.json stays 0.0.0 (no git churn); we only stamp the packaged app.
const buildVersion =
  process.env.KADDO_DESKTOP_VERSION?.trim() || `0.0.${Math.floor(Date.now() / 1000)}`

// Bake the auto-update feed (folder path or URL holding RELEASES) into the
// bundle so the installed app self-updates. Empty unless KADDO_DESKTOP_UPDATE_FEED
// is set at package time; env KADDO_DESKTOP_UPDATE_URL can still override at runtime.
writeFileSync(
  join(__dirname, 'build', 'update-feed.txt'),
  process.env.KADDO_DESKTOP_UPDATE_FEED || '',
)

const appPaths = await packager({
  dir: __dirname,
  out: resolve(__dirname, 'out'),
  overwrite: true,
  platform: 'win32',
  arch: 'x64',
  name: 'KaddoDesktop',
  appBundleId: 'org.kaddo.desktop',
  appCopyright: 'Kaddo',
  appVersion: buildVersion,
  icon: resolve(__dirname, 'assets', 'icon.ico'),
  // Stamp the copied app package.json so app.getVersion() and the installer's
  // version (read from the asar package.json) reflect this build.
  afterCopy: [
    (buildPath, _electronVersion, _platform, _arch, callback) => {
      try {
        // Guard: only stamp the packaged COPY, never the source tree (a
        // misbehaving hook path must not rewrite our checked-in package.json).
        if (resolve(buildPath) !== resolve(__dirname)) {
          const pj = join(buildPath, 'package.json')
          const json = JSON.parse(readFileSync(pj, 'utf8'))
          json.version = buildVersion
          writeFileSync(pj, JSON.stringify(json, null, 2) + '\n')
        }
      } catch {
        /* non-fatal: installer also receives version explicitly */
      }
      callback()
    },
  ],
  // Everything is bundled into build/; never ship node_modules or sources.
  prune: false,
  derefSymlinks: true,
  // Unpack the admin build (native node:sqlite / static files) and the window
  // icon (Electron cannot load an .ico from inside app.asar).
  asar: { unpack: '**/{admin-dist/**,icon.ico}' },
  ignore: [
    /^\/src($|\/)/,
    /^\/node_modules($|\/)/,
    /^\/out($|\/)/,
    /^\/installer($|\/)/,
    /^\/scripts($|\/)/,
    /^\/assets($|\/)/,
    /^\/docs($|\/)/,
    /^\/tests($|\/)/,
    /^\/\.gitignore$/,
    /^\/README\.md$/,
    /^\/build\.mjs$/,
    /^\/package\.mjs$/,
    /^\/smoke-result\.json$/,
  ],
})

// Persist the version so make-installer.mjs stamps the installer identically.
writeFileSync(resolve(__dirname, 'out', 'build-version.txt'), buildVersion)

console.log(`[package] packaged app v${buildVersion} at:`, appPaths.join(', '))
