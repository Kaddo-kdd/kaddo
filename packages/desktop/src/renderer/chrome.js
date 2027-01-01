'use strict'
/* In-app top bar. Talks only through the window.kaddoChrome bridge. */

const nameEl = document.getElementById('name')
const recentBtn = document.getElementById('recent')
const recentMenu = document.getElementById('recentMenu')
const openBtn = document.getElementById('open')
const backBtn = document.getElementById('back')

let recentProjects = []

function render(state) {
  if (!state || !state.ok) return
  const proj = state.project
  nameEl.textContent = proj ? proj.name : 'No project open'
  nameEl.title = proj ? proj.path : ''
  recentProjects = state.recentProjects || []
  recentBtn.disabled = recentProjects.length === 0
  closeMenu()
}

function closeMenu() {
  recentMenu.hidden = true
  recentMenu.innerHTML = ''
}

function openMenu() {
  recentMenu.innerHTML = ''
  if (!recentProjects.length) {
    const li = document.createElement('li')
    li.className = 'm-empty'
    li.textContent = 'No recent projects'
    recentMenu.appendChild(li)
  } else {
    for (const p of recentProjects) {
      const li = document.createElement('li')
      const btn = document.createElement('button')
      const name = document.createElement('span')
      name.className = 'm-name'
      name.textContent = p.name
      const path = document.createElement('span')
      path.className = 'm-path'
      path.textContent = p.path
      btn.append(name, path)
      btn.addEventListener('click', async () => {
        closeMenu()
        await window.kaddoChrome.openPath(p.path)
      })
      li.appendChild(btn)
      recentMenu.appendChild(li)
    }
  }
  recentMenu.hidden = false
}

recentBtn.addEventListener('click', (e) => {
  e.stopPropagation()
  if (recentMenu.hidden) openMenu()
  else closeMenu()
})
document.addEventListener('click', closeMenu)
openBtn.addEventListener('click', () => window.kaddoChrome.openDialog())
backBtn.addEventListener('click', () => window.kaddoChrome.goToStart())

window.kaddoChrome.onState(render)
window.kaddoChrome.getState().then(render)
