import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ConfigStore } from '../src/main/config-store.js'

// WI-123 AC-10 / §4.6: Desktop-local settings only (recent projects, window bounds),
// persisted in the user-data dir; never project knowledge.
describe('ConfigStore (WI-123 AC-10)', () => {
  let dir: string
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-desktop-cfg-'))
  })
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('starts empty when no config file exists', () => {
    const cfg = new ConfigStore(dir)
    expect(cfg.recentProjects).toEqual([])
    expect(cfg.lastProject).toBeNull()
    expect(cfg.getWindowBounds()).toBeNull()
  })

  it('remembers a project as most-recent and sets lastProject', () => {
    const cfg = new ConfigStore(dir)
    cfg.rememberProject('C:/a')
    cfg.rememberProject('C:/b')
    expect(cfg.recentProjects).toEqual(['C:/b', 'C:/a'])
    expect(cfg.lastProject).toBe('C:/b')
  })

  it('dedupes a re-opened project to the front', () => {
    const cfg = new ConfigStore(dir)
    cfg.rememberProject('C:/a')
    cfg.rememberProject('C:/b')
    cfg.rememberProject('C:/a')
    expect(cfg.recentProjects).toEqual(['C:/a', 'C:/b'])
  })

  it('caps recent projects at 10', () => {
    const cfg = new ConfigStore(dir)
    for (let i = 0; i < 15; i++) cfg.rememberProject('C:/p' + i)
    expect(cfg.recentProjects).toHaveLength(10)
    expect(cfg.recentProjects[0]).toBe('C:/p14')
  })

  it('persists across instances', () => {
    const a = new ConfigStore(dir)
    a.rememberProject('C:/keep')
    a.setWindowBounds({ x: 1, y: 2, width: 800, height: 600 })
    const b = new ConfigStore(dir)
    expect(b.lastProject).toBe('C:/keep')
    expect(b.getWindowBounds()).toEqual({ x: 1, y: 2, width: 800, height: 600 })
  })

  it('falls back to defaults on a corrupt config file', () => {
    fs.writeFileSync(path.join(dir, 'desktop-config.json'), '{ not json')
    const cfg = new ConfigStore(dir)
    expect(cfg.recentProjects).toEqual([])
    expect(cfg.lastProject).toBeNull()
  })
})
