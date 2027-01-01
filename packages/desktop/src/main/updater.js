'use strict'
const path = require('node:path')
const fs = require('node:fs')

/**
 * Resolve the Squirrel update feed (a folder path or URL that holds RELEASES).
 * Precedence: KADDO_DESKTOP_UPDATE_URL env var, then the feed baked next to the
 * bundle at package time (build/update-feed.txt), else empty (auto-update off).
 * electron is NOT required here, so this stays unit-testable.
 */
function resolveFeedURL() {
  const env = process.env.KADDO_DESKTOP_UPDATE_URL
  if (env && env.trim()) return env.trim()
  try {
    const v = fs.readFileSync(path.join(__dirname, 'update-feed.txt'), 'utf8').trim()
    if (v) return v
  } catch {
    /* no baked feed */
  }
  return ''
}

/**
 * Wire Electron's Squirrel-backed autoUpdater (WI-123 auto-update). No-op unless
 * this is an installed Windows build with a configured feed and a real Update.exe
 * — so dev runs, the smoke, and feedless production builds are unaffected. When a
 * newer build is found it downloads in the background and offers a restart.
 */
function initAutoUpdate({ getWindow } = {}) {
  const { app, autoUpdater, dialog } = require('electron')

  if (process.platform !== 'win32' || !app.isPackaged) return { enabled: false, reason: 'not a packaged win32 build' }
  if (process.env.KADDO_DESKTOP_SMOKE) return { enabled: false, reason: 'smoke run' }
  const feedURL = resolveFeedURL()
  if (!feedURL) return { enabled: false, reason: 'no update feed configured' }
  const updateExe = path.resolve(process.execPath, '..', '..', 'Update.exe')
  if (!fs.existsSync(updateExe)) return { enabled: false, reason: 'Update.exe not found' }

  try {
    autoUpdater.setFeedURL({ url: feedURL })
  } catch (err) {
    return { enabled: false, reason: 'setFeedURL failed: ' + msg(err) }
  }

  autoUpdater.on('error', (err) => console.error('[autoUpdate] error:', msg(err)))
  autoUpdater.on('update-available', () => console.log('[autoUpdate] newer build found; downloading'))
  autoUpdater.on('update-not-available', () => console.log('[autoUpdate] already up to date'))
  autoUpdater.on('update-downloaded', async (_event, _notes, releaseName) => {
    const win = getWindow && getWindow()
    const { response } = await dialog.showMessageBox(win || undefined, {
      type: 'info',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update ready',
      message: 'A new version of Kaddo Desktop has been installed.',
      detail: 'Restart to start using ' + (releaseName || 'the latest version') + '.',
    })
    if (response === 0) setImmediate(() => autoUpdater.quitAndInstall())
  })

  try {
    autoUpdater.checkForUpdates()
  } catch (err) {
    return { enabled: false, reason: 'checkForUpdates failed: ' + msg(err) }
  }
  return { enabled: true, feedURL }
}

function msg(err) {
  return err && err.message ? err.message : String(err)
}

module.exports = { initAutoUpdate, resolveFeedURL }
