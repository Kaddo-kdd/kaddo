import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  ingestAgentFindings, buildAgentAuditRun,
  type AgentFindingInput,
} from '../src/core/audit-ingest.js'
import {
  stableFindingId, serializeAuditRun, parseAuditRun, writeAuditRun, readAuditRun,
  type AuditFinding,
} from '../src/core/audit.js'

// WI-108 (EP-001/INI-003, AUD-AI-C2) — receive, validate, persist and dedup the audit-agent's
// structured findings into the shared Audit contract, honestly: an AI finding never auto-confirms,
// its confidence is preserved-not-promoted, coverage gaps stay incomplete, provenance is not lost.

function agentFinding(over: Partial<AgentFindingInput> = {}): AgentFindingInput {
  return {
    category: 'architecture',
    title: 'Módulo con responsabilidades mezcladas',
    evidence: 'El módulo X concentra IO y lógica de dominio (context pack).',
    severity: 'high',
    confidence: 'likely',
    recommendation: 'Separar la capa de IO de la lógica de dominio.',
    ...over,
  }
}

let dir: string
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-ingest-')) })
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }) })

describe('agent findings ingestion (WI-108)', () => {
  it('normalizes a valid agent finding: source=agent, status=open, stable id, provenance kept (AC-02/AC-04/AC-07)', () => {
    const res = ingestAgentFindings({ findings: [agentFinding({ provenance: 'audit-agent: architecture-assessment' })] })
    expect(res.invalid).toEqual([])
    expect(res.findings).toHaveLength(1)
    const f = res.findings[0]
    expect(f.source).toBe('agent')
    expect(f.status).toBe('open')
    expect(f.provenance).toBe('audit-agent: architecture-assessment')
    expect(f.evidence).toContain('context pack')
    // Stable id: recomputing from the same identity yields the same id.
    expect(f.id).toBe(stableFindingId({
      category: 'architecture',
      fingerprint: 'módulo con responsabilidades mezcladas',
    }))
  })

  it('defaults provenance to agent:<name> when omitted', () => {
    expect(ingestAgentFindings({ findings: [agentFinding()] }).findings[0].provenance).toBe('agent:audit-agent')
    expect(ingestAgentFindings({ findings: [agentFinding()], agentName: 'my-agent' }).findings[0].provenance).toBe('agent:my-agent')
  })

  it('rejects malformed findings with a clear reason, without persisting them (AC-03)', () => {
    const res = ingestAgentFindings({
      findings: [
        agentFinding(),
        agentFinding({ title: '   ' }),
        agentFinding({ severity: 'catastrophic' as never }),
        agentFinding({ confidence: 'certain' as never }),
        agentFinding({ evidence: '' }),
      ],
    })
    expect(res.findings).toHaveLength(1)
    expect(res.invalid.map((i) => i.index)).toEqual([1, 2, 3, 4])
    expect(res.invalid[0].reason).toMatch(/title/)
    expect(res.invalid[1].reason).toMatch(/severity/)
    expect(res.invalid[2].reason).toMatch(/confidence/)
    expect(res.invalid[3].reason).toMatch(/evidence/)
  })

  it('preserves the agent confidence verbatim and never promotes it (AC-05)', () => {
    for (const confidence of ['inferred', 'likely', 'confirmed'] as const) {
      const f = ingestAgentFindings({ findings: [agentFinding({ confidence })] }).findings[0]
      expect(f.confidence).toBe(confidence)
      expect(f.status).toBe('open')
    }
  })

  it('does not promote an agent finding even when a deterministic finding has the same identity (AC-05/AC-08)', () => {
    const fingerprint = 'módulo con responsabilidades mezcladas'
    const id = stableFindingId({ category: 'architecture', fingerprint })
    const analyzer: AuditFinding = {
      id, category: 'architecture', title: 'x', description: '', evidence: 'tool', provenance: 'tsc',
      severity: 'high', confidence: 'confirmed', source: 'analyzer', recommendation: 'r', status: 'open', references: {},
    }
    const res = ingestAgentFindings({ findings: [agentFinding()], existing: [analyzer] })
    // Deduped to one; the first occurrence (the analyzer, with its provenance) is kept.
    expect(res.findings).toHaveLength(1)
    expect(res.findings[0].provenance).toBe('tsc')
    expect(res.findings[0].source).toBe('analyzer')
    // The collision is surfaced, not silently fused.
    expect(res.duplicates).toEqual([{ id, droppedSource: 'agent', keptSource: 'analyzer' }])
  })

  it('deduplicates repeated agent findings by stable id (AC-04)', () => {
    const res = ingestAgentFindings({ findings: [agentFinding(), agentFinding()] })
    expect(res.findings).toHaveLength(1)
    expect(res.duplicates).toHaveLength(1)
    expect(res.duplicates[0]).toMatchObject({ droppedSource: 'agent', keptSource: 'agent' })
  })

  it('distinguishes two findings at the same location via an explicit fingerprint', () => {
    const base = agentFinding({ location: { file: 'src/a.ts' }, title: 'same title' })
    const res = ingestAgentFindings({
      findings: [{ ...base, fingerprint: 'rule-1' }, { ...base, fingerprint: 'rule-2' }],
    })
    expect(res.findings).toHaveLength(2)
    expect(res.findings[0].id).not.toBe(res.findings[1].id)
  })

  it('folds per-finding limits and explicit notEvaluated into coverage gaps (AC-06)', () => {
    const res = ingestAgentFindings({
      findings: [agentFinding({ limits: 'sin acceso al runtime' })],
      notEvaluated: ['module: @kaddo/mcp (fuera de alcance)'],
    })
    expect(res.limitations).toEqual(['architecture: sin acceso al runtime'])
    expect(res.notEvaluated).toEqual(['module: @kaddo/mcp (fuera de alcance)'])
  })

  it('builds a run that is partial (never completed) when the agent reports coverage gaps (AC-06)', () => {
    const ingested = ingestAgentFindings({ findings: [agentFinding({ limits: 'no runtime' })], notEvaluated: ['area Y'] })
    const run = buildAgentAuditRun({ id: 'AUD-001', createdAt: 't', scope: { kind: 'project' }, ingested })
    expect(run.status).toBe('partial')
    expect(run.coverage.complete).toBe(false)
    expect(run.coverage.notEvaluated).toContain('area Y')
    expect(run.tools.some((t) => t.name === 'audit-agent')).toBe(true)
  })

  it('builds a completed run with the agent tool when there are no gaps, and persists + round-trips (AC-09)', () => {
    const ingested = ingestAgentFindings({ findings: [agentFinding()] })
    const run = buildAgentAuditRun({ id: 'AUD-001', createdAt: 't', scope: { kind: 'project' }, ingested, evaluated: ['project'] })
    expect(run.status).toBe('completed')
    expect(run.coverage.complete).toBe(true)
    // Round-trip + persistence under .kaddo/audits/.
    const json = serializeAuditRun(run)
    expect(serializeAuditRun(parseAuditRun(json))).toBe(json)
    writeAuditRun(dir, run)
    const read = readAuditRun(dir, 'AUD-001')
    expect(read).toEqual(run)
    expect(read!.findings[0].source).toBe('agent')
  })

  it('is exported from the Core barrel, reusable by CLI/MCP (AC-02)', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.ingestAgentFindings).toBe('function')
    expect(typeof core.buildAgentAuditRun).toBe('function')
  })
})
