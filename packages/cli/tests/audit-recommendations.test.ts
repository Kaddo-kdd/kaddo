import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  buildRemediationRecommendations, renderRemediationRecommendations, buildAuditRecommendations,
  priorityForSeverity, typeForConfidence,
} from '../src/core/audit-recommendations.js'
import { writeAuditArtifacts } from '../src/core/audit-report.js'
import type { AuditRun, AuditFinding } from '../src/core/audit.js'
import type { CorrelatedFinding, FindingCorrelation } from '../src/core/audit-correlation.js'

// WI-113 (EP-001/INI-003, AUD-AI-C7) — evidence-based remediation recommendations. Pure/deterministic over a
// built run: priority from severity, type from confidence (independent dimensions), evidence/provenance
// preserved, honest effort, traceability, and NO Planning mutation.

function finding(over: Partial<AuditFinding> & Pick<AuditFinding, 'id' | 'category' | 'severity' | 'confidence'>): AuditFinding {
  return {
    title: `Finding ${over.id}`, description: 'desc', evidence: `evidence for ${over.id}`,
    provenance: over.source === 'agent' ? 'agent:audit-agent' : 'tool',
    recommendation: `fix ${over.id}`, status: 'open', references: {}, ...over,
  }
}

function correlated(f: AuditFinding, corr: Partial<FindingCorrelation> = {}): CorrelatedFinding {
  return { ...f, correlation: { owners: [], risks: [], matchStrength: 'none', notes: [], confirmedWorkItems: [], ...corr } }
}

function run(over: Partial<AuditRun> = {}): AuditRun {
  return {
    id: 'AUD-001', createdAt: '2026-12-08T00:00:00Z', scope: { kind: 'project' },
    tools: [{ name: 'tsc', status: 'ok' }], status: 'partial',
    coverage: { complete: false, evaluated: ['types'], notEvaluated: ['security (no source)'] },
    findings: [], limitations: [], ...over,
  }
}

const FINDINGS: AuditFinding[] = [
  finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', title: 'Vulnerable dep', effort: 'S', technicalImpact: 'RCE path', references: { workItems: ['WI-900'] } }),
  finding({ id: 'AF-sec', category: 'security', severity: 'high', confidence: 'inferred', source: 'agent', title: 'Possible SSRF' }),
  finding({ id: 'AF-low', category: 'lint', severity: 'low', confidence: 'confirmed', title: 'Style nit' }),
]

describe('priority and type mapping (WI-113)', () => {
  it('priority derives from severity (independent of confidence)', () => {
    expect(['critical', 'high', 'medium', 'low', 'info'].map(priorityForSeverity as never)).toEqual(['P1', 'P2', 'P3', 'P4', 'P5'])
  })
  it('type derives from confidence: confirmed → implementation, else → investigation', () => {
    expect(typeForConfidence('confirmed')).toBe('implementation')
    expect(typeForConfidence('likely')).toBe('investigation')
    expect(typeForConfidence('inferred')).toBe('investigation')
  })
})

describe('buildRemediationRecommendations (WI-113)', () => {
  it('builds one recommendation per finding, ordered by priority then id, deterministically (AC-01/AC-06)', () => {
    const a = buildRemediationRecommendations(run({ findings: FINDINGS }))
    const b = buildRemediationRecommendations(run({ findings: [...FINDINGS].reverse() }))
    expect(a.recommendations.map((r) => r.findingId)).toEqual(['AF-crit', 'AF-sec', 'AF-low'])
    expect(a.recommendations.map((r) => r.priority)).toEqual(['P1', 'P2', 'P4'])
    expect(a).toEqual(b)
  })

  it('preserves evidence and provenance and traces back to the finding (AC-02)', () => {
    const { recommendations } = buildRemediationRecommendations(run({ findings: FINDINGS }))
    const crit = recommendations.find((r) => r.findingId === 'AF-crit')!
    expect(crit.evidence).toBe('evidence for AF-crit')
    expect(crit.provenance).toBe('tool')
    const sec = recommendations.find((r) => r.findingId === 'AF-sec')!
    expect(sec.provenance).toBe('agent:audit-agent')
  })

  it('types implementation vs investigation by confidence; an inference is never a confirmed fix (AC-03)', () => {
    const { recommendations } = buildRemediationRecommendations(run({ findings: FINDINGS }))
    expect(recommendations.find((r) => r.findingId === 'AF-crit')!.type).toBe('implementation')
    const sec = recommendations.find((r) => r.findingId === 'AF-sec')!
    expect(sec.type).toBe('investigation')
    expect(sec.riskOfNotActing).toMatch(/pending verification; confidence: inferred/)
  })

  it('priority is from severity with justification and never promotes confidence (AC-04)', () => {
    const { recommendations } = buildRemediationRecommendations(run({ findings: FINDINGS }))
    const sec = recommendations.find((r) => r.findingId === 'AF-sec')! // high severity, inferred
    expect(sec.priority).toBe('P2')
    expect(sec.confidence).toBe('inferred') // unchanged; priority did not promote it
    expect(sec.priorityRationale).toMatch(/P2 from severity high/)
  })

  it('reports effort only when estimable, never fabricated (AC-05)', () => {
    const { recommendations } = buildRemediationRecommendations(run({ findings: FINDINGS }))
    const crit = recommendations.find((r) => r.findingId === 'AF-crit')!
    expect(crit.effort).toBe('S')
    expect(crit.effortEstimated).toBe(true)
    expect(crit.impact).toBe('RCE path')
    const low = recommendations.find((r) => r.findingId === 'AF-low')!
    expect(low.effort).toBe('not estimated')
    expect(low.effortEstimated).toBe(false)
    expect(low.impact).toMatch(/specific impact not documented/)
  })

  it('distinguishes approved links from suggested work items, materializing nothing (AC-08)', () => {
    const findings = [correlated(FINDINGS[0], { confirmedWorkItems: ['WI-500'] })]
    const { recommendations } = buildRemediationRecommendations(run({ findings }), findings)
    expect(recommendations[0].confirmedWorkItems).toEqual(['WI-500'])
    expect(recommendations[0].suggestedWorkItems).toEqual(['WI-900']) // from references, not confirmed
  })
})

describe('renderRemediationRecommendations (WI-113)', () => {
  it('renders deterministic Markdown with no global grade', () => {
    const result = buildRemediationRecommendations(run({ findings: FINDINGS }))
    const md = renderRemediationRecommendations(result)
    expect(md).toBe(renderRemediationRecommendations(result))
    expect(md).toMatch(/# Remediation Recommendations — AUD-001/)
    expect(md).toMatch(/## \[P1\] Vulnerable dep \(implementation\)/)
    expect(md).toMatch(/coverage is incomplete; this is not a clean result/)
    expect(md).not.toMatch(/overall (score|grade|rating)/i)
  })

  it('handles an empty run honestly', () => {
    expect(renderRemediationRecommendations(buildRemediationRecommendations(run({ findings: [] })))).toMatch(/_No findings to turn into recommendations\._/)
  })
})

describe('buildAuditRecommendations (WI-113) — read-only IO wrapper', () => {
  it('reads a persisted run and builds recommendations; latest when no id', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c7-'))
    try {
      writeAuditArtifacts(dir, run({ findings: FINDINGS }))
      const result = buildAuditRecommendations(dir)
      expect(result.auditId).toBe('AUD-001')
      expect(result.recommendations).toHaveLength(3)
      expect(result.recommendations[0].priority).toBe('P1')
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('throws a clear error when there are no audits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c7-empty-'))
    try {
      expect(() => buildAuditRecommendations(dir)).toThrow(/No audits found/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('Core barrel (WI-113)', () => {
  it('exports the recommendations builder and helpers', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.buildRemediationRecommendations).toBe('function')
    expect(typeof core.buildAuditRecommendations).toBe('function')
    expect(typeof core.renderRemediationRecommendations).toBe('function')
    expect(typeof core.priorityForSeverity).toBe('function')
    expect(typeof core.typeForConfidence).toBe('function')
  })
})
