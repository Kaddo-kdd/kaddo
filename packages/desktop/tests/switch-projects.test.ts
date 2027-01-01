import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

// WI-123 AC-09 / scenario E: switching projects must not mix data or keep the
// previous session, and each project must use its own SQLite database.
//
// The scenario starts the REAL reused Admin Server (node:sqlite) against two
// throwaway projects. Vite (vitest) cannot transform the node:sqlite import, so
// the work runs in a child Node process (tests/fixtures/switch-runner.cjs) and
// this test orchestrates and asserts on its JSON output.

const here = path.dirname(fileURLToPath(import.meta.url))
const runner = path.join(here, 'fixtures', 'switch-runner.cjs')

let root: string
let staticDir: string
let projA: string
let projB: string

function makeProject(parent: string, name: string): string {
  const dir = path.join(parent, name)
  fs.mkdirSync(path.join(dir, '.kaddo'), { recursive: true })
  fs.writeFileSync(
    path.join(dir, '.kaddo', 'config.yml'),
    `project:\n  name: ${name}\n  state: ai-assisted\n  structure: monorepo\n  language: en\nteam:\n  size: small\n`,
  )
  return dir
}

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-desktop-switch-'))
  staticDir = path.join(root, 'static')
  fs.mkdirSync(staticDir, { recursive: true })
  fs.writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><title>stub</title>')
  projA = makeProject(root, 'project-a')
  projB = makeProject(root, 'project-b')
})

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

describe('Desktop project switching (WI-123 AC-09)', () => {
  it('isolates data and sessions and stops cleanly between projects', () => {
    const raw = execFileSync(process.execPath, [runner, projA, projB, staticDir], {
      encoding: 'utf-8',
      timeout: 30000,
    })
    const r = JSON.parse(raw)

    expect(r.ok, r.error).toBe(true)
    // Project A: session minted, healthy, authenticated read works, own SQLite file.
    expect(r.cookieA).toMatch(/^kaddo-session=/)
    expect(r.healthA).toBe(200)
    expect(r.overviewA).toBe(200)
    expect(fs.existsSync(path.join(projA, '.kaddo', 'admin', 'admin.db'))).toBe(true)
    // Clean shutdown frees the port (AC-08).
    expect(r.afterStopARejects).toBe(true)

    // Project B: healthy, own SQLite file.
    expect(r.healthB).toBe(200)
    expect(fs.existsSync(path.join(projB, '.kaddo', 'admin', 'admin.db'))).toBe(true)
    // No session carry-over: A's cookie is rejected by B's fresh server.
    expect(r.crossOverStatus).toBe(401)
    // B mints its own valid session.
    expect(r.overviewB).toBe(200)
    expect(r.afterStopBRejects).toBe(true)
  }, 35000)
})
