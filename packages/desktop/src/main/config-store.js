'use strict'
const fs = require('node:fs')
const path = require('node:path')

/**
 * Desktop-local settings persisted in the OS user-data directory (WI-123 §4.6):
 * last project, recent projects, window bounds, Desktop version. This NEVER
 * holds project knowledge — that stays inside each project's own storage.
 */
class ConfigStore {
  /** @param {string} userDataDir Electron app.getPath('userData') */
  constructor(userDataDir) {
    this.file = path.join(userDataDir, 'desktop-config.json')
    this.data = this._load()
  }

  _load() {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf-8'))
    } catch {
      return { recentProjects: [], window: null, lastProject: null, version: 1 }
    }
  }

  _save() {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true })
      fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2), 'utf-8')
    } catch {
      /* best-effort; a failure to persist prefs must never crash the app */
    }
  }

  get lastProject() {
    return this.data.lastProject || null
  }

  get recentProjects() {
    return Array.isArray(this.data.recentProjects) ? this.data.recentProjects : []
  }

  /** Record a freshly opened project as most-recent (deduped, capped). */
  rememberProject(dir) {
    const recents = this.recentProjects.filter((p) => p !== dir)
    recents.unshift(dir)
    this.data.recentProjects = recents.slice(0, 10)
    this.data.lastProject = dir
    this._save()
  }

  getWindowBounds() {
    return this.data.window || null
  }

  setWindowBounds(bounds) {
    this.data.window = bounds
    this._save()
  }
}

module.exports = { ConfigStore }
