import { describe, it, expect } from 'vitest'
import {
  buildAuditRun, correlateFindings, selectAnalyzers,
  renderAuditReport, renderConsultativeReport,
  buildRemediationRecommendations, renderRemediationRecommendations,
  buildPlanningProposal, renderPlanningProposal,
  mapRuffFindings,
} from '../src/core.js'
import type { AuditFinding, AuditToolRun } from '../src/core/audit.js'
import type { ProjectDiscovery } from '../src/core/discovery.js'
import type { CommandRunner } from '../src/core/audit-analyzers.js'
import type { ProjectState } from '../src/core/config.js'

// WI-115 (EP-001/INI-003, AUD-AI-C9) — Unified Audit Experience & End-to-End Validation. This is the CLOSER:
// no new engine, no new builder. It drives the WHOLE consultative pipeline deterministically over fixtures
// (discover → analyzer selection C4 → correlate C2 → technical + consultative report C6 → recommendations C7
// → planning proposal C8) and asserts the cross-cutting honesty invariants end to end, across a matrix of
// representative scenarios (TypeScript/Node, another language via Ruff, pre-AI, legacy). No external tool is
// installed — the Ruff path is exercised against captured JSON output, honoring the initiative's governance.

// --- Fixtures ----------------------------------------------------------------

const neverRun: CommandRunner = () => { throw new Error('no command should run in a pure selection/pipeline test') }

function discovery(ecosystems: string[], language = 'typescript'): ProjectDiscovery {
  return { stack: { language, ecosystems } } as unknown as ProjectDiscovery
}

function finding(over: Partial<AuditFinding> & Pick<AuditFinding, 'id' | 'category' | 'severity' | 'confidence'>): AuditFinding {
  return {
    title: `Finding ${over.id}`, description: 'desc', evidence: `evidence for ${over.id}`,
    provenance: over.source === 'agent' ? 'agent:audit-agent' : 'tool',
    recommendation: `fix ${over.id}`, status: 'open', references: {}, ...over,
  }
}

// A captured Ruff JSON payload (as `ruff check --output-format json` emits) — NO tool is run.
const RUFF_JSON = JSON.stringify([
  { code: 'F401', message: "'os' imported but unused", filename: 'app/main.py', location: { row: 3, column: 1 }, url: 'https://docs.astral.sh/ruff/rules/unused-import' },
  { code: 'E999', message: 'SyntaxError: invalid syntax', filename: 'app/broken.py', location: { row: 10, column: 5 } },
])

type Scenario = {
  name: string
  projectState: ProjectState
  tools: AuditToolRun[]
  findings: AuditFinding[]
  evaluated: string[]
  notEvaluated: string[]
}

const SCENARIOS: Scenario[] = [
  {
    name: 'typescript',
    projectState: 'ai-assisted',
    tools: [{ name: 'pnpm audit', status: 'ok' }, { name: 'tsc', status: 'ok' }],
    findings: [
      finding({ id: 'AF-dep', category: 'dependency', severity: 'critical', confidence: 'confirmed', title: 'Vulnerable dep', effort: 'S', technicalImpact: 'RCE path', references: { workItems: ['WI-900'] } }),
      finding({ id: 'AF-types', category: 'types', severity: 'medium', confidence: 'confirmed', title: 'Type error' }),
    ],
    evaluated: ['dependency', 'types'],
    notEvaluated: [],
  },
  {
    name: 'python',
    projectState: 'ai-assisted',
    tools: [{ name: 'ruff', status: 'ok' }],
    findings: mapRuffFindings(RUFF_JSON),
    evaluated: ['lint'],
    notEvaluated: ['dependency (no lockfile)'],
  },
  {
    name: 'pre-ai',
    projectState: 'pre-ai',
    tools: [{ name: 'tsc', status: 'ok' }],
    findings: [finding({ id: 'AF-arch', category: 'architecture', severity: 'high', confidence: 'inferred', source: 'agent', title: 'Layering smell' })],
    evaluated: ['types'],
    notEvaluated: ['security (no source)'],
  },
  {
    name: 'legacy',
    projectState: 'legacy',
    tools: [{ name: 'pnpm audit', status: 'failed', reason: 'registry timeout' }, { name: 'tsc', status: 'ok' }],
    findings: [finding({ id: 'AF-legacy', category: 'maintainability', severity: 'high', confidence: 'confirmed', title: 'God object' })],
    evaluated: ['types'],
    notEvaluated: [],
  },
]

function runFor(s: Scenario, id = 'AUD-001') {
  return buildAuditRun({
    id, createdAt: '2026-12-09T00:00:00Z', scope: { kind: 'project' },
    tools: s.tools, findings: s.findings, evaluated: s.evaluated, notEvaluated: s.notEvaluated,
    projectState: s.projectState,
  })
}

/** Drive the whole consultative pipeline over a built run. Mirrors the CLI/MCP/Admin surfaces' data flow. */
function pipeline(s: Scenario) {
  const run = runFor(s)
  const correlated = correlateFindings({ findings: run.findings, artifacts: [] })
  const technical = renderAuditReport(run, correlated)
  const consultative = renderConsultativeReport(run, correlated)
  const recommendations = buildRemediationRecommendations(run, correlated)
  const proposal = buildPlanningProposal(recommendations, { targetInitiative: 'INI-003' })
  return { run, correlated, technical, consultative, recommendations, proposal }
}

// --- Analyzer selection (AUD-AI-C4) ------------------------------------------

describe('analyzer selection wiring (WI-115 / AUD-AI-C4)', () => {
  const names = (d: ProjectDiscovery) => selectAnalyzers({ discovery: d, run: neverRun, packageManager: 'pnpm' }).map((a) => a.name)

  it('selects the Node pair for a TypeScript project', () => {
    expect(names(discovery(['node']))).toEqual(['pnpm audit', 'tsc'])
  })
  it('selects Ruff for a Python project (another language)', () => {
    expect(names(discovery(['python'], 'python'))).toEqual(['ruff'])
  })
  it('selects both pairs for a polyglot project, Node first', () => {
    expect(names(discovery(['node', 'python']))).toEqual(['pnpm audit', 'tsc', 'ruff'])
  })
  it('selects nothing for an unknown stack — never forces an inapplicable analyzer', () => {
    expect(names(discovery([], 'cobol'))).toEqual([])
  })
})

// --- Full pipeline across the scenario matrix (AC-01/AC-03) ------------------

describe('end-to-end consultative pipeline (WI-115)', () => {
  for (const s of SCENARIOS) {
    it(`drives every stage for the ${s.name} scenario`, () => {
      const { run, consultative, recommendations, proposal } = pipeline(s)
      // Every stage produced output wired to the same run.
      expect(run.projectState).toBe(s.projectState)
      expect(consultative).toMatch(/# .*Assessment|Executive Summary/)
      expect(recommendations.auditId).toBe('AUD-001')
      expect(proposal.auditId).toBe('AUD-001')
      expect(recommendations.recommendations).toHaveLength(run.findings.length)
      expect(proposal.entries).toHaveLength(run.findings.length)
    })

    it(`is byte-identical for the same ${s.name} input (AC-03)`, () => {
      const a = pipeline(s)
      const b = pipeline(s)
      expect(a.technical).toBe(b.technical)
      expect(a.consultative).toBe(b.consultative)
      expect(renderRemediationRecommendations(a.recommendations)).toBe(renderRemediationRecommendations(b.recommendations))
      expect(renderPlanningProposal(a.proposal)).toBe(renderPlanningProposal(b.proposal))
    })
  }
})

// --- Cross-cutting honesty invariants, end to end (AC-02) --------------------

describe('honesty invariants end to end (WI-115)', () => {
  it('propagates incomplete coverage through every stage on a partial run (python: missing dep scan)', () => {
    const { run, consultative, recommendations, proposal } = pipeline(SCENARIOS[1])
    expect(run.status).toBe('partial')
    expect(run.coverage.complete).toBe(false)
    expect(consultative).toMatch(/incomplete|not a clean|partial/i)
    expect(renderRemediationRecommendations(recommendations)).toMatch(/coverage is incomplete/)
    expect(renderPlanningProposal(proposal)).toMatch(/coverage is incomplete/)
  })

  it('marks a failed tool as partial coverage (legacy: dependency scan failed)', () => {
    const { run } = pipeline(SCENARIOS[3])
    expect(run.status).toBe('partial')
    expect(run.coverage.notEvaluated.join(' ')).toMatch(/pnpm audit.*failed/)
  })

  it('never promotes confidence: an inference stays investigation in C7 and a spike candidate in C8', () => {
    const { recommendations, proposal } = pipeline(SCENARIOS[2]) // pre-ai: inferred agent finding
    const rec = recommendations.recommendations.find((r) => r.findingId === 'AF-arch')!
    expect(rec.confidence).toBe('inferred')
    expect(rec.type).toBe('investigation')
    const entry = proposal.entries.find((e) => e.findingId === 'AF-arch')!
    expect(entry.type).toBe('investigation')
    expect(entry.candidate?.type).toBe('spike')
  })

  it('keeps severity and confidence independent (critical+confirmed → P1 implementation; high+inferred → P2 investigation)', () => {
    const ts = pipeline(SCENARIOS[0]).recommendations.recommendations.find((r) => r.findingId === 'AF-dep')!
    expect(ts.severity).toBe('critical'); expect(ts.priority).toBe('P1'); expect(ts.type).toBe('implementation')
    const pre = pipeline(SCENARIOS[2]).recommendations.recommendations.find((r) => r.findingId === 'AF-arch')!
    expect(pre.severity).toBe('high'); expect(pre.priority).toBe('P2'); expect(pre.type).toBe('investigation')
  })

  it('preserves evidence and provenance from the finding through to the proposal (traceability)', () => {
    const { proposal } = pipeline(SCENARIOS[0])
    const dep = proposal.entries.find((e) => e.findingId === 'AF-dep')!
    expect(dep.evidence).toBe('evidence for AF-dep')
    expect(dep.provenance).toBe('tool')
  })

  it('never fabricates a materialization: the proposal only hands off canonical commands', () => {
    const { proposal } = pipeline(SCENARIOS[0])
    // AF-dep references WI-900 (suggested, not confirmed) → link-existing via the canonical, human-gated command.
    const dep = proposal.entries.find((e) => e.findingId === 'AF-dep')!
    expect(dep.disposition).toBe('link-existing')
    expect(dep.handoff.some((h) => h.startsWith('kaddo audit link '))).toBe(true)
    // AF-types has no prior work → new-candidate with a materialize handoff, nothing applied.
    const types = proposal.entries.find((e) => e.findingId === 'AF-types')!
    expect(types.disposition).toBe('new-candidate')
    expect(types.handoff.some((h) => h.includes('kaddo initiative materialize'))).toBe(true)
  })
})
