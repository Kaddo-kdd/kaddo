'use strict'
const { contextBridge, ipcRenderer } = require('electron')

/**
 * Minimal, explicit bridge (WI-123 §4.7): the renderer gets a tiny, typed API
 * surface — no Node, no generic ipcRenderer, no filesystem, no shell. Every
 * channel is an invoke() to a main-process handler that re-validates the sender.
 */
contextBridge.exposeInMainWorld('kaddo', {
  openProjectDialog: () => ipcRenderer.invoke('kaddo:openProjectDialog'),
  openProjectPath: (dir) => ipcRenderer.invoke('kaddo:openProjectPath', dir),
  closeProject: () => ipcRenderer.invoke('kaddo:closeProject'),
  getState: () => ipcRenderer.invoke('kaddo:getState'),
})
