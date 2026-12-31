// Audit Agent Handoff — deterministic Core surface (INI-003, AUD-AI-C5).
//
// Two provider-agnostic surfaces that bridge the CLI/MCP and ANY LLM environment, without executing an
// LLM inside the CLI/Admin or binding a fixed provider (SC-09):
//  - buildAuditHandoff(): assembles a copyable handoff to START an AI-assisted audit — project context,
//    the canonical `audit-agent` and its assessment skills (AUD-AI-C1), the resolved scope, the
//    assessment dimensions, and the expected structured-finding shape that round-trips into the shared
//    Audit contract via AUD-AI-C2. It is pure and read-only: no secrets, no absolute paths, no source
//    code — the same safety boundary as buildImplementationHandoff (VS-110).
//  - receiveAgentFindings(): RECEIVES the agent's structured findings back into the Audit contract,
//    validating/normalizing via ingestAgentFindings and persisting an AuditRun via the existing writer.
//    An AI finding NEVER auto-becomes confirmed, and coverage gaps stay honest (partial, never clean).
//
// No parallel audit engine: scope resolution, the finding contract, ingestion and persistence are all
// the existing Core surfaces (INI-001, AUD-AI-C2). This Core builder is reusable by other interfaces
// (the admin-server adapter, for AUD-ADMIN-C3 of INI-002) without duplicating logic.

import { discoverProject } from './discovery.js'
import { resolveAuditScope } from './audit-scope.js'
import { loadConfig } from './config.js'
import { nextAuditRunId, readAuditRun, type AuditRun, type AuditScope } from './audit.js'
import { renderAuditReport, writeAuditArtifacts } from './audit-report.js'
import {
  ingestAgentFindings,
  buildAgentAuditRun,
  type AgentFindingInput,
  type IngestInvalidFinding,
  type IngestDuplicate,
} from './audit-ingest.js'

// --- Constants ---------------------------------------------------------------

const RECOMMENDED_AGENT = 'audit-agent'
/** The assessment skills the audit-agent applies, one per dimension (AUD-AI-C1). */
const ASSESSMENT_SKILLS = [
  'architecture-assessment',
  'code-quality-assessment',
  'security-assessment',
  'reliability-testing-assessment',
  'legacy-modernization-assessment',
] as const
const ASSESSMENT_DIMENSIONS = [
  'Architecture',
  'Code Quality',
  'Security',
  'Reliability & Testing',
  'Legacy & Modernization',
] as const
/** A fixed, non-rendered discovery timestamp so the handoff text is deterministic for the same repo. */
const DISCOVERY_SENTINEL = '1970-01-01T00:00:00.000Z'

// --- Types -------------------------------------------------------------------

export type AuditHandoff = {
  projectName: string
  projectState: string
  scope: AuditScope
  recommendedAgent: string
  recommendedSkills: string[]
  dimensions: string[]
  /** Copyable, agent-agnostic instructions. Contains no secrets, absolute paths or source code. */
  text: string
}

export type ReceiveAgentFindingsResult = {
  run: AuditRun
  jsonPath: string
  reportPath: string
  /** Agent findings that failed validation and were NOT included. */
  invalid: IngestInvalidFinding[]
  /** Dedup collisions (dropped duplicates), so corroboration is shown without promotion. */
  duplicates: IngestDuplicate[]
}

// --- Scope description --------------------------------------------------------

function describeScope(scope: AuditScope): string {
  switch (scope.kind) {
    case 'project': return 'the whole project'
    case 'module': return `modules: ${[...scope.modules].sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).join(', ')}`
    case 'paths': return `paths: ${[...scope.paths].sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).join(', ')}`
  }
}

function resolveScope(dir: string, opts: { module?: string[]; paths?: string[] }): AuditScope {
  const discovery = discoverProject(dir, { createdAt: DISCOVERY_SENTINEL })
  const modules = discovery.modules.map((m) => ({ name: m.name, path: m.path }))
  return resolveAuditScope({ modules: opts.module, paths: opts.paths }, modules)
}

// --- Outbound handoff builder ------------------------------------------------

/**
 * Build the handoff a human copies into any LLM environment to start an AI-assisted audit. It never
 * executes an LLM, connects to a provider, or requires a Kaddo LLM credential. Deterministic: the same
 * repository and scope selection produce byte-identical text. Contains no secrets, absolute paths or
 * source code — only knowledge and instructions.
 */
export function buildAuditHandoff(dir: string, opts: { module?: string[]; paths?: string[] } = {}): AuditHandoff {
  const config = loadConfig(dir)
  const projectName = config?.project.name ?? 'this project'
  const projectState = config?.project.state ?? 'pre-ai'
  const scope = resolveScope(dir, opts)

  const lines: string[] = [
    `Run an AI-assisted technical audit of project "${projectName}" (state: ${projectState}) using Kaddo.`,
    '',
    `Use the canonical ${RECOMMENDED_AGENT} and its assessment skills (via Kaddo MCP or skills),`,
    'with access to this repository:',
    ...ASSESSMENT_SKILLS.map((s) => `  - ${s}`),
    '',
    'This handoff is provider-agnostic: Kaddo does not execute an LLM and binds no provider. Bring your',
    'own LLM environment. The handoff INFORMS and INSTRUCTS — it never connects to a provider or reveals',
    'secrets. It contains no secrets, absolute paths or source code; read the real code yourself.',
    '',
    `--- Scope ---`,
    '',
    `Audit ${describeScope(scope)}. Stay within this scope; record anything out of scope as not evaluated.`,
    '',
    '--- Context Assembly ---',
    '',
    'Before assessing, assemble context proportionally from these sources:',
    '',
    '1. Discover inventory and `.kaddo/context-pack.md`: languages, dependencies, modules, interfaces.',
    '2. Knowledge: business, product, tech and delivery knowledge relevant to the scope, plus existing',
    '   baselines (architecture-agent, security-agent, legacy-agent) when present.',
    '3. Repository Context: existing patterns, file structure, test and config conventions in scope.',
    '',
    'Distinguish observed / documented / inference / unknown. Where a baseline is missing, say so and',
    'assess only what is observable — never invent structure or claims.',
    '',
    '--- Assessment Dimensions ---',
    '',
    'Apply each assessment skill as an evaluative lens and produce structured findings for these',
    `dimensions: ${ASSESSMENT_DIMENSIONS.join(', ')}.`,
    '',
    '--- Expected Output (structured findings) ---',
    '',
    'Return a JSON array of findings. Each finding MUST carry these fields so Kaddo integrates them',
    'without reshaping (compatible with the shared Audit contract, AUD-AI-C2):',
    '',
    '- `category` — the assessment dimension slug (e.g. architecture, code-quality, security,',
    '  reliability-testing, legacy-modernization).',
    '- `title` — one concise line naming the finding.',
    '- `evidence` — the concrete project signal observed (file reference, dependency, config, test gap).',
    '  Cite what you actually saw; do not paraphrase a signal into a claim.',
    '- `recommendation` — what to do about it.',
    '- `severity` — one of: critical | high | medium | low | info.',
    '- `confidence` — one of: confirmed | likely | inferred. Confidence is INDEPENDENT of severity.',
    '- `location` — optional `{ file?, line?, symbol? }`; omit fields you cannot determine (never guess).',
    '- `provenance` — optional; where the signal came from. Defaults to `agent:<agentName>`.',
    '- `description`, `technicalImpact`, `operationalImpact`, `effort` — optional context.',
    '- `fingerprint` — optional stable discriminator for the id; defaults to the normalized title.',
    '- `limits` — optional: what you could NOT assess for this finding (folded into coverage).',
    '',
    '--- Honesty Rules ---',
    '',
    '- Never present an inference as a confirmed fact: severity and confidence are separate dimensions.',
    '- A finding you report is NOT a confirmed vulnerability; Kaddo keeps every received finding `open`',
    '  and never promotes its confidence by corroboration.',
    '- Record what you did not or could not evaluate (per-finding `limits`, or the areas below) so',
    '  coverage stays honest — a gap makes the run partial, never a clean result.',
    '',
    '--- Returning Results ---',
    '',
    'Save the findings array as a JSON file and hand it back to Kaddo with:',
    '',
    '    kaddo audit ingest <findings.json>',
    '',
    'or the `kaddo_audit_ingest` MCP tool. Then review the received findings (with their evidence,',
    'provenance, confidence and coverage) via `kaddo audit report`. Kaddo never auto-confirms a finding',
    'and never modifies code or canonical knowledge without a separate, explicitly authorized action.',
  ]

  return {
    projectName,
    projectState,
    scope,
    recommendedAgent: RECOMMENDED_AGENT,
    recommendedSkills: [...ASSESSMENT_SKILLS],
    dimensions: [...ASSESSMENT_DIMENSIONS],
    text: lines.join('\n'),
  }
}

// --- Inbound receive / import ------------------------------------------------

/**
 * Receive the agent's structured findings back into the Audit contract. Validates and normalizes them
 * via ingestAgentFindings (source `agent`, status `open`, confidence preserved-not-promoted), builds an
 * AuditRun via buildAgentAuditRun (coverage gaps → partial), and persists the derived artifacts under
 * .kaddo/audits/. Optionally merges against a prior run's findings (first occurrence wins), surfacing
 * dedup collisions rather than silently fusing provenance. Never confirms a finding.
 */
export function receiveAgentFindings(dir: string, input: {
  findings: AgentFindingInput[]
  module?: string[]
  paths?: string[]
  agentName?: string
  notEvaluated?: string[]
  createdAt: string
  idFor?: (dir: string) => string
  /** Optional: merge the agent findings against this prior run's findings/tools (first wins). */
  mergeWithRunId?: string
}): ReceiveAgentFindingsResult {
  if (!Array.isArray(input.findings)) throw new Error('Agent findings must be a JSON array.')
  const scope = resolveScope(dir, { module: input.module, paths: input.paths })

  const existingRun = input.mergeWithRunId ? readAuditRun(dir, input.mergeWithRunId) : null
  if (input.mergeWithRunId && !existingRun) throw new Error(`Audit ${input.mergeWithRunId} not found or unreadable.`)

  const ingested = ingestAgentFindings({
    findings: input.findings,
    ...(existingRun ? { existing: existingRun.findings } : {}),
    ...(input.agentName ? { agentName: input.agentName } : {}),
    ...(input.notEvaluated ? { notEvaluated: input.notEvaluated } : {}),
  })

  const id = (input.idFor ?? nextAuditRunId)(dir)
  if (!/^AUD-\d+$/.test(id)) throw new Error('Invalid generated audit ID.')

  const run = buildAgentAuditRun({
    id,
    createdAt: input.createdAt,
    scope,
    ingested,
    ...(input.agentName ? { agentName: input.agentName } : {}),
    ...(existingRun ? { previousRunId: existingRun.id, tools: existingRun.tools } : {}),
  })

  const report = renderAuditReport(run)
  const { jsonPath, reportPath } = writeAuditArtifacts(dir, run, { report })
  return { run, jsonPath, reportPath, invalid: ingested.invalid, duplicates: ingested.duplicates }
}
