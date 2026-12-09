// WI-097 (EP-001 / INI-001, candidate AUD-C8) — `kaddo audit run`: the first user-facing audit command. It
// wires the whole engine end-to-end with real tools: Discover → resolveAuditScope → runAudit (real analyzers
// via execaRunner) → correlateFindings (inline) → renderAuditReport → writeAuditArtifacts (.kaddo/audits).
//
// The orchestration is a pure-ish function (performAuditRun) with INJECTED dependencies (command runner, cwd,
// confirm, clock, id) so the whole flow is testable without spawning processes or writing the real repo. The
// canonical report under knowledge/tech/audits is opt-in (--publish) and written ONLY after human confirmation
// — the default run writes derived artifacts only. Findings never fail the command; only a run that failed to
// execute (all tools failed) or a usage error does.

import fs from 'node:fs'
import path from 'node:path'
import {
  discoverProject,
  resolveAuditScope,
  createDependencyAnalyzer,
  createTypescriptAnalyzer,
  execaRunner,
  runAudit,
  correlateFindings,
  renderAuditReport,
  writeAuditArtifacts,
  serializeAuditRun,
  nextAuditRunId,
  readAuditRun,
  listAuditRuns,
  getAuditView,
  queryAuditFindings,
  getWorkItemForEdit,
  linkAuditFinding,
  previewAuditPlan,
  compareAuditRuns,
  executeAudit,
  buildAuditHandoff,
  buildConsultativeReport,
  buildAuditRecommendations,
  renderRemediationRecommendations,
  buildAuditPlanningProposal,
  renderPlanningProposal,
  receiveAgentFindings,
  type AgentFindingInput,
  type AuditRun,
  type AuditFinding,
  type AuditRunSummary,
  type AuditFindingFilters,
  type CommandRunner,
  type DiscoveredModuleRef,
  type FindingSeverity,
  type FindingConfidence,
} from '../core.js'

/** Explicit approval is required; the revision read before writing detects intervening edits. */
export function runAuditLinkCommand(runId: string, findingId: string, workItemId: string, opts: { yes?: boolean }): void {
  try {
    if (!opts.yes) throw new Error('Pass --yes to confirm this association.')
    const dir = cwd()
    const wi = getWorkItemForEdit(dir, workItemId)
    const result = linkAuditFinding(dir, { runId, findingId, workItemId, expectedRevision: wi.revision, confirmed: true })
    process.stdout.write(result.changed ? `Linked ${findingId} to ${workItemId}.\n` : `Already linked.\n`)
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 2
  }
}
import { discoverKnowledge } from '../services/knowledge-artifacts.js'
import { loadOwners } from '../services/owners.js'
import { cwd } from '../utils/fs.js'
import { confirm } from '../utils/ui.js'

export type AuditRunOptions = {
  module?: string[]
  paths?: string[]
  json?: boolean
  publish?: boolean
  yes?: boolean
}

export type AuditRunDeps = {
  dir: string
  /** Injected command runner for the analyzers (default: execaRunner). */
  run: CommandRunner
  /** Asked only for --publish without --yes, on a TTY. */
  confirm: () => Promise<boolean>
  /** ISO timestamp for the run (injected for determinism in tests). */
  createdAt: string
  /** Allocates the next run id (default: nextAuditRunId over .kaddo/audits). */
  idFor: (dir: string) => string
  /** Whether stdout is a TTY — gates the --publish prompt. */
  hasTty: boolean
  /** Package manager override; defaults to the one Discover detected. */
  packageManager?: string
}

export type AuditRunResult = {
  run: AuditRun
  jsonPath: string
  reportPath: string
  /** Set only when the canonical report was written (--publish, confirmed). */
  publishedPath?: string
  report: string
}

const CANONICAL_AUDITS_DIR = path.join('knowledge', 'tech', 'audits')

function writeCanonicalReport(dir: string, id: string, report: string): string {
  const d = path.join(dir, CANONICAL_AUDITS_DIR)
  fs.mkdirSync(d, { recursive: true })
  const file = path.join(d, `${id}.md`)
  fs.writeFileSync(file, report)
  return file
}

/**
 * Run the full audit pipeline with injected dependencies. Throws on a usage error (ambiguous scope / unknown
 * module, from resolveAuditScope) before running anything. The canonical report is written only when
 * `publish` is set AND confirmed (or `yes`); otherwise only derived artifacts under .kaddo/audits are written.
 */
export async function performAuditRun(opts: AuditRunOptions, deps: AuditRunDeps): Promise<AuditRunResult> {
  const dir = deps.dir
  const { run, jsonPath, reportPath, report } = await executeAudit(dir, opts, deps)

  let publishedPath: string | undefined
  if (opts.publish) {
    const approved = opts.yes ? true : deps.hasTty ? await deps.confirm() : false
    if (approved) publishedPath = writeCanonicalReport(dir, run.id, report)
  }

  return { run, jsonPath, reportPath, publishedPath, report }
}

function printSummary(result: AuditRunResult): void {
  const { run } = result
  const confirmed = run.findings.filter((f) => f.confidence === 'confirmed').length
  const inferences = run.findings.length - confirmed
  const statusLabel = run.status === 'completed' ? run.status : `${run.status} (coverage incomplete)`
  process.stdout.write(
    [
      `Audit ${run.id} — ${statusLabel}`,
      `Findings: ${run.findings.length} (confirmed: ${confirmed}, inferences: ${inferences})`,
      run.coverage.notEvaluated.length ? `Not evaluated: ${run.coverage.notEvaluated.join(', ')}` : 'Coverage: complete',
      `Report: ${result.reportPath}`,
      result.publishedPath ? `Published: ${result.publishedPath}` : 'Canonical report: not published (use --publish)',
      '',
    ].join('\n'),
  )
}

/** CLI action for `kaddo audit run`. Builds real deps and prints; findings never set a non-zero exit. */
export async function runAuditRunCommand(opts: AuditRunOptions): Promise<void> {
  const deps: AuditRunDeps = {
    dir: cwd(),
    run: execaRunner,
    confirm: async () => {
      const answer = await confirm({ message: 'Write the canonical report under knowledge/tech/audits/?', initialValue: false })
      return answer === true
    },
    createdAt: new Date().toISOString(),
    idFor: nextAuditRunId,
    hasTty: Boolean(process.stdout.isTTY),
  }

  try {
    const result = await performAuditRun(opts, deps)
    if (opts.json) {
      process.stdout.write(serializeAuditRun(result.run))
    } else {
      printSummary(result)
    }
    process.exitCode = result.run.status === 'failed' ? 1 : 0
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`)
    process.exitCode = 2
  }
}

// ── kaddo audit report (WI-098, AUD-C9) — read-only query over persisted runs ─────────────────────────────

export type AuditReportOptions = {
  id?: string
  list?: boolean
  severity?: string
  category?: string
  confidence?: string
  module?: string[]
  json?: boolean
  consultative?: boolean
}

export type AuditReportDeps = { dir: string }

export type AuditReportResult =
  | { kind: 'list'; runs: AuditRunSummary[] }
  | { kind: 'run'; run: AuditRun; findings: AuditFinding[] }

const SEVERITIES: FindingSeverity[] = ['critical', 'high', 'medium', 'low', 'info']
const CONFIDENCES: FindingConfidence[] = ['confirmed', 'likely', 'inferred']

function parseList(value: string | undefined): string[] | undefined {
  if (!value) return undefined
  const parts = value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  return parts.length ? parts : undefined
}

function validateEnum<T extends string>(values: string[] | undefined, allowed: readonly T[], label: string): T[] | undefined {
  if (!values) return undefined
  for (const v of values) {
    if (!allowed.includes(v as T)) {
      throw new Error(`Invalid ${label} "${v}". Valid values: ${allowed.join(', ')}.`)
    }
  }
  return values as T[]
}

/**
 * Read-only query over persisted audit runs. With `list`, returns run summaries. Otherwise reads one run (by
 * id, or the latest) and returns its filtered findings. Throws on a missing id/no audits; never writes.
 */
export function performAuditReport(opts: AuditReportOptions, deps: AuditReportDeps): AuditReportResult {
  const dir = deps.dir
  const runs = listAuditRuns(dir)

  if (opts.list) return { kind: 'list', runs }

  const id = opts.id ?? runs.at(-1)?.id
  if (!id) throw new Error('No audits found. Run `kaddo audit run` first.')
  if (!/^AUD-\d+$/.test(id)) throw new Error('Invalid audit id.')

  const { run, findings: correlated } = getAuditView(dir, id)

  // Resolve --module to path prefixes via the Discover inventory.
  let pathPrefix: string[] | undefined
  if (opts.module?.length) {
    const modules = discoverProject(dir, { createdAt: run.createdAt }).modules
    pathPrefix = opts.module.map((m) => {
      const match = modules.find((x) => x.name === m || x.path.split('/').pop() === m || x.name.split('/').pop() === m)
      return match ? match.path : m
    })
  }

  const filters: AuditFindingFilters = {
    severity: validateEnum(parseList(opts.severity), SEVERITIES, 'severity'),
    confidence: validateEnum(parseList(opts.confidence), CONFIDENCES, 'confidence'),
    category: parseList(opts.category),
    ...(pathPrefix ? { pathPrefix } : {}),
  }

  return { kind: 'run', run, findings: queryAuditFindings(correlated, filters) }
}

function printRunList(runs: AuditRunSummary[]): void {
  if (runs.length === 0) {
    process.stdout.write('No audits found.\n')
    return
  }
  for (const r of runs) {
    process.stdout.write(`${r.id}  ${r.createdAt}  ${r.status}  findings: ${r.total} (confirmed: ${r.confirmed}, inferences: ${r.inferences})\n`)
  }
}

function printFindings(run: AuditRun, findings: AuditFinding[]): void {
  process.stdout.write(`Audit ${run.id} — ${run.status} — showing ${findings.length} of ${run.findings.length} finding(s)\n`)
  for (const f of findings) {
    const loc = f.location?.file ? ` ${f.location.file}${typeof f.location.line === 'number' ? `:${f.location.line}` : ''}` : ''
    process.stdout.write(`  ${f.id} [${f.severity}/${f.confidence}] ${f.category}: ${f.title}${loc}\n`)
    const approved = (f as import('../core/audit-correlation.js').CorrelatedFinding).correlation?.confirmedWorkItems
    if (approved?.length) process.stdout.write(`    Approved Work Item links: ${approved.join(', ')}\n`)
  }
}

/** CLI action for `kaddo audit report`. Read-only; a usage error (bad id/filter) sets a non-zero exit. */
export function runAuditReportCommand(idArg: string | undefined, opts: Omit<AuditReportOptions, 'id'>): void {
  try {
    // Consultative report (WI-112, AUD-AI-C6): render the full consultative assessment for one run. Read-only;
    // renders the whole run (finding filters do not apply) and never writes canonical knowledge.
    if (opts.consultative) {
      const { run, report } = buildConsultativeReport(cwd(), idArg)
      process.stdout.write(opts.json ? JSON.stringify({ id: run.id, status: run.status, report }, null, 2) + '\n' : report)
      process.exitCode = 0
      return
    }
    const result = performAuditReport({ ...opts, id: idArg }, { dir: cwd() })
    if (opts.json) {
      if (result.kind === 'list') process.stdout.write(JSON.stringify(result.runs, null, 2) + '\n')
      else process.stdout.write(JSON.stringify(result.findings, null, 2) + '\n')
    } else if (result.kind === 'list') {
      printRunList(result.runs)
    } else {
      printFindings(result.run, result.findings)
    }
    process.exitCode = 0
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`)
    process.exitCode = 2
  }
}

export function runAuditPlanCommand(id: string | undefined, opts: { json?: boolean }): void {
  try {
    const result = performAuditReport({ id }, { dir: cwd() })
    if (result.kind !== 'run') throw new Error('An audit run is required.')
    const plan = previewAuditPlan(result.run, result.findings as import('../core/audit-correlation.js').CorrelatedFinding[])
    if (opts.json) process.stdout.write(JSON.stringify(plan, null, 2) + '\n')
    else {
      process.stdout.write(`Audit ${plan.auditId} — ${plan.status}${plan.coverage.complete ? '' : ' (coverage incomplete)'}\n`)
      if (plan.coverage.notEvaluated.length) process.stdout.write(`Not evaluated: ${plan.coverage.notEvaluated.join(', ')}\n`)
      for (const action of plan.actions) process.stdout.write(`  ${action.findingId} [${action.severity}/${action.confidence}] ${action.title} — ${action.action}\n    Evidence: ${action.evidence}\n    Recommendation: ${action.recommendation}\n    Approved: ${action.confirmedWorkItems.join(', ') || '—'}; suggested: ${action.suggestedWorkItems.join(', ') || '—'}\n`)
    }
  } catch (error) { process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`); process.exitCode = 2 }
}

// ── kaddo audit recommend (WI-113, AUD-AI-C7) — evidence-based remediation recommendations (read-only) ──────

/** CLI action for `kaddo audit recommend [id]`. Read-only: builds prioritized recommendations, mutates nothing. */
export function runAuditRecommendCommand(id: string | undefined, opts: { json?: boolean }): void {
  try {
    const result = buildAuditRecommendations(cwd(), id)
    if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    else process.stdout.write(renderRemediationRecommendations(result))
    process.exitCode = 0
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 2
  }
}

export function runAuditProposeCommand(
  id: string | undefined,
  opts: { json?: boolean; initiative?: string; epic?: string },
): void {
  try {
    const result = buildAuditPlanningProposal(cwd(), id, {
      ...(opts.initiative ? { targetInitiative: opts.initiative } : {}),
      ...(opts.epic ? { targetEpic: opts.epic } : {}),
    })
    if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    else process.stdout.write(renderPlanningProposal(result))
    process.exitCode = 0
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 2
  }
}

export function runAuditCompareCommand(beforeId: string, afterId: string, opts: { json?: boolean }): void {
  try {
    if (!/^AUD-\d+$/.test(beforeId) || !/^AUD-\d+$/.test(afterId)) throw new Error('Invalid audit id.')
    const before = readAuditRun(cwd(), beforeId), after = readAuditRun(cwd(), afterId)
    if (!before || !after) throw new Error('Audit not found or unreadable.')
    const comparison = compareAuditRuns(before, after)
    if (opts.json) process.stdout.write(JSON.stringify(comparison, null, 2) + '\n')
    else {
      process.stdout.write(`Audit comparison: ${beforeId} → ${afterId}\n`)
      for (const warning of comparison.warnings) process.stdout.write(`Warning: ${warning}\n`)
      for (const entry of comparison.entries) {
        process.stdout.write(`  ${entry.id}: ${entry.classification}${entry.reason ? ` — ${entry.reason}` : ''}\n`)
        for (const field of entry.changes ?? []) {
          const key = field as 'severity' | 'confidence' | 'status' | 'evidence'
          process.stdout.write(`    ${field}: ${entry.before?.[key]} → ${entry.after?.[key]}\n`)
        }
      }
    }
  } catch (error) { process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`); process.exitCode = 2 }
}

// ── kaddo audit handoff (WI-110, AUD-AI-C5) — build the AI-assisted audit handoff (read-only) ──────────────

export type AuditHandoffOptions = { module?: string[]; paths?: string[]; json?: boolean }

/** CLI action for `kaddo audit handoff`. Read-only: builds a provider-agnostic handoff, writes nothing. */
export function runAuditHandoffCommand(opts: AuditHandoffOptions): void {
  try {
    const handoff = buildAuditHandoff(cwd(), { module: opts.module, paths: opts.paths })
    if (opts.json) process.stdout.write(JSON.stringify(handoff, null, 2) + '\n')
    else process.stdout.write(handoff.text + '\n')
    process.exitCode = 0
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 2
  }
}

// ── kaddo audit ingest (WI-110, AUD-AI-C5) — receive agent findings into the Audit contract ────────────────

export type AuditIngestOptions = {
  module?: string[]
  paths?: string[]
  agent?: string
  mergeWith?: string
  json?: boolean
}

/** CLI action for `kaddo audit ingest <file>`. Receives agent findings; a derived write under .kaddo/audits. */
export function runAuditIngestCommand(file: string, opts: AuditIngestOptions): void {
  try {
    const raw = fs.readFileSync(file, 'utf8')
    let parsed: unknown
    try { parsed = JSON.parse(raw) } catch { throw new Error(`Could not parse JSON from "${file}".`) }
    // Accept either a bare array of findings or { findings: [...], notEvaluated?: [...] }.
    const findings = (Array.isArray(parsed) ? parsed : (parsed as { findings?: unknown })?.findings) as AgentFindingInput[]
    if (!Array.isArray(findings)) throw new Error('Expected a JSON array of findings, or an object with a `findings` array.')
    const notEvaluated = Array.isArray(parsed) ? undefined : (parsed as { notEvaluated?: string[] }).notEvaluated

    const result = receiveAgentFindings(cwd(), {
      findings,
      ...(opts.module ? { module: opts.module } : {}),
      ...(opts.paths ? { paths: opts.paths } : {}),
      ...(opts.agent ? { agentName: opts.agent } : {}),
      ...(notEvaluated ? { notEvaluated } : {}),
      ...(opts.mergeWith ? { mergeWithRunId: opts.mergeWith } : {}),
      createdAt: new Date().toISOString(),
    })

    if (opts.json) {
      process.stdout.write(JSON.stringify({
        run: result.run, jsonPath: result.jsonPath, reportPath: result.reportPath,
        invalid: result.invalid, duplicates: result.duplicates,
      }, null, 2) + '\n')
    } else {
      const { run } = result
      const confirmed = run.findings.filter((f) => f.confidence === 'confirmed').length
      process.stdout.write([
        `Ingested agent findings into ${run.id} — ${run.status}${run.coverage.complete ? '' : ' (coverage incomplete)'}`,
        `Findings: ${run.findings.length} (confirmed: ${confirmed}, non-confirmed: ${run.findings.length - confirmed})`,
        result.invalid.length ? `Invalid (skipped): ${result.invalid.length} — ${result.invalid.map((i) => `#${i.index}: ${i.reason}`).join('; ')}` : 'Invalid: none',
        result.duplicates.length ? `Duplicates (kept first): ${result.duplicates.map((d) => `${d.id} (${d.droppedSource}→${d.keptSource})`).join(', ')}` : 'Duplicates: none',
        run.coverage.notEvaluated.length ? `Not evaluated: ${run.coverage.notEvaluated.join(', ')}` : 'Coverage: complete',
        `Report: ${result.reportPath}`,
        '',
      ].join('\n'))
    }
    process.exitCode = 0
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 2
  }
}
