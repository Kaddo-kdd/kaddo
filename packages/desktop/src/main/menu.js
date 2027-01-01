'use strict'
const path = require('node:path')

/**
 * Build the application-menu template (WI-123 AC-09 affordance): once a project
 * is open, the reused Admin SPA fills the whole window and has no desktop-aware
 * chrome, so the only way back to the welcome screen / to switch projects is the
 * native menu. Kept as a pure function (no electron import) so it is unit
 * testable; index.js wires the real handlers and hands it to Menu.buildFromTemplate.
 *
 * handlers: { openDialog(), goToStart(), openRecent(dir) }
 */
function buildMenuTemplate({ hasProject = false, recentProjects = [], handlers = {} } = {}) {
  const recent = recentProjects.slice(0, 10)
  const recentSubmenu = recent.length
    ? recent.map((p) => ({
        label: `${path.basename(p)}  —  ${p}`,
        click: () => handlers.openRecent && handlers.openRecent(p),
      }))
    : [{ label: 'No recent projects', enabled: false }]

  return [
    {
      label: 'Project',
      submenu: [
        {
          label: 'Open Project…',
          accelerator: 'CmdOrCtrl+O',
          click: () => handlers.openDialog && handlers.openDialog(),
        },
        {
          label: 'Back to Start',
          accelerator: 'CmdOrCtrl+Shift+W',
          enabled: hasProject,
          click: () => handlers.goToStart && handlers.goToStart(),
        },
        { type: 'separator' },
        { label: 'Open Recent', submenu: recentSubmenu },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'close' }],
    },
  ]
}

module.exports = { buildMenuTemplate }
