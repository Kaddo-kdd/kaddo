import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  buildPlanningProposal, renderPlanningProposal, buildAuditPlanningProposal,
} from '../src/core/audit-planning-proposal.js'
import { buildRemediationRecommendations } from '../src/core/audit-recommendations.js'
import { writeAuditArtifacts } from '../src/core/audit-report.js'
import type { AuditRun, AuditFinding } from '../src/core/audit.js'
import type { CorrelatedFinding, FindingCorrelation } from '../src/core/audit-correlation.js'

// WI-114 (EP-001/INI-003, AUD-AI-C8) — Progressive Planning Integration. Pure/deterministic bridge from the
// AUD-AI-C7 recommendations to Planning: 3 dispositions, reviewable candidate payloads, proposed (never
// applied) associations, and a canonical handoff. NEVER creates/modifies a canonical Planning artifact.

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
  finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', title: 'Vulnerable dep', effort: 'S', technicalImpact: 'RCE path' }),
  finding({ id: 'AF-sec', category: 'security', severity: 'high', confidence: 'inferred', source: 'agent', title: 'Possible SSRF' }),
  finding({ id: 'AF-low', category: 'lint', severity: 'low', confidence: 'confirmed', title: 'Style nit' }),
]

function proposalFrom(findings: (AuditFinding | CorrelatedFinding)[], correlatedFindings?: CorrelatedFinding[], opts = {}) {
  const recs = buildRemediationRecommendations(run({ findings }), correlatedFindings)
  return buildPlanningProposal(recs, opts)
}

describe('buildPlanningProposal — dispositions (WI-114)', () => {
  it('classifies new-candidate when there is no prior work (AC-02/AC-03)', () => {
    const p = proposalFrom(FINDINGS)
    const crit = p.entries.find((e) => e.findingId === 'AF-crit')!
    expect(crit.disposition).toBe('new-candidate')
    expect(crit.candidate).toBeDefined()
    expect(crit.candidate!.sourceSignals).toEqual(['AUD-001', 'AF-crit'])
    expect(crit.candidate!.type).toBe('bugfix') // implementation → bugfix
    expect(crit.candidate!.notes).toMatch(/Evidence: evidence for AF-crit/)
  })

  it('classifies link-existing when the finding suggests existing Work Items (AC-04)', () => {
    const f = finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', references: { workItems: ['WI-900'] } })
    const p = proposalFrom([f])
    const e = p.entries[0]
    expect(e.disposition).toBe('link-existing')
    expect(e.candidate).toBeUndefined()
    expect(e.suggestedWorkItems).toEqual(['WI-900'])
    expect(e.handoff).toContain('kaddo audit link AUD-001 AF-crit WI-900 --yes')
  })

  it('classifies already-linked when approved links exist, proposing no action (AC-02)', () => {
    const findings = [correlated(FINDINGS[0], { confirmedWorkItems: ['WI-500'] })]
    const p = proposalFrom(findings, findings)
    const e = p.entries[0]
    expect(e.disposition).toBe('already-linked')
    expect(e.confirmedWorkItems).toEqual(['WI-500'])
    expect(e.candidate).toBeUndefined()
    expect(e.handoff).toEqual([])
  })
})

describe('buildPlanningProposal — closed Work Item filtering (WI-116)', () => {
  it('drops a closed suggested Work Item and does not offer it as a link target', () => {
    const f = finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', references: { workItems: ['WI-900', 'WI-800'] } })
    const p = proposalFrom([f], undefined, { closedWorkItems: new Set(['WI-800']) })
    const e = p.entries[0]
    expect(e.disposition).toBe('link-existing')
    expect(e.suggestedWorkItems).toEqual(['WI-900']) // WI-800 (closed) filtered out
    expect(e.handoff).toEqual(['kaddo audit link AUD-001 AF-crit WI-900 --yes'])
    expect(e.handoff.join(' ')).not.toMatch(/WI-800/)
  })

  it('becomes a new-candidate when every suggested Work Item is closed', () => {
    const f = finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', references: { workItems: ['WI-800'] } })
    const p = proposalFrom([f], undefined, { closedWorkItems: new Set(['WI-800']) })
    const e = p.entries[0]
    expect(e.disposition).toBe('new-candidate')
    expect(e.suggestedWorkItems).toEqual([])
    expect(e.candidate).toBeDefined()
    expect(e.handoff.join(' ')).not.toMatch(/audit link/)
  })

  it('without a closedWorkItems set, suggestions are unchanged (backward compatible)', () => {
    const f = finding({ id: 'AF-crit', category: 'dependency', severity: 'critical', confidence: 'confirmed', references: { workItems: ['WI-800'] } })
    const e = proposalFrom([f]).entries[0]
    expect(e.disposition).toBe('link-existing')
    expect(e.suggestedWorkItems).toEqual(['WI-800'])
  })
})

describe('buildPlanningProposal — honesty and inheritance (WI-114)', () => {
  it('inherits type and priority from C7; an investigation proposes a spike, never a confirmed fix (AC-05)', () => {
    const p = proposalFrom(FINDINGS)
    const sec = p.entries.find((e) => e.findingId === 'AF-sec')! // high severity, inferred
    expect(sec.type).toBe('investigation')
    expect(sec.priority).toBe('P2')
    expect(sec.confidence).toBe('inferred') // never promoted
    expect(sec.candidate!.type).toBe('spike')
    expect(sec.candidate!.expectedValue).toMatch(/Investigar antes de actuar/)
  })

  it('preserves evidence and provenance with traceability to the findingId (AC-03)', () => {
    const p = proposalFrom(FINDINGS)
    const sec = p.entries.find((e) => e.findingId === 'AF-sec')!
    expect(sec.evidence).toBe('evidence for AF-sec')
    expect(sec.provenance).toBe('agent:audit-agent')
  })

  it('orders deterministically by priority then findingId, byte-identical (AC-07)', () => {
    const a = proposalFrom(FINDINGS)
    const b = proposalFrom([...FINDINGS].reverse())
    expect(a.entries.map((e) => e.findingId)).toEqual(['AF-crit', 'AF-sec', 'AF-low'])
    expect(a).toEqual(b)
    expect(renderPlanningProposal(a)).toBe(renderPlanningProposal(b))
  })
})

describe('buildPlanningProposal — proposed association, never applied (WI-114)', () => {
  it('marks the target Initiative/Epic as unassigned by default (AC-06)', () => {
    const p = proposalFrom(FINDINGS)
    expect(p.targetInitiative).toBeNull()
    expect(p.entries[0].targetInitiative).toBeNull()
    expect(p.entries[0].handoff).toContain('kaddo initiative materialize <initiative-id> <candidate-id>')
  })

  it('threads a proposed target Initiative into the handoff without writing it (AC-06)', () => {
    const p = proposalFrom(FINDINGS, undefined, { targetInitiative: 'INI-003' })
    expect(p.targetInitiative).toBe('INI-003')
    const crit = p.entries.find((e) => e.findingId === 'AF-crit')!
    expect(crit.targetInitiative).toBe('INI-003')
    expect(crit.handoff).toContain('kaddo initiative materialize INI-003 <candidate-id>')
  })
})

describe('renderPlanningProposal (WI-114)', () => {
  it('renders a proposal-only notice, dispositions and incomplete-coverage warning, no global grade', () => {
    const md = renderPlanningProposal(proposalFrom(FINDINGS))
    expect(md).toMatch(/# Planning Integration Proposal — AUD-001/)
    expect(md).toMatch(/no canonical Planning artifact is created or modified/)
    expect(md).toMatch(/## \[P1\] Vulnerable dep — New Work Item Candidate/)
    expect(md).toMatch(/coverage is incomplete; this is not a clean result/)
    expect(md).not.toMatch(/overall (score|grade|rating)/i)
  })

  it('handles an empty run honestly', () => {
    expect(renderPlanningProposal(proposalFrom([]))).toMatch(/_No recommendations to turn into Planning proposals\._/)
  })
})

describe('buildAuditPlanningProposal (WI-114) — read-only IO wrapper', () => {
  it('reads a persisted run, builds the proposal, and does not mutate Planning (AC-01/AC-08)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c8-'))
    try {
      writeAuditArtifacts(dir, run({ findings: FINDINGS }))
      const before = fs.readdirSync(dir)
      const p = buildAuditPlanningProposal(dir, undefined, { targetInitiative: 'INI-003' })
      expect(p.auditId).toBe('AUD-001')
      expect(p.entries).toHaveLength(3)
      expect(p.entries[0].priority).toBe('P1')
      // No new Planning artifacts written by the read-only builder.
      expect(fs.readdirSync(dir)).toEqual(before)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('throws a clear error when there are no audits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-c8-empty-'))
    try {
      expect(() => buildAuditPlanningProposal(dir)).toThrow(/No audits found/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('Core barrel (WI-114)', () => {
  it('exports the planning proposal builder and helpers', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.buildPlanningProposal).toBe('function')
    expect(typeof core.renderPlanningProposal).toBe('function')
    expect(typeof core.buildAuditPlanningProposal).toBe('function')
  })
})
