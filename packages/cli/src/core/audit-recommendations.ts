// WI-113 (EP-001 / INI-003, candidate AUD-AI-C7) — Evidence-Based Remediation Recommendations: a PURE,
// deterministic builder that turns VALIDATED findings of an already-built AuditRun into prioritized,
// justified recommendations. It is the bridge from diagnosis (AUD-AI-C2/C3) and its consultative report
// (AUD-AI-C6) to an improvement plan — without materializing or modifying Planning (that is AUD-AI-C8).
//
// It is NOT a new engine and NEVER re-analyzes: it consumes a built run (and its correlated findings when
// provided), reusing the shared contract and correlation. Honest by construction: evidence and provenance are
// preserved verbatim; priority derives from SEVERITY and the recommendation TYPE derives from CONFIDENCE —
// kept as INDEPENDENT dimensions, so an inference (likely/inferred) becomes an `investigation` action, never a
// confirmed fix, and priority never promotes confidence. Effort is passed through from the finding only when
// present ("not estimated" otherwise — never fabricated). No single global grade. No LLM. No writes.

import type {
  AuditRun, AuditFinding, AuditCoverage, AuditRunStatus, FindingSeverity, FindingConfidence,
} from './audit.js'
import type { CorrelatedFinding } from './audit-correlation.js'
import { getAuditView, listAuditRuns } from './audit-query.js'

/** `implementation` = evidence is sufficient (confirmed); `investigation` = verify before acting. */
export type RecommendationType = 'implementation' | 'investigation'
export type RecommendationPriority = 'P1' | 'P2' | 'P3' | 'P4' | 'P5'

export type RemediationRecommendation = {
  /** Traceability: the finding this recommendation came from (SC-07). */
  findingId: string
  title: string
  type: RecommendationType
  priority: RecommendationPriority
  priorityRationale: string
  severity: FindingSeverity
  confidence: FindingConfidence
  category: string
  /** Justified from the finding's documented impact, or an honest fallback keyed to severity. */
  impact: string
  /** Qualitative risk of not acting, keyed to severity and qualified by confidence. */
  riskOfNotActing: string
  /** Pass-through from `finding.effort`; `effortEstimated` is false and this is "not estimated" when absent. */
  effort: string
  effortEstimated: boolean
  /** The action text (the finding's recommendation), unchanged. */
  recommendation: string
  /** Preserved verbatim from the finding — never altered. */
  evidence: string
  provenance: string
  /** Work already linked with approval (from correlation) vs proposed, not-yet-materialized suggestions. */
  confirmedWorkItems: string[]
  suggestedWorkItems: string[]
}

export type RemediationRecommendations = {
  auditId: string
  status: AuditRunStatus
  coverage: AuditCoverage
  recommendations: RemediationRecommendation[]
}

const PRIORITY_BY_SEVERITY: Record<FindingSeverity, RecommendationPriority> = {
  critical: 'P1', high: 'P2', medium: 'P3', low: 'P4', info: 'P5',
}
const PRIORITY_RANK: Record<RecommendationPriority, number> = { P1: 1, P2: 2, P3: 3, P4: 4, P5: 5 }

/** Priority derives ONLY from severity (a dimension independent of confidence). Explicit, no global score. */
export function priorityForSeverity(severity: FindingSeverity): RecommendationPriority {
  return PRIORITY_BY_SEVERITY[severity]
}

/** Recommendation type derives ONLY from confidence: confirmed → implementation, else → investigation. */
export function typeForConfidence(confidence: FindingConfidence): RecommendationType {
  return confidence === 'confirmed' ? 'implementation' : 'investigation'
}

const RISK_BY_SEVERITY: Record<FindingSeverity, string> = {
  critical: 'high', high: 'high', medium: 'medium', low: 'low', info: 'informational',
}

function hasCorrelation(f: AuditFinding | CorrelatedFinding): f is CorrelatedFinding {
  return (f as CorrelatedFinding).correlation !== undefined
}

function toRecommendation(f: AuditFinding | CorrelatedFinding): RemediationRecommendation {
  const type = typeForConfidence(f.confidence)
  const priority = priorityForSeverity(f.severity)
  const documentedImpact = [f.technicalImpact, f.operationalImpact].filter((x): x is string => Boolean(x && x.trim())).join(' ')
  const impact = documentedImpact || `Severity ${f.severity}; specific impact not documented by the source.`
  const risk = RISK_BY_SEVERITY[f.severity] + (f.confidence === 'confirmed' ? '' : ` (pending verification; confidence: ${f.confidence})`)
  const effortEstimated = Boolean(f.effort && f.effort.trim())
  const confirmedWorkItems = hasCorrelation(f) ? [...f.correlation.confirmedWorkItems] : []
  const suggestedWorkItems = (f.references.workItems ?? []).filter((id) => !confirmedWorkItems.includes(id))
  return {
    findingId: f.id,
    title: f.title,
    type,
    priority,
    priorityRationale: `${priority} from severity ${f.severity}` + (type === 'investigation' ? `; type investigation because the evidence is ${f.confidence} (verify before acting)` : ''),
    severity: f.severity,
    confidence: f.confidence,
    category: f.category,
    impact,
    riskOfNotActing: risk,
    effort: effortEstimated ? (f.effort as string) : 'not estimated',
    effortEstimated,
    recommendation: f.recommendation,
    evidence: f.evidence,
    provenance: f.provenance,
    confirmedWorkItems,
    suggestedWorkItems,
  }
}

/**
 * Build prioritized, evidence-based remediation recommendations from an already-built run. When `correlated`
 * is provided it is used (same findings, enriched with approved links); otherwise run.findings. Pure and
 * deterministic: one recommendation per finding (1:1), ordered by priority then findingId. Writes nothing,
 * never re-analyzes, never mutates Planning and never reclassifies severity/confidence.
 */
export function buildRemediationRecommendations(run: AuditRun, correlated?: CorrelatedFinding[]): RemediationRecommendations {
  const findings: (AuditFinding | CorrelatedFinding)[] = correlated ?? run.findings
  const recommendations = findings
    .map(toRecommendation)
    .sort((a, b) => (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || a.findingId.localeCompare(b.findingId))
  return { auditId: run.id, status: run.status, coverage: run.coverage, recommendations }
}

/** Render the recommendations as deterministic Markdown. Pure — same input, byte-identical output. */
export function renderRemediationRecommendations(result: RemediationRecommendations): string {
  const out: string[] = []
  out.push(`# Remediation Recommendations — ${result.auditId}`)
  out.push('')
  out.push(`- **Status:** ${result.status}${result.coverage.complete ? '' : ' — ⚠️ coverage is incomplete; this is not a clean result'}`)
  out.push(`- **Recommendations:** ${result.recommendations.length}`)
  out.push('')
  if (result.recommendations.length === 0) {
    out.push('_No findings to turn into recommendations._', '')
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
  }
  for (const r of result.recommendations) {
    out.push(`## [${r.priority}] ${r.title} (${r.type})`)
    out.push('')
    out.push(`- **Finding:** ${r.findingId}`)
    out.push(`- **Priority:** ${r.priority} — ${r.priorityRationale}`)
    out.push(`- **Type:** ${r.type}`)
    out.push(`- **Severity / Confidence:** ${r.severity} / ${r.confidence}`)
    out.push(`- **Category:** ${r.category}`)
    out.push(`- **Impact:** ${r.impact}`)
    out.push(`- **Risk of not acting:** ${r.riskOfNotActing}`)
    out.push(`- **Effort:** ${r.effort}`)
    out.push(`- **Recommendation:** ${r.recommendation}`)
    out.push(`- **Evidence:** ${r.evidence}`)
    out.push(`- **Provenance:** ${r.provenance}`)
    out.push(`- **Approved Work Item links:** ${r.confirmedWorkItems.length ? r.confirmedWorkItems.join(', ') : '—'}`)
    out.push(`- **Suggested Work Items (not materialized):** ${r.suggestedWorkItems.length ? r.suggestedWorkItems.join(', ') : '—'}`)
    out.push('')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/**
 * Read a persisted run (by id, or the latest) and build its remediation recommendations. Thin read-only IO
 * wrapper around buildRemediationRecommendations — reuses getAuditView (run + correlated findings); writes
 * nothing and never mutates Planning.
 */
export function buildAuditRecommendations(dir: string, id?: string): RemediationRecommendations {
  const runId = id ?? listAuditRuns(dir).at(-1)?.id
  if (!runId) throw new Error('No audits found. Run `kaddo audit run` first.')
  if (!/^AUD-\d+$/.test(runId)) throw new Error('Invalid audit id.')
  const { run, findings } = getAuditView(dir, runId)
  return buildRemediationRecommendations(run, findings)
}
