import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  renderConsultativeReport, buildConsultativeReport, dimensionForCategory, ASSESSMENT_REPORT_DIMENSIONS,
} from '../src/core/audit-report-consultative.js'
import { writeAuditArtifacts } from '../src/core/audit-report.js'
import type { AuditRun, AuditFinding } from '../src/core/audit.js'

// WI-112 (EP-001/INI-003, AUD-AI-C6) — consultative report renderer. Pure/deterministic over a built run;
// honest coverage; dimension grouping; agent findings surfaced without promotion; no global grade.

function finding(over: Partial<AuditFinding> & Pick<AuditFinding, 'id' | 'category' | 'severity' | 'confidence'>): AuditFinding {
  return {
    title: `Finding ${over.id}`,
    description: 'desc',
    evidence: 'evidence here',
    provenance: over.source === 'agent' ? 'agent:audit-agent' : 'tool',
    recommendation: 'fix it',
    status: 'open',
    references: {},
    ...over,
  }
}

function run(over: Partial<AuditRun> = {}): AuditRun {
  return {
    id: 'AUD-001',
    createdAt: '2026-12-08T00:00:00Z',
    scope: { kind: 'project' },
    tools: [{ name: 'tsc', status: 'ok' }],
    status: 'partial',
    coverage: { complete: false, evaluated: ['types', 'dependencies', 'architecture', 'reliability-testing'], notEvaluated: ['security deep-scan (risk: no source)'] },
    findings: [],
    limitations: ['knowledge inventory incomplete'],
    projectState: 'legacy',
    ...over,
  }
}

const FINDINGS: AuditFinding[] = [
  finding({ id: 'AF-dep', category: 'dependency', severity: 'critical', confidence: 'confirmed', title: 'Vulnerable dep X' }),
  finding({ id: 'AF-type', category: 'types', severity: 'high', confidence: 'confirmed', title: 'TS2345 bad arg' }),
  finding({ id: 'AF-arch', category: 'architecture', severity: 'medium', confidence: 'inferred', source: 'agent', title: 'Layering smell' }),
  finding({ id: 'AF-sec', category: 'security', severity: 'high', confidence: 'likely', source: 'agent', title: 'Possible SSRF' }),
  finding({ id: 'AF-weird', category: 'totally-unknown-xyz', severity: 'low', confidence: 'confirmed', title: 'Odd thing' }),
]

describe('dimension mapping (WI-112)', () => {
  it('maps analyzer and agent categories deterministically; unknown → null', () => {
    expect(dimensionForCategory('dependency')).toBe('Dependencies')
    expect(dimensionForCategory('types')).toBe('Code Quality')
    expect(dimensionForCategory('lint')).toBe('Code Quality')
    expect(dimensionForCategory('architecture')).toBe('Architecture')
    expect(dimensionForCategory('security')).toBe('Security')
    expect(dimensionForCategory('reliability-testing')).toBe('Reliability & Testing')
    expect(dimensionForCategory('Legacy & Modernization')).toBe('Legacy & Modernization')
    expect(dimensionForCategory('knowledge-documentation')).toBe('Knowledge & Documentation')
    expect(dimensionForCategory('totally-unknown-xyz')).toBeNull()
  })
})

describe('renderConsultativeReport (WI-112)', () => {
  const report = renderConsultativeReport(run({ findings: FINDINGS }))

  it('is deterministic — same run renders byte-identical Markdown (AC-01)', () => {
    const a = renderConsultativeReport(run({ findings: FINDINGS }))
    const b = renderConsultativeReport(run({ findings: [...FINDINGS].reverse() }))
    expect(a).toBe(b)
  })

  it('has an Executive Summary with state, severity counts and honest coverage, no global grade (AC-02/AC-07)', () => {
    expect(report).toMatch(/## Executive Summary/)
    expect(report).toMatch(/\*\*Project state:\*\* legacy/)
    expect(report).toMatch(/\*\*By severity:\*\* critical 1, high 2, medium 1, low 1, info 0/)
    expect(report).toMatch(/coverage is incomplete; this is not a clean result/)
    // No arbitrary global grade / score / certification.
    expect(report).not.toMatch(/overall (score|grade|rating)/i)
    expect(report).not.toMatch(/\b(Grade|Score):/)
  })

  it('groups findings by dimension and distinguishes "not evaluated" from "evaluated, no findings" (AC-03/AC-05)', () => {
    expect(report).toMatch(/### Dependencies\n\n_Findings: 1/)
    expect(report).toMatch(/### Code Quality\n\n_Findings: 1/)
    expect(report).toMatch(/### Architecture\n\n_Findings: 1/)
    expect(report).toMatch(/### Security\n\n_Findings: 1/)
    // Maintainability has no findings and no coverage area → honestly not evaluated.
    expect(report).toMatch(/### Maintainability\n\n_Not evaluated\._/)
    // Reliability & Testing is in coverage.evaluated but has no findings → evaluated, no findings.
    expect(report).toMatch(/### Reliability & Testing\n\n_Evaluated — no findings in scope\._/)
    // Every declared dimension is present.
    for (const d of ASSESSMENT_REPORT_DIMENSIONS) expect(report).toContain(`### ${d}`)
  })

  it('places an unmapped category under an explicit Other/Uncategorized bucket, never dropped (AC-03)', () => {
    expect(report).toMatch(/### Other \/ Uncategorized/)
    expect(report).toMatch(/\(totally-unknown-xyz\) Odd thing \(AF-weird\)/)
  })

  it('surfaces agent findings with confidence, separating facts from inferences, without promotion (AC-04)', () => {
    // Confirmed facts section contains analyzer confirmed findings; inferences contain the agent ones.
    expect(report).toMatch(/## Facts \(confirmed findings\)/)
    expect(report).toMatch(/## Inferences/)
    // The agent SSRF finding stays `likely` (not promoted to confirmed).
    expect(report).toMatch(/Possible SSRF[\s\S]*?\*\*Confidence:\*\* likely/)
    expect(report).toMatch(/\*\*Provenance:\*\* agent:audit-agent/)
  })

  it('reports Risks from confirmed high/critical findings (AC-05)', () => {
    expect(report).toMatch(/## Risks/)
    expect(report).toMatch(/\[CRITICAL\] Vulnerable dep X \(AF-dep\) — Dependencies/)
    expect(report).toMatch(/\[HIGH\] TS2345 bad arg \(AF-type\) — Code Quality/)
    // A `likely` agent finding is NOT a confirmed risk.
    expect(report).not.toMatch(/Possible SSRF \(AF-sec\) —/)
  })

  it('claims Strengths only for evaluated areas with no findings, never for not-evaluated (AC-05)', () => {
    expect(report).toMatch(/## Strengths\n\n- Reliability & Testing: evaluated, no findings in scope\./)
    // Maintainability was not evaluated → never a strength.
    expect(report).not.toMatch(/- Maintainability: evaluated/)
  })

  it('marks a partial run as incomplete coverage and lists not-evaluated + limitations (AC-06)', () => {
    expect(report).toMatch(/## Not evaluated\n\n- security deep-scan \(risk: no source\)/)
    expect(report).toMatch(/## Assessment Limitations\n\n- Coverage is incomplete; this assessment is partial/)
    expect(report).toMatch(/- knowledge inventory incomplete/)
  })

  it('a completed run with full coverage shows no incomplete-coverage warning', () => {
    const clean = renderConsultativeReport(run({ status: 'completed', coverage: { complete: true, evaluated: ['types'], notEvaluated: [] }, limitations: [], findings: [FINDINGS[1]] }))
    expect(clean).not.toMatch(/coverage is incomplete/)
    expect(clean).toMatch(/## Assessment Limitations\n\n_None recorded\._/)
  })
})

describe('buildConsultativeReport (WI-112) — read-only IO wrapper', () => {
  it('reads a persisted run and renders its consultative report; latest when no id', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c6-'))
    try {
      writeAuditArtifacts(dir, run({ findings: FINDINGS }))
      const { run: r, report } = buildConsultativeReport(dir)
      expect(r.id).toBe('AUD-001')
      expect(report).toMatch(/# Consultative Technical Assessment — AUD-001/)
      expect(report).toMatch(/## Technical Assessment by Dimension/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('throws a clear error when there are no audits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c6-empty-'))
    try {
      expect(() => buildConsultativeReport(dir)).toThrow(/No audits found/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('Core barrel + compatibility (WI-112)', () => {
  it('exports the consultative renderer and keeps renderAuditReport available (AC-08)', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.renderConsultativeReport).toBe('function')
    expect(typeof core.buildConsultativeReport).toBe('function')
    expect(typeof core.dimensionForCategory).toBe('function')
    expect(typeof core.renderAuditReport).toBe('function')
  })
})
