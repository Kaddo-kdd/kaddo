import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  baselineExpectationsForState, baselineUnknowns, baselineCoverage,
} from '../src/core/audit-baseline.js'
import { runAudit } from '../src/core/audit-orchestrator.js'
import { executeAudit } from '../src/core/audit-execution.js'
import type { ProjectDiscovery } from '../src/core/discovery.js'

// WI-109 (EP-001/INI-003, AUD-AI-C3) — state-aware baseline audit: a first audit must run on a bare
// project (no ADRs/Initiatives/Work Items), adapt to project state, and record knowledge gaps as honest
// unknowns/risks (coverage.notEvaluated / limitations), never a clean result and never a blocker.

function discovery(over: Partial<ProjectDiscovery> = {}): ProjectDiscovery {
  return {
    root: '/x', createdAt: 't',
    stack: { language: 'typescript', packageManager: 'pnpm', workspace: false },
    modules: [], dependencies: { '.': { dependencies: [], devDependencies: [] } },
    configs: { typescript: true, lint: false, test: false, ci: false },
    knowledge: [],
    limitations: [],
    ...over,
  }
}

describe('baseline expectations by state (WI-109)', () => {
  it('new is aspirational (no evidence required); pre-ai/legacy require evidence', () => {
    expect(baselineExpectationsForState('new').requiresEvidence).toBe(false)
    expect(baselineExpectationsForState('pre-ai').requiresEvidence).toBe(true)
    expect(baselineExpectationsForState('legacy').requiresEvidence).toBe(true)
  })

  it('legacy emphasizes criticality and change risk; new emphasizes areas to define (AC-06)', () => {
    expect(baselineExpectationsForState('legacy').emphasis).toEqual(expect.arrayContaining(['criticality', 'change risk']))
    expect(baselineExpectationsForState('new').emphasis).toEqual(expect.arrayContaining(['areas to define']))
  })

  it('an unknown state falls back to the pre-ai baseline', () => {
    expect(baselineExpectationsForState('weird' as never).state).toBe('pre-ai')
  })
})

describe('baseline unknowns (WI-109)', () => {
  it('a bare project reports every knowledge/test/ci gap as an unknown or risk (AC-03)', () => {
    const u = baselineUnknowns({ state: 'pre-ai', discovery: discovery() })
    expect(u.map((x) => x.area).sort()).toEqual(['architecture', 'capabilities', 'ci', 'decisions', 'tests', 'work-items'])
  })

  it('for `new`, every gap is an aspirational unknown (never a risk)', () => {
    const u = baselineUnknowns({ state: 'new', discovery: discovery() })
    expect(u.every((x) => x.kind === 'unknown')).toBe(true)
  })

  it('for `legacy`, missing tests/ci/decisions are risks (AC-06)', () => {
    const u = baselineUnknowns({ state: 'legacy', discovery: discovery() })
    const kind = (area: string) => u.find((x) => x.area === area)?.kind
    expect(kind('tests')).toBe('risk')
    expect(kind('ci')).toBe('risk')
    expect(kind('decisions')).toBe('risk')
    // Documentation gaps stay unknowns even in legacy.
    expect(kind('capabilities')).toBe('unknown')
  })

  it('only reports real absences — present knowledge/config close the gap (no invention)', () => {
    const d = discovery({
      configs: { typescript: true, lint: true, test: true, ci: true },
      knowledge: [
        { type: 'capability', id: 'CAP-1', path: 'knowledge/product/capabilities.md', layer: 'product' },
        { type: 'feature', id: 'WI-1', path: 'knowledge/delivery/work-items/ready/WI-1.md', layer: 'delivery' },
      ],
    })
    const areas = baselineUnknowns({ state: 'pre-ai', discovery: d }).map((x) => x.area).sort()
    expect(areas).toEqual(['architecture', 'decisions'])
  })

  it('baselineCoverage maps unknowns to honest notEvaluated + limitations strings', () => {
    const cov = baselineCoverage(baselineUnknowns({ state: 'pre-ai', discovery: discovery() }))
    expect(cov.notEvaluated.length).toBe(6)
    expect(cov.limitations.some((l) => l.startsWith('[baseline '))).toBe(true)
  })
})

describe('baseline integration into a run (WI-109)', () => {
  it('seeds baseline gaps into coverage and carries project state → partial run, never completed (AC-04/AC-05)', async () => {
    const cov = baselineCoverage(baselineUnknowns({ state: 'legacy', discovery: discovery() }))
    const run = await runAudit({
      id: 'AUD-001', createdAt: 't', scope: { kind: 'project' },
      analyzers: [], context: { dir: '/x', scope: { kind: 'project' } },
      notEvaluated: cov.notEvaluated, limitations: cov.limitations, projectState: 'legacy',
    })
    expect(run.status).toBe('partial')
    expect(run.coverage.complete).toBe(false)
    expect(run.projectState).toBe('legacy')
    expect(run.coverage.notEvaluated.some((a) => a.startsWith('tests'))).toBe(true)
  })
})

describe('executeAudit on a bare project (WI-109)', () => {
  let dir: string
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-baseline-'))
    fs.mkdirSync(path.join(dir, '.kaddo'), { recursive: true })
    fs.writeFileSync(path.join(dir, '.kaddo', 'config.yml'),
      'version: 1\nproject:\n  name: "demo"\n  state: legacy\n  structure: monorepo\nteam:\n  size: indie\nmodules: []\n')
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'demo' }))
  })
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }) })

  it('runs a first audit with no ADRs/Initiatives/Work Items, honest and state-aware (AC-01/AC-02/AC-03/AC-05)', async () => {
    const run = async () => ({ stdout: '{}', stderr: '', exitCode: 0 })
    const { run: auditRun, report } = await executeAudit(dir, {}, { run, createdAt: 't', packageManager: 'pnpm' })
    expect(auditRun.projectState).toBe('legacy')
    expect(auditRun.status).toBe('partial')
    expect(auditRun.coverage.complete).toBe(false)
    // Knowledge gaps recorded, never silently omitted.
    expect(auditRun.coverage.notEvaluated.some((a) => a.startsWith('work-items'))).toBe(true)
    expect(auditRun.limitations.some((l) => l.includes('No Work Items'))).toBe(true)
    expect(report).toContain('**Project state:** legacy')
  })
})

describe('exports (WI-109)', () => {
  it('exposes the baseline helpers from the Core barrel', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.baselineExpectationsForState).toBe('function')
    expect(typeof core.baselineUnknowns).toBe('function')
    expect(typeof core.baselineCoverage).toBe('function')
  })
})
