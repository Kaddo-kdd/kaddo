// AI findings ingestion into the shared Audit contract (INI-003, AUD-AI-C2).
//
// Receives the structured findings produced by the `audit-agent` (AUD-AI-C1), validates them against
// the Core `AuditFinding` shape, assigns stable ids, marks their origin (`source: 'agent'`), preserves
// provenance/evidence, and deduplicates against existing findings. It is pure and read-only over its
// inputs; persistence reuses the existing `.kaddo/audits/` writer.
//
// Honesty rules enforced here (never negotiable):
//  - An AI finding NEVER auto-becomes confirmed: `status` always starts `open`, and the agent's
//    `confidence` is preserved but NEVER promoted (no corroboration-based upgrade — AUD-AI-C2 AC-05).
//  - Coverage gaps the agent reports are recorded as incomplete coverage, never a clean result (AC-06).
//  - Deduplication keeps the first occurrence by stable id; collisions are SURFACED, not silently
//    fused, so provenance of the other origin is never lost quietly (AC-08).

import {
  type AuditFinding,
  type AuditRun,
  type AuditScope,
  type AuditToolRun,
  type FindingConfidence,
  type FindingLocation,
  type FindingReferences,
  type FindingSeverity,
  type FindingSource,
  buildAuditRun,
  dedupeFindings,
  stableFindingId,
} from './audit.js'

const SEVERITIES: ReadonlySet<FindingSeverity> = new Set(['critical', 'high', 'medium', 'low', 'info'])
const CONFIDENCES: ReadonlySet<FindingConfidence> = new Set(['confirmed', 'likely', 'inferred'])

/** A structured finding produced by the audit-agent, before normalization into an `AuditFinding`. */
export type AgentFindingInput = {
  category: string
  title: string
  description?: string
  location?: FindingLocation
  evidence: string
  /** Provenance detail; defaults to `agent:<agentName>` when omitted. */
  provenance?: string
  severity: FindingSeverity
  confidence: FindingConfidence
  technicalImpact?: string
  operationalImpact?: string
  recommendation: string
  effort?: string
  references?: FindingReferences
  /** Stable discriminator for the id; falls back to the normalized title when omitted. */
  fingerprint?: string
  /** What the agent could NOT assess for this finding — folded into run limitations. */
  limits?: string
}

export type IngestInvalidFinding = {
  /** Index in the input array. */
  index: number
  /** Why it was rejected. */
  reason: string
  raw: AgentFindingInput
}

/** A dedup collision surfaced so no provenance is silently lost (AC-08). */
export type IngestDuplicate = {
  id: string
  /** The source of the occurrence that was dropped. */
  droppedSource: FindingSource
  /** The source of the occurrence that was kept (the first seen). */
  keptSource: FindingSource
}

export type IngestAgentFindingsInput = {
  findings: AgentFindingInput[]
  /** Existing findings (e.g. from a deterministic run) to dedup/merge against. First occurrence wins. */
  existing?: AuditFinding[]
  /** Name recorded in default provenance and in the agent tool run. Defaults to `audit-agent`. */
  agentName?: string
  /** Areas/dimensions the agent explicitly did NOT assess (coverage gaps). */
  notEvaluated?: string[]
}

export type IngestAgentFindingsResult = {
  /** Normalized, deduped findings (existing first, then valid agent findings). */
  findings: AuditFinding[]
  /** Agent findings that failed validation and were NOT included. */
  invalid: IngestInvalidFinding[]
  /** Dedup collisions (dropped duplicates), so callers can show corroboration without promotion. */
  duplicates: IngestDuplicate[]
  /** Coverage gaps: explicit notEvaluated plus every per-finding `limits`. */
  notEvaluated: string[]
  /** Human-readable limitations derived from the agent's reported limits. */
  limitations: string[]
}

function nonEmpty(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function normalizeTitleFingerprint(title: string): string {
  return title.trim().toLowerCase().replaceAll(/\s+/g, ' ')
}

/** Validate one agent finding; return an error string, or null when valid. */
function validate(f: AgentFindingInput): string | null {
  if (!f || typeof f !== 'object') return 'finding is not an object'
  if (!nonEmpty(f.category)) return 'missing or empty `category`'
  if (!nonEmpty(f.title)) return 'missing or empty `title`'
  if (!nonEmpty(f.evidence)) return 'missing or empty `evidence`'
  if (!nonEmpty(f.recommendation)) return 'missing or empty `recommendation`'
  if (!SEVERITIES.has(f.severity)) return `invalid \`severity\`: ${JSON.stringify(f.severity)}`
  if (!CONFIDENCES.has(f.confidence)) return `invalid \`confidence\`: ${JSON.stringify(f.confidence)}`
  return null
}

/**
 * Ingest agent findings: validate, normalize to `AuditFinding` (source `agent`, status `open`,
 * confidence preserved-not-promoted), assign stable ids, and dedup against `existing` (first wins).
 * Pure — it reads inputs and returns a result; it never writes or mutates its arguments.
 */
export function ingestAgentFindings(input: IngestAgentFindingsInput): IngestAgentFindingsResult {
  const agentName = input.agentName?.trim() || 'audit-agent'
  const existing = input.existing ?? []

  const invalid: IngestInvalidFinding[] = []
  const limitations: string[] = []
  const normalized: AuditFinding[] = []

  input.findings.forEach((raw, index) => {
    const reason = validate(raw)
    if (reason) {
      invalid.push({ index, reason, raw })
      return
    }
    const fingerprint = nonEmpty(raw.fingerprint)
      ? raw.fingerprint.trim()
      : normalizeTitleFingerprint(raw.title)
    const id = stableFindingId({ category: raw.category, location: raw.location, fingerprint })

    const finding: AuditFinding = {
      id,
      category: raw.category,
      title: raw.title,
      description: raw.description ?? '',
      ...(raw.location ? { location: raw.location } : {}),
      evidence: raw.evidence,
      provenance: nonEmpty(raw.provenance) ? raw.provenance : `agent:${agentName}`,
      severity: raw.severity,
      // Preserve the agent's declared confidence verbatim — NEVER promote it.
      confidence: raw.confidence,
      source: 'agent',
      ...(nonEmpty(raw.technicalImpact) ? { technicalImpact: raw.technicalImpact } : {}),
      ...(nonEmpty(raw.operationalImpact) ? { operationalImpact: raw.operationalImpact } : {}),
      recommendation: raw.recommendation,
      ...(nonEmpty(raw.effort) ? { effort: raw.effort } : {}),
      // An AI finding never starts as anything but open.
      status: 'open',
      references: raw.references ?? {},
    }
    normalized.push(finding)

    if (nonEmpty(raw.limits)) limitations.push(`${raw.category}: ${raw.limits.trim()}`)
  })

  // Dedup: existing first (their provenance wins on collision), then the agent findings. Surface every
  // dropped duplicate so nothing is silently fused.
  const sourceOf = (f: AuditFinding): FindingSource => f.source ?? 'analyzer'
  const combined = [...existing, ...normalized]
  const kept = new Map<string, AuditFinding>()
  const duplicates: IngestDuplicate[] = []
  for (const f of combined) {
    const seen = kept.get(f.id)
    if (seen) {
      duplicates.push({ id: f.id, droppedSource: sourceOf(f), keptSource: sourceOf(seen) })
      continue
    }
    kept.set(f.id, f)
  }

  const notEvaluated = [...(input.notEvaluated ?? [])]

  return {
    findings: dedupeFindings([...kept.values()]),
    invalid,
    duplicates,
    notEvaluated,
    limitations,
  }
}

/**
 * Build an `AuditRun` from an ingestion result, recording the agent as a tool so status/coverage are
 * derived honestly: any reported coverage gap makes the run `partial`, never `completed` (AC-06). The
 * run persists with the existing deterministic serializer (`writeAuditRun`) and round-trips (AC-09).
 */
export function buildAgentAuditRun(input: {
  id: string
  createdAt: string
  scope: AuditScope
  ingested: IngestAgentFindingsResult
  agentName?: string
  commit?: string
  evaluated?: string[]
  previousRunId?: string
  /** Extra tool runs to include alongside the agent (e.g. a deterministic run being merged). */
  tools?: AuditToolRun[]
}): AuditRun {
  const agentName = input.agentName?.trim() || 'audit-agent'
  const agentTool: AuditToolRun = { name: agentName, status: 'ok' }
  return buildAuditRun({
    id: input.id,
    createdAt: input.createdAt,
    scope: input.scope,
    tools: [...(input.tools ?? []), agentTool],
    findings: input.ingested.findings,
    ...(input.commit ? { commit: input.commit } : {}),
    ...(input.evaluated ? { evaluated: input.evaluated } : {}),
    notEvaluated: input.ingested.notEvaluated,
    limitations: input.ingested.limitations,
    ...(input.previousRunId ? { previousRunId: input.previousRunId } : {}),
  })
}
