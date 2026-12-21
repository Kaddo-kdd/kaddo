import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createAdminServer } from '../src/server.js'
import type { AdminStorage } from '../src/storage/admin-storage.js'

// WI-117 — Admin showed every mapped multirepo module as `Unavailable` because getModules read
// properties absent from core's MappedModuleWithCoverage (role/path/available). The fix derives them
// from the real on-disk inspection (detectModuleStatus), so a configured `role: module` repo is available.

function storage(): AdminStorage { const sessions = new Map<string, any>(); return { initialize: async () => {}, close: async () => {}, sessions: { create: (v: any) => sessions.set(v.id, v), findById: (id: string) => sessions.get(id), deleteById: () => {}, deleteExpired: () => {} }, preferences: { get: () => undefined, set: () => {}, delete: () => {}, all: () => [] }, cache: { get: () => undefined, set: () => {}, delete: () => {}, clear: () => {} } } }

describe('Admin modules read API (WI-117)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-modules-api-'))
  let app: Awaited<ReturnType<typeof createAdminServer>>['app']; let cookie = ''
  beforeAll(async () => {
    fs.mkdirSync(path.join(dir, '.kaddo'), { recursive: true })
    fs.writeFileSync(path.join(dir, '.kaddo', 'config.yml'), 'project:\n  name: core\n  state: ai-assisted\n  structure: multirepo\n  role: core\n  language: en\nteam:\n  size: small\n')
    fs.writeFileSync(path.join(dir, '.kaddo', 'modules.yml'), [
      'modules:',
      '  - id: mod-ok',
      '    name: Module OK',
      '    repoPath: mod-ok',
      '    type: service',
      '  - id: mod-missing',
      '    name: Module Missing',
      '    repoPath: mod-missing',
      '    type: service',
      '',
    ].join('\n'))
    // A properly configured module repo (role: module) → should be available.
    fs.mkdirSync(path.join(dir, 'mod-ok', '.kaddo'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'mod-ok', '.kaddo', 'config.yml'), 'project:\n  name: mod-ok\n  role: module\n  language: en\n')
    // A mapped module with no Kaddo config on disk → should be unavailable.
    fs.mkdirSync(path.join(dir, 'mod-missing'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'static')); fs.writeFileSync(path.join(dir, 'static', 'index.html'), 'Admin')
    app = (await createAdminServer({ projectDir: dir, storage: storage(), staticDir: path.join(dir, 'static') })).app
    cookie = String((await app.inject({ method: 'GET', url: '/api/v1/admin/session' })).headers['set-cookie']).split(';')[0]
  })
  afterAll(async () => { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) })

  it('requires a session', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/v1/admin/modules' })).statusCode).toBe(401)
  })

  it('reports a configured role:module repo as available (not Unavailable)', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/admin/modules', headers: { cookie } })
    expect(res.statusCode).toBe(200)
    const mods = res.json().modules as Array<{ id: string; role: string; path?: string; available: boolean }>
    const ok = mods.find((m) => m.id === 'mod-ok')!
    expect(ok).toMatchObject({ role: 'module', path: 'mod-ok', available: true })
    // Contract types are real values, not undefined (ModuleSummarySchema: role string, available boolean).
    expect(typeof ok.role).toBe('string')
    expect(typeof ok.available).toBe('boolean')
    expect(typeof ok.path).toBe('string')
  })

  it('reports an unconfigured mapped module as unavailable', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/admin/modules', headers: { cookie } })
    const missing = (res.json().modules as Array<{ id: string; available: boolean; path?: string }>).find((m) => m.id === 'mod-missing')!
    expect(missing).toMatchObject({ available: false, path: 'mod-missing' })
  })
})
