import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  runDoctorChecks,
  DOCTOR_CHECKS,
  type DoctorCheck,
} from '../src/core/doctor.js'
import { KADDO_MANAGED_BEGIN } from '../src/core/gitignore.js'

let dir: string

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-doctor-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

function gitignore(): string {
  return fs.readFileSync(path.join(dir, '.gitignore'), 'utf8')
}

describe('kaddo doctor — gitignore-convention check (WI-121)', () => {
  it('registers the gitignore-convention check', () => {
    expect(DOCTOR_CHECKS.map((c) => c.id)).toContain('gitignore-convention')
  })

  it('detects needs-fix when .gitignore ignores .kaddo wholesale, then fix writes the allowlist block', () => {
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n.kaddo/\n')

    const before = runDoctorChecks(dir)
    expect(before.healthy).toBe(false)
    expect(before.results[0].finding.status).toBe('needs-fix')
    // Read-only: file untouched.
    expect(gitignore()).toContain('.kaddo/\n')
    expect(gitignore()).not.toContain(KADDO_MANAGED_BEGIN)

    const fixed = runDoctorChecks(dir, { fix: true })
    expect(fixed.healthy).toBe(true)
    expect(fixed.results[0].finding.status).toBe('ok')
    expect(fixed.results[0].fix?.changed).toBe(true)
    expect(gitignore()).toContain(KADDO_MANAGED_BEGIN)
    expect(gitignore()).toContain('!.kaddo/config.yml')
    // Prior unrelated content preserved.
    expect(gitignore()).toContain('node_modules/')
  })

  it('is idempotent: a second --fix run reports no change and stays healthy', () => {
    fs.writeFileSync(path.join(dir, '.gitignore'), '.kaddo/\n')
    runDoctorChecks(dir, { fix: true })
    const after = gitignore()

    const second = runDoctorChecks(dir, { fix: true })
    expect(second.healthy).toBe(true)
    // Already healthy → nothing to fix, no fix result attached, file unchanged.
    expect(second.results[0].finding.status).toBe('ok')
    expect(second.results[0].fix).toBeUndefined()
    expect(gitignore()).toEqual(after)
  })

  it('reports healthy and read-only when the convention already holds', () => {
    // Apply once to reach the canonical state.
    fs.writeFileSync(path.join(dir, '.gitignore'), '')
    runDoctorChecks(dir, { fix: true })
    const canonical = gitignore()

    const check = runDoctorChecks(dir)
    expect(check.healthy).toBe(true)
    expect(check.results[0].finding.status).toBe('ok')
    expect(check.results[0].fix).toBeUndefined()
    expect(gitignore()).toEqual(canonical)
  })

  it('runDoctorChecks walks every registered check', () => {
    const calls: string[] = []
    const probe: DoctorCheck = {
      id: 'probe',
      title: 'probe',
      detect() { calls.push('detect'); return { status: 'ok', detail: 'ok' } },
      fix() { return { changed: false, detail: 'noop' } },
    }
    DOCTOR_CHECKS.push(probe)
    try {
      const res = runDoctorChecks(dir, { fix: true })
      expect(res.results.map((r) => r.id)).toContain('probe')
      expect(calls).toContain('detect')
    } finally {
      DOCTOR_CHECKS.pop()
    }
  })
})
