import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
// menu.js is CJS and only requires node:path, so it loads fine under vitest.
const { buildMenuTemplate } = require('../src/main/menu.js') as {
  buildMenuTemplate: (opts?: any) => any[]
}

function find(template: any[], label: string) {
  return template.find((m) => m.label === label)
}
function item(submenu: any[], label: string) {
  return submenu.find((i: any) => i.label === label)
}

describe('application menu template (WI-123 AC-09 navigation)', () => {
  it('always offers a way to open a project and return to start', () => {
    const t = buildMenuTemplate({ hasProject: false, recentProjects: [] })
    const project = find(t, 'Project')
    expect(project).toBeTruthy()
    const open = item(project.submenu, 'Open Project…')
    const back = item(project.submenu, 'Back to Start')
    expect(open.accelerator).toBe('CmdOrCtrl+O')
    expect(back.accelerator).toBe('CmdOrCtrl+Shift+W')
    // With no project open, "Back to Start" is disabled.
    expect(back.enabled).toBe(false)
  })

  it('enables "Back to Start" once a project is open', () => {
    const t = buildMenuTemplate({ hasProject: true, recentProjects: [] })
    const back = item(find(t, 'Project').submenu, 'Back to Start')
    expect(back.enabled).toBe(true)
  })

  it('wires handlers and lists recent projects', () => {
    const handlers = { openDialog: vi.fn(), goToStart: vi.fn(), openRecent: vi.fn() }
    const t = buildMenuTemplate({
      hasProject: true,
      recentProjects: ['/a/alpha', '/b/beta'],
      handlers,
    })
    const project = find(t, 'Project').submenu
    item(project, 'Open Project…').click()
    item(project, 'Back to Start').click()
    expect(handlers.openDialog).toHaveBeenCalledOnce()
    expect(handlers.goToStart).toHaveBeenCalledOnce()

    const recent = item(project, 'Open Recent').submenu
    expect(recent).toHaveLength(2)
    expect(recent[0].label).toContain('alpha')
    recent[1].click()
    expect(handlers.openRecent).toHaveBeenCalledWith('/b/beta')
  })

  it('shows a disabled placeholder when there are no recent projects', () => {
    const t = buildMenuTemplate({ hasProject: false, recentProjects: [] })
    const recent = item(find(t, 'Project').submenu, 'Open Recent').submenu
    expect(recent).toHaveLength(1)
    expect(recent[0].enabled).toBe(false)
  })
})
