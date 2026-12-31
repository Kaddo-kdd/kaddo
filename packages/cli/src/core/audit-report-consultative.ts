// WI-112 (EP-001 / INI-003, candidate AUD-AI-C6) — the Consultative Technical Assessment Report: a SECOND,
// PURE renderer over an already-built AuditRun that produces a report an architect or tech lead can act on
// (Executive Summary, per-dimension Technical Assessment, Risks, Strengths, Assessment Limitations).
//
// It is NOT a new engine and NEVER re-analyzes: it consumes a built run (and its correlated findings when
// provided), exactly like renderAuditReport, which stays untouched for existing consumers (SC-11). Honest by
// construction: it reuses the contract's separation of confirmed facts vs inferences, lists not-evaluated
// areas, marks a partial/failed run as incomplete coverage (never a clean result), surfaces agent findings
// with evidence/provenance/confidence WITHOUT promotion, and emits NO single global grade or certification.
// Deterministic: the same run renders byte-identical Markdown (fixed dimension order, stable finding order,
// all timestamps from run.createdAt). No LLM — the agent's interpretive narrative enters as findings (C2).

import type { AuditRun, AuditFinding } from './audit.js'
import { sortFindings, renderFinding, describeScope } from './audit-report.js'
import type { CorrelatedFinding } from './audit-correlation.js'
import { getAuditView, listAuditRuns } from './audit-query.js'

/**
 * The assessment dimensions of the consultative report (INI-003 §Scope), a superset of the five agent
 * assessment skills (AUD-AI-C1). Fixed order → deterministic rendering.
 */
export const ASSESSMENT_REPORT_DIMENSIONS = [
  'Architecture',
  'Code Quality',
  'Security',
  'Dependencies',
  'Reliability & Testing',
  'Maintainability',
  'Legacy & Modernization',
  'Knowledge & Documentation',
] as const

export type AssessmentDimension = (typeof ASSESSMENT_REPORT_DIMENSIONS)[number]

/** Normalize a free-form category/area token: lowercase, trim, collapse separators to single hyphens. */
function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_&]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

/**
 * Pure, deterministic mapping of a finding `category` to an assessment dimension. Agent findings already carry
 * a dimension slug as their category (AUD-AI-C1/C5); deterministic analyzers use `dependency`/`types`/`lint`.
 * An unmapped category returns null → it falls into an explicit "Other / Uncategorized" bucket, never dropped.
 */
export function dimensionForCategory(category: string): AssessmentDimension | null {
  const c = normalizeToken(category)
  switch (c) {
    case 'architecture': return 'Architecture'
    case 'code-quality':
    case 'types':
    case 'type':
    case 'lint': return 'Code Quality'
    case 'security': return 'Security'
    case 'dependencies':
    case 'dependency': return 'Dependencies'
    case 'reliability-testing':
    case 'reliability':
    case 'testing':
    case 'tests':
    case 'test': return 'Reliability & Testing'
    case 'maintainability': return 'Maintainability'
    case 'legacy-modernization':
    case 'legacy':
    case 'modernization': return 'Legacy & Modernization'
    case 'knowledge-documentation':
    case 'knowledge':
    case 'documentation':
    case 'docs': return 'Knowledge & Documentation'
    default: return null
  }
}

/** Best-effort mapping of a coverage `evaluated` area label to a dimension (honest, never invents findings). */
function dimensionForArea(area: string): AssessmentDimension | null {
  const a = area.toLowerCase()
  if (a.includes('dependen')) return 'Dependencies'
  if (a.includes('type')) return 'Code Quality'
  if (a.includes('lint')) return 'Code Quality'
  return dimensionForCategory(area)
}

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const

function hasCorrelationRisks(f: AuditFinding | CorrelatedFinding): f is CorrelatedFinding {
  return Array.isArray((f as CorrelatedFinding).correlation?.risks)
}

/**
 * Render a consultative report from an already-built run. When `correlated` is provided it is used (same
 * findings, enriched); otherwise run.findings. Pure and deterministic — writes nothing, never re-analyzes.
 */
export function renderConsultativeReport(run: AuditRun, correlated?: CorrelatedFinding[]): string {
  const findings: (AuditFinding | CorrelatedFinding)[] = correlated ?? run.findings
  const confirmed = findings.filter((f) => f.confidence === 'confirmed')
  const inferences = findings.filter((f) => f.confidence !== 'confirmed')
  const incomplete = run.status !== 'completed'

  // Group findings by dimension (pure, deterministic). Unmapped categories go to a single explicit bucket.
  const byDimension = new Map<AssessmentDimension | 'Other / Uncategorized', (AuditFinding | CorrelatedFinding)[]>()
  for (const f of findings) {
    const dim = dimensionForCategory(f.category) ?? 'Other / Uncategorized'
    const list = byDimension.get(dim) ?? []
    list.push(f)
    byDimension.set(dim, list)
  }

  // Dimensions with explicit coverage (findings present, or a coverage area maps to them). Used to tell
  // "evaluated, no findings" (a coverage-backed strength) apart from "not evaluated" (an honest gap).
  const evaluatedDims = new Set<AssessmentDimension>()
  for (const area of run.coverage.evaluated) {
    const d = dimensionForArea(area)
    if (d) evaluatedDims.add(d)
  }
  for (const dim of ASSESSMENT_REPORT_DIMENSIONS) {
    if ((byDimension.get(dim)?.length ?? 0) > 0) evaluatedDims.add(dim)
  }

  const severityCounts = SEVERITY_ORDER.map((s) => `${s} ${findings.filter((f) => f.severity === s).length}`).join(', ')

  const out: string[] = []
  out.push(`# Consultative Technical Assessment — ${run.id}`)
  out.push('')

  // ── Executive Summary (deterministic synthesis; no LLM, no global grade) ──
  out.push('## Executive Summary')
  out.push('')
  out.push(`- **Project state:** ${run.projectState ?? 'unknown'}`)
  out.push(`- **Scope:** ${describeScope(run.scope)}`)
  out.push(`- **Status:** ${run.status}${incomplete ? ' — ⚠️ coverage is incomplete; this is not a clean result' : ''}`)
  out.push(`- **Findings:** ${findings.length} (confirmed: ${confirmed.length}, inferences: ${inferences.length})`)
  out.push(`- **By severity:** ${severityCounts}`)
  const topConfirmed = sortFindings(confirmed).slice(0, 3)
  if (topConfirmed.length) {
    out.push('- **Top confirmed findings:**')
    for (const f of topConfirmed) out.push(`  - [${f.severity.toUpperCase()}] ${f.title} (${f.id})`)
  } else {
    out.push('- **Top confirmed findings:** none confirmed')
  }
  out.push(`- **Coverage:** ${run.coverage.complete ? 'complete' : `incomplete — ${run.coverage.notEvaluated.length} area(s) not evaluated (see Assessment Limitations)`}`)
  out.push('')

  // ── Technical Assessment by Dimension (compact index per dimension; honest "not evaluated") ──
  out.push('## Technical Assessment by Dimension')
  out.push('')
  for (const dim of ASSESSMENT_REPORT_DIMENSIONS) {
    out.push(`### ${dim}`)
    out.push('')
    const list = byDimension.get(dim) ?? []
    if (list.length === 0) {
      out.push(evaluatedDims.has(dim) ? '_Evaluated — no findings in scope._' : '_Not evaluated._', '')
      continue
    }
    const dimConfirmed = list.filter((f) => f.confidence === 'confirmed').length
    out.push(`_Findings: ${list.length} (confirmed: ${dimConfirmed}, inferences: ${list.length - dimConfirmed})_`)
    out.push('')
    for (const f of sortFindings(list)) {
      const loc = f.location?.file ? ` — \`${f.location.file}${typeof f.location.line === 'number' ? `:${f.location.line}` : ''}\`` : ''
      out.push(`- [${f.severity.toUpperCase()}/${f.confidence}] ${f.title}${loc} (${f.id})`)
    }
    out.push('')
  }
  const other = byDimension.get('Other / Uncategorized') ?? []
  if (other.length) {
    out.push('### Other / Uncategorized')
    out.push('')
    out.push(`_Findings whose category did not map to a known dimension: ${other.length}._`)
    out.push('')
    for (const f of sortFindings(other)) {
      out.push(`- [${f.severity.toUpperCase()}/${f.confidence}] (${f.category}) ${f.title} (${f.id})`)
    }
    out.push('')
  }

  // ── Facts and Inferences (full detail; reuses the existing finding renderer) ──
  out.push('## Facts (confirmed findings)')
  out.push('')
  if (confirmed.length === 0) out.push('_No confirmed findings._', '')
  else for (const f of sortFindings(confirmed)) out.push(renderFinding(f))

  out.push('## Inferences')
  out.push('')
  if (inferences.length === 0) out.push('_No inferences._', '')
  else for (const f of sortFindings(inferences)) out.push(renderFinding(f))

  // ── Risks: confirmed high/critical + documented correlation risks (coverage-qualified) ──
  out.push('## Risks')
  out.push('')
  const riskFindings = sortFindings(confirmed.filter((f) => f.severity === 'critical' || f.severity === 'high'))
  const correlationRisks = new Set<string>()
  for (const f of findings) if (hasCorrelationRisks(f)) for (const r of f.correlation.risks) correlationRisks.add(r)
  if (riskFindings.length === 0 && correlationRisks.size === 0) {
    out.push('_No high or critical confirmed risks in the evaluated scope._', '')
  } else {
    for (const f of riskFindings) out.push(`- [${f.severity.toUpperCase()}] ${f.title} (${f.id}) — ${dimensionForCategory(f.category) ?? 'Other / Uncategorized'}`)
    for (const r of [...correlationRisks].sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))) out.push(`- Documented risk related to a finding: ${r}`)
    out.push('')
  }

  // ── Strengths: ONLY coverage-backed (a dimension that was evaluated and has no findings) ──
  out.push('## Strengths')
  out.push('')
  const strengths = ASSESSMENT_REPORT_DIMENSIONS.filter((d) => evaluatedDims.has(d) && (byDimension.get(d)?.length ?? 0) === 0)
  if (strengths.length === 0) {
    out.push('_No coverage-backed strengths to report (a strength is only claimed for an evaluated area with no findings)._', '')
  } else {
    for (const d of strengths) out.push(`- ${d}: evaluated, no findings in scope.`)
    out.push('')
  }

  // ── Not evaluated + Assessment Limitations (honest coverage, never a clean result on a partial run) ──
  out.push('## Not evaluated')
  out.push('')
  if (run.coverage.notEvaluated.length === 0) out.push('_All declared areas were evaluated._', '')
  else { for (const area of [...run.coverage.notEvaluated].sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))) out.push(`- ${area}`); out.push('') }

  out.push('## Assessment Limitations')
  out.push('')
  if (incomplete) out.push('- Coverage is incomplete; this assessment is partial and is not a clean result.')
  const limitations = [...run.limitations].sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))
  if (limitations.length === 0 && !incomplete) out.push('_None recorded._', '')
  else { for (const lim of limitations) out.push(`- ${lim}`); out.push('') }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

export type ConsultativeReportResult = { run: AuditRun; report: string }

/**
 * Read a persisted run (by id, or the latest) and render its consultative report. Thin read-only IO wrapper
 * around renderConsultativeReport — reuses getAuditView (run + correlated findings); writes nothing.
 */
export function buildConsultativeReport(dir: string, id?: string): ConsultativeReportResult {
  const runId = id ?? listAuditRuns(dir).at(-1)?.id
  if (!runId) throw new Error('No audits found. Run `kaddo audit run` first.')
  if (!/^AUD-\d+$/.test(runId)) throw new Error('Invalid audit id.')
  const { run, findings } = getAuditView(dir, runId)
  return { run, report: renderConsultativeReport(run, findings) }
}
