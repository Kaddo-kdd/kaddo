import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createAdminServer } from '../src/server.js'
import type { AdminStorage } from '../src/storage/admin-storage.js'

// WI-118 — GET /api/v1/admin/modules/:id returns a module's structured fields plus its context/
// architecture docs (module-context.md, current-state.md, codebase.md), reusing core readers.
// Only knowledge docs are exposed; an unknown id → 404.

function storage(): AdminStorage { const sessions = new Map<string, any>(); return { initialize: async () => {}, close: async () => {}, sessions: { create: (v: any) => sessions.set(v.id, v), findById: (id: string) => sessions.get(id), deleteById: () => {}, deleteExpired: () => {} }, preferences: { get: () => undefined, set: () => {}, delete: () => {}, all: () => [] }, cache: { get: () => undefined, set: () => {}, delete: () => {}, clear: () => {} } } }

describe('Admin module detail read API (WI-118)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-module-detail-'))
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
      '    mainTechnology: TypeScript',
      '    capabilities: [scraping, parsing]',
      '    code: [src/index.ts]',
      '  - id: mod-missing',
      '    name: Module Missing',
      '    repoPath: mod-missing',
      '',
    ].join('\n'))

    // Configured module (role module) with the three context/architecture docs.
    fs.mkdirSync(path.join(dir, 'mod-ok', '.kaddo'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'mod-ok', '.kaddo', 'config.yml'), 'project:\n  name: mod-ok\n  role: module\n  language: en\n')
    fs.mkdirSync(path.join(dir, 'mod-ok', 'knowledge', 'tech', 'module'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'mod-ok', 'knowledge', 'tech', 'module', 'module-context.md'), '# Module context\n\nThis module scrapes offers.')
    fs.writeFileSync(path.join(dir, 'mod-ok', 'knowledge', 'tech', 'current-state.md'), '# Current state\n\nStable.')
    fs.writeFileSync(path.join(dir, 'mod-ok', 'knowledge', 'tech', 'codebase.md'), '# Codebase\n\nNode service.')
    // Artifact coverage lives in the CORE repo under knowledge/tech/modules/<id>/.
    fs.mkdirSync(path.join(dir, 'knowledge', 'tech', 'modules', 'mod-ok'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'knowledge', 'tech', 'modules', 'mod-ok', 'stack.md'), 'stack')

    // Mapped module with no Kaddo config and no docs.
    fs.mkdirSync(path.join(dir, 'mod-missing'), { recursive: true })

    fs.mkdirSync(path.join(dir, 'static')); fs.writeFileSync(path.join(dir, 'static', 'index.html'), 'Admin')
    app = (await createAdminServer({ projectDir: dir, storage: storage(), staticDir: path.join(dir, 'static') })).app
    cookie = String((await app.inject({ method: 'GET', url: '/api/v1/admin/session' })).headers['set-cookie']).split(';')[0]
  })
  afterAll(async () => { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) })

  it('requires a session', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/v1/admin/modules/mod-ok' })).statusCode).toBe(401)
  })

  it('returns structured fields + context/architecture docs for a configured module', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/admin/modules/mod-ok', headers: { cookie } })
    expect(res.statusCode).toBe(200)
    const d = res.json()
    expect(d).toMatchObject({
      id: 'mod-ok', name: 'Module OK', repoPath: 'mod-ok', role: 'module', available: true,
      status: 'configured', mainTechnology: 'TypeScript',
      capabilities: ['scraping', 'parsing'], code: ['src/index.ts'],
    })
    expect(d.artifacts).toContain('stack')
    expect(d.context.moduleContext.content).toContain('scrapes offers')
    expect(d.context.moduleContext.path).toBe('mod-ok/knowledge/tech/module/module-context.md')
    expect(d.context.currentState.content).toContain('Stable')
    expect(d.context.codebase.content).toContain('Node service')
    expect(d.warnings).toEqual([])
  })

  it('returns null doc content + a warning for an unconfigured module', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/admin/modules/mod-missing', headers: { cookie } })
    expect(res.statusCode).toBe(200)
    const d = res.json()
    expect(d).toMatchObject({ id: 'mod-missing', available: false, status: 'not_configured' })
    expect(d.context.moduleContext.content).toBeNull()
    expect(d.context.currentState.content).toBeNull()
    expect(d.context.codebase.content).toBeNull()
    expect(d.warnings.length).toBeGreaterThan(0)
  })

  it('returns 404 for an unknown module id', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/admin/modules/does-not-exist', headers: { cookie } })
    expect(res.statusCode).toBe(404)
    expect(res.json().error.code).toBe('MODULE_NOT_FOUND')
  })
})
