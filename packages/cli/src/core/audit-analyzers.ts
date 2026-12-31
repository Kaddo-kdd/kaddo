// WI-093 (EP-001 / INI-001, candidate AUD-C5) — concrete TypeScript analyzers for the audit flow: one for
// dependencies (the package manager's `audit`) and one for code (the `tsc` compiler diagnostics). Both
// implement the Analyzer interface (WI-092) and produce evidence-backed AuditFindings (WI-090).
//
// The external-tool invocation is INJECTABLE (a CommandRunner), so the output→findings mapping is pure and
// deterministic and is tested against captured tool output, never a spawned process. Honest by construction:
// a tool fact is `confirmed` (never upgraded past what the tool supports), every finding carries evidence
// and provenance, a missing or broken tool is surfaced as a failure (→ partial coverage via the
// orchestrator), and a non-zero exit that still yields valid findings (e.g. `audit` finding vulnerabilities)
// is NOT treated as a failure.

import { execa } from 'execa'
import fs from 'node:fs'
import path from 'node:path'
import { stableFindingId, type AuditFinding, type FindingSeverity, type AuditScope } from './audit.js'
import type { Analyzer, AnalyzerContext, AnalyzerResult } from './audit-orchestrator.js'

export type CommandResult = { stdout: string; stderr: string; exitCode: number }
/** Injectable command runner. The default (execaRunner) shells out; tests pass a stub returning fixtures. */
export type CommandRunner = (command: string, args: string[], options?: { cwd?: string }) => Promise<CommandResult>

/**
 * Injectable tool-presence check (AUD-AI-C4). Returns true when the command can be resolved WITHOUT running
 * it; the default (toolOnPath) resolves against PATH. Tests pass a stub to simulate a missing tool. The
 * availability discipline NEVER installs a tool — an absent one is recorded as skipped (partial coverage).
 */
export type ToolPresence = (command: string) => boolean

/** Default runner over execa. `reject: false` so a non-zero exit (e.g. audit found vulns) does not throw. */
export const execaRunner: CommandRunner = async (command, args, options) => {
  const res = await execa(command, args, { cwd: options?.cwd, reject: false })
  return {
    stdout: typeof res.stdout === 'string' ? res.stdout : '',
    stderr: typeof res.stderr === 'string' ? res.stderr : '',
    exitCode: res.exitCode ?? 1,
  }
}

/**
 * Default tool-presence check: resolve `command` against PATH (plus PATHEXT on Windows) by stat, never by
 * executing it. An absolute path is checked directly. This is the availability discipline for AUD-AI-C4: we
 * only ask whether a tool exists — we never install or invoke it to find out.
 */
export const toolOnPath: ToolPresence = (command) => {
  if (!command) return false
  if (path.isAbsolute(command) || command.includes('/') || command.includes('\\')) {
    try { return fs.statSync(command).isFile() } catch { return false }
  }
  const envPath = process.env.PATH ?? process.env.Path ?? ''
  const dirs = envPath.split(path.delimiter).filter(Boolean)
  const exts = process.platform === 'win32'
    ? (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM').split(';').map(e => e.trim()).filter(Boolean)
    : ['']
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, command + ext)
      try { if (fs.statSync(candidate).isFile()) return true } catch { /* keep looking */ }
    }
  }
  return false
}

/** Map a tool's severity label to the finding severity scale. Unknown labels are `info`, never guessed up. */
export function mapSeverity(label: string | undefined): FindingSeverity {
  switch ((label ?? '').toLowerCase()) {
    case 'critical': return 'critical'
    case 'high': return 'high'
    case 'moderate':
    case 'medium': return 'medium'
    case 'low': return 'low'
    default: return 'info'
  }
}

type Advisory = {
  id?: number | string
  module_name?: string
  severity?: string
  title?: string
  url?: string
  vulnerable_versions?: string
  recommendation?: string
}

/**
 * Map the JSON of a package-manager `audit` to dependency findings. Pure and deterministic. Each advisory
 * becomes a `confirmed` finding (a tool-reported fact) with evidence and provenance. Accepts the npm/pnpm
 * `advisories` shape; an absent/empty `advisories` yields no findings (a clean audit).
 */
export function mapAuditAdvisories(parsed: unknown, packageManager: string): AuditFinding[] {
  const root = parsed as { advisories?: unknown; vulnerabilities?: unknown } | null
  const advisories: Advisory[] = root && typeof root.advisories === 'object' && root.advisories && !Array.isArray(root.advisories)
    ? Object.values(root.advisories as Record<string, Advisory>)
    : []
  // npm audit v7+ reports direct advisories in vulnerabilities[*].via.
  // String entries identify indirect dependencies, not advisories by themselves.
  if (root && typeof root.vulnerabilities === 'object' && root.vulnerabilities && !Array.isArray(root.vulnerabilities)) {
    for (const [name, value] of Object.entries(root.vulnerabilities as Record<string, { via?: unknown }>)) {
      if (!value || !Array.isArray(value.via)) continue
      for (const via of value.via) {
        if (!via || typeof via !== 'object' || Array.isArray(via)) continue
        const item = via as Record<string, unknown>
        advisories.push({ id: typeof item.source === 'number' || typeof item.source === 'string' ? item.source : undefined,
          module_name: typeof item.name === 'string' ? item.name : name,
          title: typeof item.title === 'string' ? item.title : undefined,
          severity: typeof item.severity === 'string' ? item.severity : undefined,
          url: typeof item.url === 'string' ? item.url : undefined,
          vulnerable_versions: typeof item.range === 'string' ? item.range : undefined })
      }
    }
  }
  return advisories.map((a) => {
    const moduleName = a.module_name ?? 'unknown'
    const fingerprint = String(a.id ?? a.url ?? a.title ?? moduleName)
    return {
      id: stableFindingId({ category: 'dependency', location: { symbol: moduleName }, fingerprint }),
      category: 'dependency',
      title: a.title ?? `Vulnerable dependency: ${moduleName}`,
      description: a.recommendation ?? a.title ?? `Advisory for ${moduleName}.`,
      location: { symbol: moduleName },
      evidence: `${a.severity ?? 'unknown'} advisory for ${moduleName}`
        + (a.vulnerable_versions ? ` (${a.vulnerable_versions})` : '')
        + (a.url ? ` — ${a.url}` : ''),
      provenance: `${packageManager} audit`,
      severity: mapSeverity(a.severity),
      confidence: 'confirmed',
      recommendation: a.recommendation ?? 'Review and upgrade the affected dependency.',
      status: 'open',
      references: {},
    }
  })
}

// path(line,col): error|warning TSxxxx: message
const TSC_DIAGNOSTIC = /^(.+?)\((\d+),(\d+)\):\s+(error|warning)\s+(TS\d+):\s+(.*)$/

/**
 * Map `tsc` diagnostic output (one diagnostic per line, --pretty false) to code findings. Pure and
 * deterministic. Compiler diagnostics are `confirmed`; errors are high severity, warnings low. Each finding
 * carries evidence (file:line:col + message) and provenance.
 */
export function mapTscDiagnostics(stdout: string): AuditFinding[] {
  const findings: AuditFinding[] = []
  for (const raw of stdout.split(/\r?\n/)) {
    const m = TSC_DIAGNOSTIC.exec(raw.trim())
    if (!m) continue
    const [, file, lineStr, colStr, level, code, message] = m
    const line = Number(lineStr)
    const normFile = file.replaceAll('\\', '/')
    findings.push({
      id: stableFindingId({ category: 'types', location: { file: normFile, line }, fingerprint: `${code}:${colStr}` }),
      category: 'types',
      title: `${code}: ${message.slice(0, 80)}`,
      description: message,
      location: { file: normFile, line },
      evidence: `${normFile}:${line}:${colStr} ${level} ${code}: ${message}`,
      provenance: 'tsc',
      severity: level === 'error' ? 'high' : 'low',
      confidence: 'confirmed',
      recommendation: 'Fix the TypeScript diagnostic.',
      status: 'open',
      references: {},
    })
  }
  return findings
}

/**
 * Dependency analyzer: runs `<packageManager> audit --json` and maps advisories to findings. A non-zero exit
 * with valid JSON (vulnerabilities found) is a success; unparseable output (a missing or broken tool) throws,
 * so the orchestrator records partial coverage — never a clean empty result.
 */
export function createDependencyAnalyzer(opts: { run: CommandRunner; packageManager?: string }): Analyzer {
  const pm = opts.packageManager ?? 'pnpm'
  return {
    name: `${pm} audit`,
    run: async (ctx) => {
      if (ctx.scope.kind !== 'project') return { status: 'skipped', findings: [], reason: 'Dependency audit cannot guarantee the selected module or path scope.' }
      const res = await opts.run(pm, ['audit', '--json'], { cwd: ctx.dir })
      let parsed: unknown
      try {
        parsed = JSON.parse(res.stdout)
      } catch {
        throw new Error(`${pm} audit produced no parseable JSON (exit ${res.exitCode})`)
      }
      const data = parsed as { error?: unknown; advisories?: unknown; vulnerabilities?: unknown; kaddoOmitted?: unknown } | null
      const objectMap = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v)
      if (!data || data.error || (!objectMap(data.advisories) && !objectMap(data.vulnerabilities))) throw new Error(`${pm} audit returned an unrecognized or error response`)
      const findings = mapAuditAdvisories(parsed, pm)
      const indirect = objectMap(data.vulnerabilities) && Object.values(data.vulnerabilities as Record<string, { via?: unknown }>).some(v => !v || !Array.isArray(v.via) || !v.via.some(x => x && typeof x === 'object' && !Array.isArray(x)))
      if (indirect && findings.length === 0) throw new Error(`${pm} audit returned vulnerabilities without direct advisory evidence`)
      const notEvaluated = [...(indirect ? ['indirect dependency vulnerability attribution'] : []), ...(typeof data.kaddoOmitted === 'number' && data.kaddoOmitted > 0 ? ['unsupported lockfile entries'] : [])]
      return { findings, evaluated: ['dependencies'], ...(notEvaluated.length ? { notEvaluated } : {}) }
    },
  }
}

/**
 * TypeScript code analyzer: runs `tsc --noEmit --pretty false` and maps diagnostics to findings. A non-zero
 * exit WITH diagnostics is a success (type errors found). A non-zero exit with NO parseable diagnostics means
 * the tool itself failed (missing tsc, bad config), so it throws → partial coverage.
 */
export function createTypescriptAnalyzer(opts: { run: CommandRunner }): Analyzer {
  return {
    name: 'tsc',
    run: async (ctx) => {
      if (ctx.scope.kind === 'paths') return { status: 'skipped', findings: [], reason: 'TypeScript analysis cannot guarantee an arbitrary path scope.' }
      const root = path.resolve(ctx.dir)
      const dirs = ctx.scope.kind === 'project' ? [{ cwd: root, prefix: '' }] : ctx.scope.modules.map(name => {
        const match = ctx.discovery?.modules.find(m => m.name === name)
        if (!match) throw new Error(`Unknown module: ${name}`)
        const resolved = path.resolve(root, match.path)
        const relative = path.relative(fs.realpathSync(root), fs.realpathSync(resolved))
        if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('Module resolves outside project.')
        return { cwd: resolved, prefix: match.path.replaceAll('\\', '/') }
      })
      const findings: AuditFinding[] = []
      for (const target of dirs) {
        const res = await opts.run('tsc', ['--noEmit', '--pretty', 'false'], { cwd: target.cwd })
        const found = mapTscDiagnostics(`${res.stdout}\n${res.stderr}`)
        if (res.exitCode !== 0 && found.length === 0) throw new Error(`tsc failed to run (exit ${res.exitCode}): ${(res.stderr || res.stdout).slice(0, 200)}`)
        for (const f of found) {
          if (target.prefix && f.location?.file) {
            const file = path.relative(root, path.resolve(target.cwd, f.location.file)).replaceAll('\\', '/')
            if (file !== target.prefix && !file.startsWith(`${target.prefix}/`)) continue
            const location = { ...f.location, file }
            const match = f.evidence.match(/:(\d+) (?:error|warning) (TS\d+):/)
            if (!match) throw new Error('Could not preserve diagnostic identity.')
            findings.push({ ...f, id: stableFindingId({ category: f.category, location, fingerprint: `${match[2]}:${match[1]}` }), location, evidence: f.evidence.replace(f.location.file, file) })
          } else findings.push(f)
        }
      }
      return { findings, evaluated: ctx.scope.kind === 'project' ? ['types'] : dirs.map(d => `types:${d.prefix}`) }
    },
  }
}

// ── AUD-AI-C4: generic "command → findings" adapter factory + availability discipline ──────────────────────
// The engine (Analyzer + runAudit, WI-092) is already language-agnostic. What follows is NOT a new engine: it
// is a reusable factory that wraps an external command behind the Analyzer interface with a PURE, injectable
// output→findings mapping (like mapTscDiagnostics) and HONEST availability discipline — a tool that is not
// installed is recorded as `skipped` with its area under notEvaluated (partial coverage), never installed and
// never a silent clean result. A concrete Ruff preset for Python is built on top of it.

/** Specification for a command-backed analyzer. `map` must be pure and throw on unparseable/broken output. */
export type CommandAnalyzerSpec = {
  /** Tool name recorded on the AuditToolRun (e.g. 'ruff'). */
  name: string
  version?: string
  /** The executable to resolve and run (e.g. 'ruff'). */
  command: string
  /** Arguments, fixed or derived from the analyzer context. */
  args: string[] | ((ctx: AnalyzerContext) => string[])
  /** Human-readable coverage area this analyzer evaluates (e.g. 'python lint (ruff)'). */
  area: string
  /** Pure, deterministic mapping of the captured command output to findings. Throws if the tool is broken. */
  map: (result: CommandResult) => AuditFinding[]
  /** Injectable command runner (execaRunner in production, a stub in tests). */
  run: CommandRunner
  /** Injectable presence check; defaults to PATH resolution. An absent tool → skipped, never installed. */
  isAvailable?: ToolPresence
  /** Scope kinds this analyzer supports; an unsupported scope → skipped. Defaults to project-only. */
  scopes?: AuditScope['kind'][]
}

/**
 * Build an Analyzer from a command specification. Order of honesty: an unsupported scope is `skipped`; a tool
 * that is not installed is `skipped` (its area listed under notEvaluated, never installed); otherwise the
 * command runs and its output is mapped purely. Mapping that throws (missing/broken tool output) propagates,
 * so the orchestrator records a failed tool → partial coverage — never a clean empty result. Findings pass
 * through unchanged: the factory never reclassifies severity/confidence/provenance.
 */
export function createCommandAnalyzer(spec: CommandAnalyzerSpec): Analyzer {
  const scopes = spec.scopes ?? ['project']
  const isAvailable = spec.isAvailable ?? toolOnPath
  return {
    name: spec.name,
    ...(spec.version ? { version: spec.version } : {}),
    run: async (ctx): Promise<AnalyzerResult> => {
      if (!scopes.includes(ctx.scope.kind)) {
        return { status: 'skipped', findings: [], notEvaluated: [spec.area], reason: `${spec.name} does not support the ${ctx.scope.kind} scope.` }
      }
      if (!isAvailable(spec.command)) {
        return { status: 'skipped', findings: [], notEvaluated: [spec.area], reason: `${spec.command} is not installed; skipped without installing it.` }
      }
      const args = typeof spec.args === 'function' ? spec.args(ctx) : spec.args
      const res = await spec.run(spec.command, args, { cwd: ctx.dir })
      const findings = spec.map(res)
      return { findings, evaluated: [spec.area] }
    },
  }
}

/** Map a Ruff rule code to the finding severity scale, honestly and never guessed up. */
export function ruffSeverity(code: string | undefined): FindingSeverity {
  const c = (code ?? '').toUpperCase()
  if (!c || c === 'E999') return 'high'       // syntax error — blocks execution
  if (c.startsWith('F')) return 'medium'      // pyflakes: undefined names / unused imports (real correctness)
  return 'low'                                 // style / convention
}

type RuffDiagnostic = {
  code?: string | null
  message?: string
  filename?: string
  location?: { row?: number; column?: number }
  url?: string | null
}

/**
 * Map Ruff's JSON output (`ruff check --output-format json`) to code findings. Pure and deterministic. Ruff
 * reports confirmed facts, so every finding is `confirmed` (never upgraded) and carries evidence (file:line:col
 * + code + message), provenance ('ruff') and a severity mapped honestly by rule class. A non-array or
 * unparseable payload means the tool is missing/broken and throws, so the orchestrator records partial
 * coverage — an empty array is a legitimately clean result.
 */
export function mapRuffFindings(stdout: string): AuditFinding[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(stdout)
  } catch {
    throw new Error('ruff produced no parseable JSON output')
  }
  if (!Array.isArray(parsed)) throw new Error('ruff JSON output was not an array of diagnostics')
  const findings: AuditFinding[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const d = item as RuffDiagnostic
    const code = typeof d.code === 'string' && d.code ? d.code : 'SYNTAX'
    const message = typeof d.message === 'string' ? d.message : ''
    const file = typeof d.filename === 'string' ? d.filename.replaceAll('\\', '/').replace(/^\.\//, '') : ''
    const row = typeof d.location?.row === 'number' ? d.location.row : undefined
    const col = typeof d.location?.column === 'number' ? d.location.column : undefined
    const url = typeof d.url === 'string' && d.url ? d.url : undefined
    const location: AuditFinding['location'] = { ...(file ? { file } : {}), ...(row !== undefined ? { line: row } : {}) }
    findings.push({
      id: stableFindingId({ category: 'lint', location, fingerprint: `${code}:${col ?? ''}` }),
      category: 'lint',
      title: `${code}: ${message.slice(0, 80)}`,
      description: message || `Ruff reported ${code}.`,
      location,
      evidence: `${file || '(unknown)'}:${row ?? '?'}:${col ?? '?'} ${code}: ${message}`,
      provenance: 'ruff',
      severity: ruffSeverity(code === 'SYNTAX' ? undefined : code),
      confidence: 'confirmed',
      recommendation: url ? `Fix the Ruff ${code} diagnostic (${url}).` : `Fix the Ruff ${code} diagnostic.`,
      status: 'open',
      references: {},
    })
  }
  return findings
}

/**
 * Python lint analyzer via Ruff (AUD-AI-C4) — the first real analyzer outside TypeScript. Runs
 * `ruff check --output-format json .` at project scope and maps its output purely. Delivered as the Ruff
 * preset of the generic command→findings factory: a missing `ruff` is skipped (not installed), a non-zero exit
 * with valid JSON (lint issues found) is a success, and broken output throws → partial coverage.
 */
export function createRuffAnalyzer(opts: { run: CommandRunner; isAvailable?: ToolPresence }): Analyzer {
  return createCommandAnalyzer({
    name: 'ruff',
    command: 'ruff',
    args: ['check', '--output-format', 'json', '.'],
    area: 'python lint (ruff)',
    scopes: ['project'],
    map: (res) => mapRuffFindings(res.stdout),
    run: opts.run,
    ...(opts.isAvailable ? { isAvailable: opts.isAvailable } : {}),
  })
}

type CargoAuditVulnerability = {
  advisory?: {
    id?: string
    package?: string
    title?: string
    description?: string
    url?: string | null
  } | null
  versions?: { patched?: unknown } | null
  package?: { name?: string; version?: string } | null
}

/**
 * Map `cargo audit --json` output to dependency findings (WI-116). Pure and deterministic. cargo-audit reports
 * confirmed RUSTSEC advisories over `Cargo.lock`, so every finding is `confirmed` with evidence (advisory id,
 * crate, version, patched range, url) and provenance ('cargo audit'). Severity is a conservative `medium` —
 * RUSTSEC advisories carry no uniform numeric severity, so it is never guessed up. A payload without a
 * `vulnerabilities` object means the tool is missing/broken and throws (→ partial coverage); `found: false`
 * (or an empty list) is a legitimately clean result.
 */
export function mapCargoAuditFindings(stdout: string): AuditFinding[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(stdout)
  } catch {
    throw new Error('cargo audit produced no parseable JSON output')
  }
  const root = parsed as { vulnerabilities?: { list?: unknown } } | null
  if (!root || typeof root.vulnerabilities !== 'object' || root.vulnerabilities === null) {
    throw new Error('cargo audit JSON output has no vulnerabilities report')
  }
  const list = root.vulnerabilities.list
  if (list === undefined) return []
  if (!Array.isArray(list)) throw new Error('cargo audit vulnerabilities.list was not an array')
  const findings: AuditFinding[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const v = item as CargoAuditVulnerability
    const adv = v.advisory ?? {}
    const pkgName = (typeof v.package?.name === 'string' && v.package.name)
      || (typeof adv.package === 'string' && adv.package)
      || 'unknown'
    const pkgVersion = typeof v.package?.version === 'string' ? v.package.version : ''
    const advId = typeof adv.id === 'string' && adv.id ? adv.id : 'RUSTSEC-UNKNOWN'
    const title = typeof adv.title === 'string' && adv.title ? adv.title : `Vulnerable crate: ${pkgName}`
    const url = typeof adv.url === 'string' && adv.url ? adv.url : undefined
    const patched = Array.isArray(v.versions?.patched)
      ? (v.versions!.patched as unknown[]).filter((p): p is string => typeof p === 'string')
      : []
    findings.push({
      id: stableFindingId({ category: 'dependency', location: { symbol: pkgName }, fingerprint: advId }),
      category: 'dependency',
      title,
      description: (typeof adv.description === 'string' && adv.description) ? adv.description : title,
      location: { symbol: pkgName },
      evidence: `${advId} advisory for ${pkgName}${pkgVersion ? (' ' + (pkgVersion)) : ''}`
        + (patched.length ? ` (patched: ${patched.join(', ')})` : '')
        + (url ? ` — ${url}` : ''),
      provenance: 'cargo audit',
      severity: 'medium',
      confidence: 'confirmed',
      recommendation: patched.length
        ? `Upgrade ${pkgName} to a patched version (${patched.join(', ')}).`
        : 'Review and upgrade the affected crate.',
      status: 'open',
      references: {},
    })
  }
  return findings
}

/**
 * Rust dependency-security analyzer via `cargo audit` (WI-116) — the first analyzer for the Rust ecosystem.
 * Runs `cargo audit --json` at project scope and maps RUSTSEC advisories purely. Delivered as the cargo-audit
 * preset of the generic command→findings factory: a missing `cargo-audit` is skipped (not installed), a
 * non-zero exit with valid JSON (vulnerabilities found) is a success, and broken output throws → partial
 * coverage. cargo-audit is availability-gated on the `cargo-audit` binary (installed as `cargo audit`).
 */
export function createCargoAuditAnalyzer(opts: { run: CommandRunner; isAvailable?: ToolPresence }): Analyzer {
  return createCommandAnalyzer({
    name: 'cargo audit',
    command: 'cargo-audit',
    args: ['audit', '--json'],
    area: 'rust dependencies (cargo audit)',
    scopes: ['project'],
    map: (res) => mapCargoAuditFindings(res.stdout),
    run: opts.run,
    ...(opts.isAvailable ? { isAvailable: opts.isAvailable } : {}),
  })
}
