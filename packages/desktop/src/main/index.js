'use strict'
const { app, BaseWindow, WebContentsView, Menu, dialog, ipcMain, shell } = require('electron')
const path = require('node:path')
const { startAdminServer } = require('./admin-adapter.js')
const { validateKaddoProject } = require('./project.js')
const { ConfigStore } = require('./config-store.js')
const { handleSquirrelStartup } = require('./squirrel-startup.js')
const { initAutoUpdate } = require('./updater.js')

const HOST = '127.0.0.1'
// Paths are resolved against the bundled layout (build/main.cjs alongside
// build/preload.cjs, build/chrome-preload.cjs and build/renderer/).
const WELCOME = path.join(__dirname, 'renderer', 'welcome.html')
const CHROME = path.join(__dirname, 'renderer', 'chrome.html')
const LOADING = path.join(__dirname, 'renderer', 'loading.html')
// The window/taskbar icon must be a real file on disk: Electron cannot load an
// .ico from inside app.asar, so point at the asar-unpacked copy when packaged
// (in dev this path has no app.asar and is used as-is).
const ICON = path.join(__dirname, 'icon.ico').replace(/app\.asar([\\/])/, 'app.asar.unpacked$1')
// Height of the in-app top bar shown once a project is open.
const BAR_H = 48

/** @type {BaseWindow | null} */
let mainWindow = null
/** @type {WebContentsView | null} */ let chromeView = null // the top bar
/** @type {WebContentsView | null} */ let contentView = null // welcome / Admin UI
/** @type {WebContentsView | null} */ let loadingView = null // branded splash overlay
let loading = false
/** @type {{ url: string, port: number, stop: () => Promise<void> } | null} */
let backend = null
/** @type {string | null} */
let currentProject = null
/** @type {ConfigStore} */
let config = null

// Squirrel.Windows install/update/uninstall events relaunch us with a
// --squirrel-* arg: handle shortcuts and quit before doing anything else.
if (handleSquirrelStartup()) {
  // A Squirrel lifecycle event was handled; the app quits. Skip normal startup.
}
// Single-instance lock: a second launch focuses the existing window instead of
// starting a second backend that could race on the same project SQLite (WI-123 §4.3).
else if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
  app.whenReady().then(main).catch((err) => {
    dialog.showErrorBox('Kaddo Desktop failed to start', String(err && err.message ? err.message : err))
    app.quit()
  })
}

async function main() {
  // Windows: a stable AppUserModelID so the taskbar groups the app under its own
  // icon/identity (and matches the Squirrel shortcut) instead of a generic one.
  if (process.platform === 'win32') app.setAppUserModelId('org.kaddo.desktop')
  config = new ConfigStore(app.getPath('userData'))
  // No native menu: navigation lives in the in-app top bar and the welcome
  // screen (WI-123 — user requested removing Project/Edit/View/Window).
  Menu.setApplicationMenu(null)
  registerIpc()
  createWindow()
  // In-app auto-update (installed Windows builds with a configured feed only).
  const update = initAutoUpdate({ getWindow: () => mainWindow })
  if (!update.enabled) console.log('[autoUpdate] disabled:', update.reason)
  app.on('activate', () => {
    if (!mainWindow) createWindow()
  })
  // Automated-test seam (AC-16): a headless end-to-end smoke of the backend
  // lifecycle + Admin Server reuse under the Electron runtime. Never active in
  // normal use; only when KADDO_DESKTOP_SMOKE points at a project folder.
  if (process.env.KADDO_DESKTOP_SMOKE) {
    const { runSmoke } = require('./smoke.js')
    await runSmoke({
      projectDir: process.env.KADDO_DESKTOP_SMOKE,
      openProject,
      stopBackend,
      getBackend: () => backend,
      getWebContents: () => contentView && contentView.webContents,
      getChromeWebContents: () => chromeView && chromeView.webContents,
      app,
    })
  }
}

function createWindow() {
  const bounds = config.getWindowBounds() || { width: 1280, height: 860 }
  mainWindow = new BaseWindow({
    ...bounds,
    show: false,
    backgroundColor: '#141b2d',
    title: 'Kaddo Desktop',
    icon: ICON,
  })

  // Content view: welcome screen, then the reused Admin UI. Uses the welcome
  // bridge preload (window.kaddo).
  contentView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, // AC-11: renderer cannot reach Node/Electron internals
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  })
  // Top bar: isolated from the Admin SPA (its own view, no DOM injection). Uses
  // the chrome bridge preload (window.kaddoChrome).
  chromeView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'chrome-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  })

  // Loading splash: a Kaddo-branded overlay shown while a project's backend boots
  // and the Admin UI makes its first paint, so the user never sees a blank/flash
  // of the SPA's own loading state. Static page, no bridge needed.
  loadingView = new WebContentsView({
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  })

  mainWindow.contentView.addChildView(contentView)
  mainWindow.contentView.addChildView(loadingView)
  mainWindow.contentView.addChildView(chromeView)

  harden(contentView.webContents, true)
  harden(chromeView.webContents, false)
  harden(loadingView.webContents, false)
  loadingView.webContents.loadFile(LOADING)

  layout()
  mainWindow.on('resize', layout)
  mainWindow.on('close', () => {
    if (mainWindow) config.setWindowBounds(mainWindow.getBounds())
  })
  mainWindow.on('closed', () => {
    mainWindow = null
    chromeView = null
    contentView = null
    loadingView = null
  })

  chromeView.webContents.loadFile(CHROME)
  contentView.webContents.once('did-finish-load', () => {
    if (mainWindow) mainWindow.show()
  })
  contentView.webContents.loadFile(WELCOME)
}

/** Position the views: bar on top only when a project is open; splash covers all. */
function layout() {
  if (!mainWindow) return
  const { width, height } = mainWindow.getContentBounds()
  const barH = currentProject ? BAR_H : 0
  chromeView.setBounds({ x: 0, y: 0, width, height: barH })
  contentView.setBounds({ x: 0, y: barH, width, height: Math.max(0, height - barH) })
  if (loadingView) {
    loadingView.setBounds(loading ? { x: 0, y: 0, width, height } : { x: 0, y: 0, width: 0, height: 0 })
  }
}

/** Show or hide the branded loading splash (z-order above content, below the bar). */
function setLoading(on) {
  loading = !!on
  layout()
}

/**
 * Security hardening (WI-123 §4.7, AC-11): keep navigation inside authorized
 * content and push every other link to the OS browser in a controlled way.
 * Block all popups/new windows and webview attachment.
 */
function harden(webContents, isContent) {
  const isAuthorized = (url) => {
    if (url.startsWith('file://')) return true
    if (isContent && backend && url.startsWith(backend.url)) return true
    return false
  }
  webContents.on('will-navigate', (event, url) => {
    if (!isAuthorized(url)) {
      event.preventDefault()
      openExternal(url)
    }
  })
  webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url)
    return { action: 'deny' }
  })
  webContents.on('will-attach-webview', (event) => event.preventDefault())
}

function openExternal(url) {
  try {
    const u = new URL(url)
    if (u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:') {
      shell.openExternal(url)
    }
  } catch {
    /* ignore malformed URLs */
  }
}

// ---- Open / navigation helpers ---------------------------------------------

/**
 * Open a project and make any failure visible. Every user-initiated open (welcome
 * button, top-bar Open…, recent) goes through here, so an invalid folder or a
 * backend that cannot start always surfaces a clear message instead of silently
 * doing nothing (WI-123 AC-14).
 */
async function openAndReport(dir) {
  const res = await openProject(dir)
  if (!res.ok && !res.canceled) {
    dialog.showErrorBox('Could not open project', res.reason || 'Unknown error')
  }
  return res
}

/** Tear down the backend and return to the welcome screen. */
async function goToStart() {
  await stopBackend()
  if (contentView) await contentView.webContents.loadFile(WELCOME)
  layout()
  notifyChrome()
}

// ---- Backend lifecycle -----------------------------------------------------

async function openProject(dir) {
  const check = validateKaddoProject(dir)
  if (!check.valid) return { ok: false, reason: check.reason }

  // Show the branded splash while the backend boots and the Admin UI makes its
  // first paint, so the user sees Kaddo's identity instead of a blank flash.
  setLoading(true)
  try {
    // Switching projects: tear the previous backend down first so sessions and
    // SQLite never overlap between projects (WI-123 AC-09, scenario E).
    await stopBackend()

    // AC-14: a backend that fails to start (port, SQLite, missing build) must
    // surface a clear, recoverable message instead of an unhandled rejection.
    let started
    try {
      started = await startAdminServer(dir)
    } catch (err) {
      return { ok: false, reason: 'The local Kaddo backend could not start: ' + errMessage(err) }
    }
    backend = started
    currentProject = dir
    config.rememberProject(dir)

    try {
      if (contentView) await contentView.webContents.loadURL(backend.url)
    } catch (err) {
      await stopBackend()
      notifyChrome()
      return { ok: false, reason: 'The Admin interface could not be loaded: ' + errMessage(err) }
    }
    // Let the SPA paint its first screen under the splash before revealing it.
    await delay(350)
    notifyChrome()
    return { ok: true, url: backend.url, project: projectInfo() }
  } finally {
    setLoading(false) // also lays out + reveals the top bar
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

function errMessage(err) {
  return err && err.message ? err.message : String(err)
}

async function stopBackend() {
  if (backend) {
    const b = backend
    backend = null
    currentProject = null
    await b.stop().catch(() => {})
  }
}

function projectInfo() {
  if (!currentProject) return null
  return { path: currentProject, name: path.basename(currentProject) }
}

function currentState() {
  return {
    ok: true,
    project: projectInfo(),
    recentProjects: config ? config.recentProjects.map((p) => ({ path: p, name: path.basename(p) })) : [],
    lastProject: config ? config.lastProject : null,
    appVersion: app.getVersion(),
  }
}

/** Push current project state to the top bar so it re-renders. */
function notifyChrome() {
  if (chromeView && !chromeView.webContents.isDestroyed()) {
    chromeView.webContents.send('kaddo:state', currentState())
  }
}

// ---- IPC (validated) -------------------------------------------------------

/** Only accept IPC from our own views' frames (WI-123 §4.7 sender check). */
function fromTrustedSender(event) {
  const s = event.sender
  return (
    (!!contentView && s === contentView.webContents) ||
    (!!chromeView && s === chromeView.webContents)
  )
}

function registerIpc() {
  ipcMain.handle('kaddo:openProjectDialog', async (event) => {
    if (!fromTrustedSender(event)) return { ok: false, reason: 'Untrusted sender.' }
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Open an existing Kaddo project',
      properties: ['openDirectory'],
    })
    if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true }
    return openAndReport(result.filePaths[0])
  })

  ipcMain.handle('kaddo:openProjectPath', async (event, dir) => {
    if (!fromTrustedSender(event)) return { ok: false, reason: 'Untrusted sender.' }
    if (typeof dir !== 'string' || !dir) return { ok: false, reason: 'Invalid path.' }
    return openAndReport(dir)
  })

  ipcMain.handle('kaddo:closeProject', async (event) => {
    if (!fromTrustedSender(event)) return { ok: false, reason: 'Untrusted sender.' }
    await goToStart()
    return { ok: true }
  })

  ipcMain.handle('kaddo:getState', async (event) => {
    if (!fromTrustedSender(event)) return { ok: false, reason: 'Untrusted sender.' }
    return currentState()
  })

  // Recent projects use a native popup menu: an in-bar dropdown would be clipped
  // by the 48px-tall top-bar view, so it would never be visible (WI-123).
  ipcMain.handle('kaddo:recentMenu', async (event) => {
    if (!fromTrustedSender(event)) return { ok: false, reason: 'Untrusted sender.' }
    const recents = config ? config.recentProjects : []
    const items = recents.map((p) => ({
      label: path.basename(p),
      sublabel: p,
      click: () => {
        openAndReport(p)
      },
    }))
    const template = items.length
      ? items
      : [{ label: 'No recent projects', enabled: false }]
    const menu = Menu.buildFromTemplate(template)
    menu.popup({ window: mainWindow })
    return { ok: true }
  })
}

// ---- Clean shutdown (WI-123 AC-08: no orphan processes) ---------------------

app.on('before-quit', async (event) => {
  if (backend) {
    event.preventDefault()
    await stopBackend()
    app.quit()
  }
})

app.on('window-all-closed', async () => {
  await stopBackend()
  if (process.platform !== 'darwin') app.quit()
})

module.exports = { HOST }
