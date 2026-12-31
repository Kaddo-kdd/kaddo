// State-aware baseline audit (INI-003, AUD-AI-C3).
//
// Turns Audit into a first-diagnosis / adoption capability: a baseline audit must run on a freshly
// configured project — even with no ADRs, Initiatives or Work Items — and must adapt its expectations
// to the project's lifecycle state (`new` / `pre-ai` / `legacy` / `ai-assisted`). Absences of knowledge
// are recorded HONESTLY as unknowns/risks (fed into coverage.notEvaluated / limitations), never silently
// omitted and never a clean result. Pure and read-only: it derives from Discover + config, never infers
// facts without evidence, never writes, and never executes an LLM — the interpretive risk read is the
// agent's job (legacy-modernization-assessment, AUD-AI-C1), ingested via AUD-AI-C2.

import type { ProjectState } from './config.js'
import type { ProjectDiscovery, KnowledgeRef } from './discovery.js'

export type BaselineExpectation = {
  state: ProjectState
  /** One line describing what the baseline aims to capture at this state. */
  summary: string
  /** Whether findings are expected to carry evidence at this state (`new` is aspirational → false). */
  requiresEvidence: boolean
  /** Extra dimensions emphasized at this state (e.g. criticality / change risk for legacy). */
  emphasis: string[]
}

/** What a baseline audit expects to capture, by project state. Pure. */
export function baselineExpectationsForState(state: ProjectState): BaselineExpectation {
  switch (state) {
    case 'new':
      return {
        state,
        summary: 'Aspirational baseline: outline the capabilities and structure to define; evidence not required yet.',
        requiresEvidence: false,
        emphasis: ['areas to define', 'intended capabilities'],
      }
    case 'legacy':
      return {
        state,
        summary: 'Legacy baseline: inventory what exists with evidence, plus criticality, change risk and unknowns.',
        requiresEvidence: true,
        emphasis: ['criticality', 'change risk', 'unknowns', 'operational dependencies'],
      }
    case 'ai-assisted':
      return {
        state,
        summary: 'Minimal baseline: the project already operates with Kaddo; surface residual gaps only.',
        requiresEvidence: true,
        emphasis: ['residual gaps'],
      }
    case 'pre-ai':
    default:
      return {
        state: 'pre-ai',
        summary: 'Existing-project baseline: inventory what exists with evidence; gaps are recorded as unknowns.',
        requiresEvidence: true,
        emphasis: ['existing capabilities', 'evidence gaps'],
      }
  }
}

export type BaselineUnknown = {
  /** Stable area slug, e.g. `decisions`, `capabilities`, `work-items`, `tests`, `ci`, `architecture`. */
  area: string
  /** Honest description of the observed absence (never invented). */
  description: string
  /** `risk` when the absence carries operational/change risk at this state, else `unknown`. */
  kind: 'unknown' | 'risk'
}

/** Light presence checks over the located knowledge refs (never semantic — Discover only locates). */
function has(knowledge: KnowledgeRef[], predicate: (k: KnowledgeRef) => boolean): boolean {
  return knowledge.some(predicate)
}

/**
 * Derive the baseline unknowns/risks from observable gaps in Discover + config. Pure: it only reports
 * real absences (no ADRs, no capabilities, no Work Items, no tests/CI, no architecture baseline), and
 * weights each as `risk` or `unknown` per state. For `new` projects every gap is an `unknown` (expected,
 * aspirational); for `legacy`, test/CI/decision gaps are `risk`; for `pre-ai`/`ai-assisted`, test/CI
 * gaps are `risk` and documentation gaps are `unknown`.
 */
export function baselineUnknowns(input: {
  state: ProjectState
  discovery: ProjectDiscovery
  knowledge?: KnowledgeRef[]
}): BaselineUnknown[] {
  const state = input.state
  const knowledge = input.knowledge ?? input.discovery.knowledge
  const configs = input.discovery.configs
  const out: BaselineUnknown[] = []

  // For `new`, absences are expected: everything is an aspirational `unknown`, never a `risk`.
  const riskWhen = (legacyOrPreAi: boolean): 'unknown' | 'risk' => {
    if (state === 'new') return 'unknown'
    return legacyOrPreAi ? 'risk' : 'unknown'
  }

  const hasDecisions = has(knowledge, (k) => k.type === 'adr' || k.type === 'decision' || k.path.includes('tech/decisions'))
  const hasCapabilities = has(knowledge, (k) => k.type === 'capability' || k.path.includes('product/capabilities'))
  const hasWorkItems = has(knowledge, (k) => k.layer === 'delivery' && k.path.includes('work-items'))
  const hasArchitecture = has(knowledge, (k) => k.path.includes('tech/current-state') || k.path.includes('tech/architecture'))

  if (!hasArchitecture) {
    out.push({ area: 'architecture', kind: 'unknown', description: 'No architecture baseline (knowledge/tech/current-state.md) was found; structure is unknown.' })
  }
  if (!hasCapabilities) {
    out.push({ area: 'capabilities', kind: 'unknown', description: 'No capability inventory (knowledge/product/capabilities.md) was found; the system’s capabilities are undocumented.' })
  }
  if (!hasDecisions) {
    out.push({ area: 'decisions', kind: riskWhen(state === 'legacy'), description: 'No architecture decisions (ADRs) were found; prior decisions and their rationale are unknown.' })
  }
  if (!hasWorkItems) {
    out.push({ area: 'work-items', kind: 'unknown', description: 'No Work Items were found; delivery history/intent is not yet captured in Kaddo.' })
  }
  if (!configs.test) {
    out.push({ area: 'tests', kind: riskWhen(true), description: 'No test configuration was detected; untested code carries change risk.' })
  }
  if (!configs.ci) {
    out.push({ area: 'ci', kind: riskWhen(true), description: 'No CI configuration was detected; changes are not validated automatically.' })
  }

  return out
}

/** Render baseline unknowns into coverage/limitation strings for buildAuditRun (honest, never a clean result). */
export function baselineCoverage(unknowns: BaselineUnknown[]): { notEvaluated: string[]; limitations: string[] } {
  return {
    notEvaluated: unknowns.map((u) => `${u.area} (${u.kind}: not evaluated — no source)`),
    limitations: unknowns.map((u) => `[baseline ${u.kind}] ${u.description}`),
  }
}
