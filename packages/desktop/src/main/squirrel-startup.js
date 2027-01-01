'use strict'
const path = require('node:path')
const { spawn } = require('node:child_process')

/**
 * Handle the Squirrel.Windows lifecycle events (WI-123 auto-update). On install,
 * update and uninstall, Squirrel relaunches our exe with a --squirrel-* arg; the
 * app must create/remove Start-menu shortcuts via the sibling Update.exe and then
 * quit quickly. Returns true when such an event was handled, so index.js can skip
 * normal startup. --squirrel-firstrun is a normal launch and returns false.
 */
function handleSquirrelStartup() {
  if (process.platform !== 'win32') return false
  const cmd = process.argv[1]
  if (!cmd || !cmd.startsWith('--squirrel-')) return false

  // Defer to electron lazily so this module stays importable without electron.
  const { app } = require('electron')
  const exeName = path.basename(process.execPath)
  const updateExe = path.resolve(process.execPath, '..', '..', 'Update.exe')
  const quitSoon = () => setTimeout(() => app.quit(), 1000)

  const runUpdate = (args) => {
    try {
      spawn(updateExe, args, { detached: true }).on('close', () => app.quit())
    } catch {
      quitSoon()
    }
  }

  switch (cmd) {
    case '--squirrel-install':
    case '--squirrel-updated':
      runUpdate(['--createShortcut', exeName])
      return true
    case '--squirrel-uninstall':
      runUpdate(['--removeShortcut', exeName])
      return true
    case '--squirrel-obsolete':
      app.quit()
      return true
    default:
      // e.g. --squirrel-firstrun: start normally.
      return false
  }
}

module.exports = { handleSquirrelStartup }
