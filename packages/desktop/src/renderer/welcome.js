'use strict'
/* Renderer for the welcome screen. Talks only through the `window.kaddo` bridge
   exposed by the preload — no Node, no ipcRenderer, no filesystem access. */

const errorEl = document.getElementById('error')
const recentEl = document.getElementById('recent')
const versionEl = document.getElementById('version')

function showError(msg) {
  errorEl.textContent = msg || ''
}

async function refresh() {
  const state = await window.kaddo.getState()
  if (!state || !state.ok) return
  versionEl.textContent = state.appVersion ? `v${state.appVersion}` : ''
  recentEl.innerHTML = ''
  if (!state.recentProjects.length) {
    const li = document.createElement('li')
    li.className = 'empty'
    li.textContent = 'No recent projects yet.'
    recentEl.appendChild(li)
    return
  }
  for (const proj of state.recentProjects) {
    const li = document.createElement('li')
    const btn = document.createElement('button')
    const name = document.createElement('span')
    name.className = 'name'
    name.textContent = proj.name
    const path = document.createElement('span')
    path.className = 'path'
    path.textContent = proj.path
    btn.append(name, path)
    btn.addEventListener('click', () => openPath(proj.path))
    li.appendChild(btn)
    recentEl.appendChild(li)
  }
}

async function openDialog() {
  showError('')
  const res = await window.kaddo.openProjectDialog()
  handleResult(res)
}

async function openPath(dir) {
  showError('')
  const res = await window.kaddo.openProjectPath(dir)
  handleResult(res)
}

function handleResult(res) {
  if (!res || res.canceled) return
  if (!res.ok) {
    // On success the main process swaps this view for the Admin UI; on failure it
    // shows a native error dialog. Just refresh the recent list here.
    refresh()
  }
}

document.getElementById('open').addEventListener('click', openDialog)
refresh()
