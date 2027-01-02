'use strict'
const { contextBridge, ipcRenderer } = require('electron')

/**
 * Minimal bridge for the in-app top bar (WI-123). Like the welcome bridge, it
 * exposes only a tiny, typed surface — no Node, no generic ipcRenderer. The bar
 * drives the same validated main-process handlers used elsewhere and subscribes
 * to project-state pushes so it can re-render on open / switch / back-to-start.
 */
contextBridge.exposeInMainWorld('kaddoChrome', {
  getState: () => ipcRenderer.invoke('kaddo:getState'),
  openDialog: () => ipcRenderer.invoke('kaddo:openProjectDialog'),
  openPath: (dir) => ipcRenderer.invoke('kaddo:openProjectPath', dir),
  showRecentMenu: () => ipcRenderer.invoke('kaddo:recentMenu'),
  goToStart: () => ipcRenderer.invoke('kaddo:closeProject'),
  onState: (cb) => {
    const handler = (_event, state) => cb(state)
    ipcRenderer.on('kaddo:state', handler)
    return () => ipcRenderer.removeListener('kaddo:state', handler)
  },
})
