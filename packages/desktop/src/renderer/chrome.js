'use strict'
/* In-app top bar. Talks only through the window.kaddoChrome bridge. */

const nameEl = document.getElementById('name')
const recentBtn = document.getElementById('recent')
const openBtn = document.getElementById('open')
const backBtn = document.getElementById('back')

function render(state) {
  if (!state || !state.ok) return
  const proj = state.project
  nameEl.textContent = proj ? proj.name : 'No project open'
  nameEl.title = proj ? proj.path : ''
  recentBtn.disabled = !(state.recentProjects && state.recentProjects.length)
}

// Recent projects open as a native popup menu (an in-bar dropdown would be
// clipped by the 48px-tall bar view and never show).
recentBtn.addEventListener('click', () => window.kaddoChrome.showRecentMenu())
openBtn.addEventListener('click', () => window.kaddoChrome.openDialog())
backBtn.addEventListener('click', () => window.kaddoChrome.goToStart())

window.kaddoChrome.onState(render)
window.kaddoChrome.getState().then(render)
