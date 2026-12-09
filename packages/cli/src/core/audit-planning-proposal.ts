// WI-114 (EP-001 / INI-003, candidate AUD-AI-C8) — Progressive Planning Integration: a PURE, deterministic
// builder that bridges the remediation recommendations of AUD-AI-C7 to Planning WITHOUT creating or modifying
// any canonical artifact. It turns each recommendation into a reviewable disposition — `already-linked`
// (approved Work Item links exist), `link-existing` (heuristic suggestions to a human-gated link) or
// `new-candidate` (a reviewable Work Item Candidate payload, shaped like an InitiativeCandidate) — and emits a
// handoff with the EXACT canonical commands a human would run to materialize.
//
// Following the `proposeWorkItemCandidates` precedent (deprecation-intelligence.ts, WI-050): discovery is a
// PROPOSAL, never a materialization. It reuses the recommended hierarchy (Epic/Initiative → Candidates → Work
// Items) and the canonical operations (`kaddo initiative materialize`, `kaddo create`, `kaddo audit link`); it
// NEVER writes an Initiative's `candidates` list, NEVER creates a finding→Work Item link, NEVER runs an LLM
// and NEVER re-analyzes. Type (implementation/investigation) and priority (from severity) are inherited from
// AUD-AI-C7 unchanged: an investigation recommendation proposes an investigation candidate (spike), never a
// confirmed fix; effort is pass-through or "not estimated"; partial/failed coverage is flagged as incomplete.

import type { AuditCoverage, AuditRunStatus, FindingSeverity, FindingConfidence } from './audit.js'
import type {
  RemediationRecommendation, RemediationRecommendations, RecommendationType, RecommendationPriority,
} from './audit-recommendations.js'
import { buildAuditRecommendations } from './audit-recommendations.js'
import { getLevelForType, type KLevel, type WorkItemType } from './knowledge-levels.js'
import { getWorkItems } from './work-items.js'

/** How a recommendation connects to Planning. Deterministic; never materializes anything by itself. */
export type Disposition = 'already-linked' | 'link-existing' | 'new-candidate'

/** A reviewable Work Item Candidate payload (shaped like an InitiativeCandidate), NOT yet materialized. */
export type ProposedWorkItemCandidate = {
  title: string
  /** Suggested type: investigation → spike; implementation → bugfix. Adjustable by the human on materialize. */
  type: WorkItemType
  suggestedKnowledgeLevel: KLevel
  expectedValue: string
  notes: string
  /** Traceability signals: [auditId, findingId]. */
  sourceSignals: string[]
  dependencies: string[]
}

export type PlanningProposalEntry = {
  /** Traceability: the finding (and its recommendation) this entry came from. */
  findingId: string
  disposition: Disposition
  title: string
  type: RecommendationType
  priority: RecommendationPriority
  severity: FindingSeverity
  confidence: FindingConfidence
  category: string
  /** Preserved verbatim from the finding — never altered. */
  evidence: string
  provenance: string
  /** Approved links (already-linked) and heuristic suggestions (link-existing) — never applied here. */
  confirmedWorkItems: string[]
  suggestedWorkItems: string[]
  /** Present only for `new-candidate`. */
  candidate?: ProposedWorkItemCandidate
  /** PROPOSED Planning association — never written. `null` means unassigned. */
  targetInitiative: string | null
  targetEpic: string | null
  /** Exact canonical commands / steps a human runs to materialize. Empty for `already-linked`. */
  handoff: string[]
}

export type PlanningProposal = {
  auditId: string
  status: AuditRunStatus
  coverage: AuditCoverage
  targetInitiative: string | null
  targetEpic: string | null
  entries: PlanningProposalEntry[]
}

export type PlanningProposalOptions = {
  /** Proposed target Initiative for new candidates — never written, only suggested in the handoff. */
  targetInitiative?: string
  /** Proposed target Epic — never written, only suggested. */
  targetEpic?: string
  /**
   * Work Item ids that are closed (completed/archived) and so must NOT be offered as link targets (WI-116). A
   * suggested Work Item in this set is dropped from `suggestedWorkItems` and the handoff; if filtering empties
   * the suggestions, the finding becomes a `new-candidate` instead of `link-existing`. The pure builder stays
   * deterministic — the set is an input; the IO wrapper resolves it from the Work Item index.
   */
  closedWorkItems?: ReadonlySet<string>
}

const PRIORITY_RANK: Record<RecommendationPriority, number> = { P1: 1, P2: 2, P3: 3, P4: 4, P5: 5 }

/** Suggested Work Item type: an investigation stays a spike; an implementation is a bugfix (adjustable). */
function candidateType(type: RecommendationType): WorkItemType {
  return type === 'investigation' ? 'spike' : 'bugfix'
}

/** Disposition from the confirmed links and the OPEN suggested links (closed ones already filtered out). */
function classify(confirmedWorkItems: string[], openSuggestedWorkItems: string[]): Disposition {
  if (confirmedWorkItems.length > 0) return 'already-linked'
  if (openSuggestedWorkItems.length > 0) return 'link-existing'
  return 'new-candidate'
}

function buildCandidate(r: RemediationRecommendation, auditId: string): ProposedWorkItemCandidate {
  const type = candidateType(r.type)
  const verb = r.type === 'investigation' ? 'Investigar antes de actuar' : 'Remediar'
  const notes = [
    `From audit ${auditId}, finding ${r.findingId}.`,
    `Priority ${r.priority} (${r.priorityRationale}).`,
    `Type ${r.type}; severity ${r.severity}; confidence ${r.confidence}.`,
    `Impact: ${r.impact}`,
    `Risk of not acting: ${r.riskOfNotActing}`,
    `Effort: ${r.effort}`,
    `Recommendation: ${r.recommendation}`,
    `Evidence: ${r.evidence}`,
    `Provenance: ${r.provenance}`,
  ].join(' ')
  return {
    title: r.title,
    type,
    suggestedKnowledgeLevel: getLevelForType(type),
    expectedValue: `${verb}: ${r.impact}`,
    notes,
    sourceSignals: [auditId, r.findingId],
    dependencies: [],
  }
}

function buildHandoff(
  r: RemediationRecommendation,
  disposition: Disposition,
  auditId: string,
  targetInitiative: string | null,
  openSuggestedWorkItems: string[],
): string[] {
  switch (disposition) {
    case 'already-linked':
      return []
    case 'link-existing':
      return openSuggestedWorkItems.map((wi) => `kaddo audit link ${auditId} ${r.findingId} ${wi} --yes`)
    case 'new-candidate':
      return targetInitiative
        ? [
            `Add the proposed candidate to ${targetInitiative} candidates, then:`,
            `kaddo initiative materialize ${targetInitiative} <candidate-id>`,
          ]
        : [
            'Assign a target Initiative, add the proposed candidate to its candidates, then:',
            'kaddo initiative materialize <initiative-id> <candidate-id>',
          ]
  }
}

function toEntry(r: RemediationRecommendation, auditId: string, opts: PlanningProposalOptions): PlanningProposalEntry {
  const closed = opts.closedWorkItems
  // Drop closed (completed/archived) Work Items so they are never offered as link targets (WI-116).
  const openSuggested = closed ? r.suggestedWorkItems.filter((wi) => !closed.has(wi)) : [...r.suggestedWorkItems]
  const disposition = classify(r.confirmedWorkItems, openSuggested)
  const targetInitiative = opts.targetInitiative ?? null
  const targetEpic = opts.targetEpic ?? null
  return {
    findingId: r.findingId,
    disposition,
    title: r.title,
    type: r.type,
    priority: r.priority,
    severity: r.severity,
    confidence: r.confidence,
    category: r.category,
    evidence: r.evidence,
    provenance: r.provenance,
    confirmedWorkItems: [...r.confirmedWorkItems],
    suggestedWorkItems: openSuggested,
    ...(disposition === 'new-candidate' ? { candidate: buildCandidate(r, auditId) } : {}),
    targetInitiative,
    targetEpic,
    handoff: buildHandoff(r, disposition, auditId, targetInitiative, openSuggested),
  }
}

/**
 * Build a reviewable Planning integration proposal from the remediation recommendations of AUD-AI-C7. Pure and
 * deterministic: one entry per recommendation, ordered by priority then findingId. Writes nothing, never
 * re-analyzes, never creates or modifies a canonical Planning artifact and never applies a link. The Planning
 * association is proposed (never written); materialization stays a human-gated canonical operation.
 */
export function buildPlanningProposal(
  recs: RemediationRecommendations,
  opts: PlanningProposalOptions = {},
): PlanningProposal {
  const entries = recs.recommendations
    .map((r) => toEntry(r, recs.auditId, opts))
    .sort((a, b) => (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || a.findingId.localeCompare(b.findingId))
  return {
    auditId: recs.auditId,
    status: recs.status,
    coverage: recs.coverage,
    targetInitiative: opts.targetInitiative ?? null,
    targetEpic: opts.targetEpic ?? null,
    entries,
  }
}

const DISPOSITION_LABEL: Record<Disposition, string> = {
  'already-linked': 'Already linked',
  'link-existing': 'Link to existing Work Item(s)',
  'new-candidate': 'New Work Item Candidate',
}

/** Render the proposal as deterministic Markdown. Pure — same input, byte-identical output. */
export function renderPlanningProposal(proposal: PlanningProposal): string {
  const out: string[] = []
  out.push(`# Planning Integration Proposal — ${proposal.auditId}`)
  out.push('')
  out.push(`- **Status:** ${proposal.status}${proposal.coverage.complete ? '' : ' — ⚠️ coverage is incomplete; this is not a clean result'}`)
  out.push(`- **Target Initiative:** ${proposal.targetInitiative ?? '— unassigned'}`)
  out.push(`- **Target Epic:** ${proposal.targetEpic ?? '— unassigned'}`)
  out.push(`- **Entries:** ${proposal.entries.length}`)
  out.push('')
  out.push('> Proposal only — no canonical Planning artifact is created or modified. Materialize via the handoff below.')
  out.push('')
  if (proposal.entries.length === 0) {
    out.push('_No recommendations to turn into Planning proposals._', '')
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
  }
  for (const e of proposal.entries) {
    out.push(`## [${e.priority}] ${e.title} — ${DISPOSITION_LABEL[e.disposition]}`)
    out.push('')
    out.push(`- **Finding:** ${e.findingId}`)
    out.push(`- **Type / Priority:** ${e.type} / ${e.priority}`)
    out.push(`- **Severity / Confidence:** ${e.severity} / ${e.confidence}`)
    out.push(`- **Category:** ${e.category}`)
    out.push(`- **Approved Work Item links:** ${e.confirmedWorkItems.length ? e.confirmedWorkItems.join(', ') : '—'}`)
    out.push(`- **Suggested Work Items:** ${e.suggestedWorkItems.length ? e.suggestedWorkItems.join(', ') : '—'}`)
    if (e.candidate) {
      out.push('- **Proposed Work Item Candidate:**')
      out.push(`  - Title: ${e.candidate.title}`)
      out.push(`  - Type: ${e.candidate.type} (knowledge level ${e.candidate.suggestedKnowledgeLevel})`)
      out.push(`  - Expected value: ${e.candidate.expectedValue}`)
      out.push(`  - Source signals: ${e.candidate.sourceSignals.join(', ')}`)
      out.push(`  - Notes: ${e.candidate.notes}`)
    }
    out.push(`- **Proposed association:** Initiative ${e.targetInitiative ?? '— unassigned'}; Epic ${e.targetEpic ?? '— unassigned'}`)
    if (e.handoff.length) {
      out.push('- **Handoff (run manually to materialize):**')
      for (const line of e.handoff) out.push(`  - ${line}`)
    } else {
      out.push('- **Handoff:** — already linked; no action')
    }
    out.push('')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/**
 * Read a persisted run (by id, or the latest), build its remediation recommendations (AUD-AI-C7) and from them
 * a Planning integration proposal. Thin read-only IO wrapper — writes nothing and never mutates Planning.
 */
export function buildAuditPlanningProposal(dir: string, id?: string, opts: PlanningProposalOptions = {}): PlanningProposal {
  const recs = buildAuditRecommendations(dir, id)
  // Resolve the closed-Work-Item set from the index so closed items are never offered as link targets (WI-116).
  // A caller-supplied set takes precedence (keeps the pure builder's determinism under test).
  const closedWorkItems = opts.closedWorkItems ?? resolveClosedWorkItems(dir)
  return buildPlanningProposal(recs, { ...opts, closedWorkItems })
}

/** Build the set of closed (completed/archived) Work Item ids from the index. Read-only. */
function resolveClosedWorkItems(dir: string): ReadonlySet<string> {
  try {
    const { items } = getWorkItems(dir)
    return new Set(items.filter((i) => i.status === 'completed' || i.status === 'archived').map((i) => i.id))
  } catch {
    // If the index cannot be read, fail open: suggest as before rather than hiding valid links.
    return new Set()
  }
}
