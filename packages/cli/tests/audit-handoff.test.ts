import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  buildAuditHandoff,
  receiveAgentFindings,
  readAuditRun,
  type AgentFindingInput,
} from '../src/core.js'

// WI-110 (EP-001/INI-003, AUD-AI-C5) — Audit Agent Handoff via CLI & MCP. The outbound builder assembles a
// provider-agnostic handoff to start an AI-assisted audit (no LLM, no provider, no secrets/paths/code); the
// inbound receiver folds the agent's structured findings back into the shared Audit contract without ever
// promoting a finding to confirmed, keeping coverage honest.

let dir: string

function write(rel: string, content: string) {
  const file = path.join(dir, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

function fixtureRepo(state = 'legacy') {
  write('.kaddo/config.yml', `version: 1\nproject:\n  name: "demo"\n  state: ${state}\n  structure: monorepo\nteam:\n  size: indie\nmodules: []\n`)
  write('pnpm-workspace.yaml', 'packages:\n  - "packages/*"\n')
  write('pnpm-lock.yaml', 'lockfileVersion: 9\n')
  write('tsconfig.json', '{}')
  write('package.json', JSON.stringify({ name: 'root' }))
  write('packages/cli/package.json', JSON.stringify({ name: '@kaddo/cli' }))
  write('packages/admin/package.json', JSON.stringify({ name: '@kaddo/admin' }))
}

const validFinding: AgentFindingInput = {
  category: 'architecture',
  title: 'God module concentrates unrelated responsibilities',
  evidence: 'packages/cli/src/core.ts re-exports 40+ unrelated surfaces',
  recommendation: 'Split the barrel by domain',
  severity: 'medium',
  confidence: 'inferred',
}

beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-audit-handoff-')); fixtureRepo() })
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }) })

describe('buildAuditHandoff — outbound (WI-110)', () => {
  it('builds a deterministic, provider-agnostic handoff recommending the audit-agent and its skills (AC-01)', () => {
    const a = buildAuditHandoff(dir)
    const b = buildAuditHandoff(dir)
    expect(a.text).toBe(b.text) // deterministic for the same repo/scope
    expect(a.recommendedAgent).toBe('audit-agent')
    expect(a.recommendedSkills).toEqual([
      'architecture-assessment', 'code-quality-assessment', 'security-assessment',
      'reliability-testing-assessment', 'legacy-modernization-assessment',
    ])
    expect(a.projectName).toBe('demo')
    expect(a.projectState).toBe('legacy')
    // provider-agnostic, no LLM executed, bring-your-own environment
    expect(a.text).toMatch(/provider-agnostic/i)
    expect(a.text).toMatch(/does not execute an LLM/i)
  })

  it('declares scope and the assessment dimensions (AC-02)', () => {
    expect(buildAuditHandoff(dir).scope).toEqual({ kind: 'project' })
    expect(buildAuditHandoff(dir).text).toMatch(/Audit the whole project/)

    const scoped = buildAuditHandoff(dir, { module: ['cli'] })
    expect(scoped.scope).toEqual({ kind: 'module', modules: ['@kaddo/cli'] })
    expect(scoped.text).toMatch(/modules: @kaddo\/cli/)

    const paths = buildAuditHandoff(dir, { paths: ['packages/cli/src'] })
    expect(paths.scope).toEqual({ kind: 'paths', paths: ['packages/cli/src'] })

    const h = buildAuditHandoff(dir)
    for (const dim of ['Architecture', 'Code Quality', 'Security', 'Reliability & Testing', 'Legacy & Modernization']) {
      expect(h.text).toContain(dim)
    }
  })

  it('specifies the expected structured-finding shape compatible with AgentFindingInput (AC-03)', () => {
    const t = buildAuditHandoff(dir).text
    for (const field of ['`category`', '`title`', '`evidence`', '`recommendation`', '`severity`', '`confidence`', '`location`', '`limits`']) {
      expect(t).toContain(field)
    }
    expect(t).toMatch(/kaddo audit ingest/) // how to return results
  })

  it('contains no secrets, absolute paths or source code (AC-04)', () => {
    const t = buildAuditHandoff(dir).text
    expect(t).not.toContain(dir) // the absolute fixture path never leaks
    expect(t).not.toMatch(/[A-Za-z]:\\/) // no Windows absolute paths
    expect(t).not.toMatch(/\/(?:home|Users|tmp|var)\//) // no POSIX absolute paths
  })

  it('an unknown module throws, listing valid modules (never a silent downgrade)', () => {
    expect(() => buildAuditHandoff(dir, { module: ['nope'] })).toThrow(/Unknown module "nope"/)
  })
})

describe('receiveAgentFindings — inbound (WI-110)', () => {
  it('folds valid findings into the contract as agent/open, never promoting confidence (AC-07)', () => {
    const res = receiveAgentFindings(dir, {
      findings: [validFinding],
      notEvaluated: ['security'],
      createdAt: '2026-12-08T00:00:00Z',
      idFor: () => 'AUD-001',
    })
    expect(res.run.id).toBe('AUD-001')
    expect(res.run.findings).toHaveLength(1)
    const f = res.run.findings[0]
    expect(f.source).toBe('agent')
    expect(f.status).toBe('open') // never auto-confirmed
    expect(f.confidence).toBe('inferred') // preserved, not promoted
    // a reported coverage gap keeps the run honest (partial, never clean)
    expect(res.run.status).toBe('partial')
    expect(res.run.coverage.complete).toBe(false)
    expect(res.run.coverage.notEvaluated).toContain('security')
    // persisted + round-trips
    const persisted = readAuditRun(dir, 'AUD-001')
    expect(persisted?.findings[0].id).toBe(f.id)
  })

  it('surfaces invalid findings (skipped) and dedup collisions, never silently fusing (AC-07)', () => {
    const invalid = { category: 'security', title: 'no evidence', recommendation: 'x', severity: 'high', confidence: 'likely' } as AgentFindingInput
    const dup: AgentFindingInput = { ...validFinding } // identical → same stable id
    const res = receiveAgentFindings(dir, {
      findings: [validFinding, invalid, dup],
      createdAt: '2026-12-08T00:00:00Z',
      idFor: () => 'AUD-001',
    })
    expect(res.invalid).toHaveLength(1)
    expect(res.invalid[0].reason).toMatch(/evidence/)
    expect(res.run.findings).toHaveLength(1) // the duplicate was deduped
    expect(res.duplicates.length).toBeGreaterThanOrEqual(1)
  })

  it('merges against a prior run when asked, keeping the first occurrence (AC-07, open question c)', () => {
    receiveAgentFindings(dir, { findings: [validFinding], createdAt: 't', idFor: () => 'AUD-001' })
    const other: AgentFindingInput = { ...validFinding, title: 'Circular dependency between modules', fingerprint: 'circular-dep' }
    const merged = receiveAgentFindings(dir, {
      findings: [other],
      mergeWithRunId: 'AUD-001',
      createdAt: 't',
      idFor: () => 'AUD-002',
    })
    expect(merged.run.previousRunId).toBe('AUD-001')
    expect(merged.run.findings.length).toBe(2) // prior finding + the new one
  })

  it('throws when merging against a run that does not exist', () => {
    expect(() => receiveAgentFindings(dir, { findings: [validFinding], mergeWithRunId: 'AUD-999', createdAt: 't', idFor: () => 'AUD-001' }))
      .toThrow(/AUD-999 not found/)
  })

  it('rejects a non-array findings payload', () => {
    expect(() => receiveAgentFindings(dir, { findings: ({} as unknown) as AgentFindingInput[], createdAt: 't' }))
      .toThrow(/must be a JSON array/)
  })
})

describe('exports (WI-110)', () => {
  it('exposes the handoff surfaces from the Core barrel', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.buildAuditHandoff).toBe('function')
    expect(typeof core.receiveAgentFindings).toBe('function')
  })
})
