import { describe, it, expect } from 'vitest'
import {
  selectAnalyzers,
} from '../src/core/audit-analyzer-registry.js'
import {
  mapRuffFindings, ruffSeverity, createRuffAnalyzer, createCommandAnalyzer, toolOnPath,
  type CommandRunner, type CommandResult, type ToolPresence,
} from '../src/core/audit-analyzers.js'
import { runAudit } from '../src/core/audit-orchestrator.js'
import type { ProjectDiscovery } from '../src/core/discovery.js'

// WI-111 (EP-001/INI-003, AUD-AI-C4) — analyzer selection layer + the first real non-TypeScript analyzer
// (Python via Ruff). Tested with STUB command/presence so no real process is spawned: selection by detected
// ecosystem, pure Ruff output→finding mapping, availability discipline (absent tool → skipped/notEvaluated →
// partial run), and no severity/confidence reclassification through the existing orchestrator.

function stubRunner(byCommand: Record<string, CommandResult>, fallback?: CommandResult): CommandRunner {
  return async (command) => byCommand[command] ?? fallback ?? { stdout: '', stderr: '', exitCode: 0 }
}
const present: ToolPresence = () => true
const absent: ToolPresence = () => false

function discovery(over: Partial<ProjectDiscovery['stack']> = {}): ProjectDiscovery {
  return {
    root: '/x', createdAt: 't',
    stack: { language: 'typescript', packageManager: 'pnpm', workspace: false, ecosystems: ['node'], ...over },
    modules: [], dependencies: { '.': { dependencies: [], devDependencies: [] } },
    configs: { typescript: true, lint: false, test: false, ci: false },
    knowledge: [], limitations: [],
  }
}

// Captured `ruff check --output-format json` output (two diagnostics).
const RUFF_JSON = JSON.stringify([
  { code: 'F401', message: "`os` imported but unused", filename: './app/main.py', location: { row: 1, column: 1 }, url: 'https://docs.astral.sh/ruff/rules/unused-import' },
  { code: 'E501', message: 'Line too long (120 > 88)', filename: 'app/util.py', location: { row: 42, column: 89 }, url: 'https://docs.astral.sh/ruff/rules/line-too-long' },
])

const base = { id: 'AUD-001', createdAt: '2026-12-08T00:00:00Z', scope: { kind: 'project' as const }, context: { dir: '/x', scope: { kind: 'project' as const } } }

describe('analyzer selection (WI-111)', () => {
  it('for a TS/Node project selects exactly the current pair (dependency audit + tsc)', () => {
    const analyzers = selectAnalyzers({ discovery: discovery(), run: stubRunner({}), packageManager: 'pnpm' })
    expect(analyzers.map(a => a.name)).toEqual(['pnpm audit', 'tsc'])
  })

  it('for a Python project includes the Ruff analyzer and no TS/Node analyzers', () => {
    const analyzers = selectAnalyzers({ discovery: discovery({ language: 'python', packageManager: 'poetry', ecosystems: ['python'] }), run: stubRunner({}), packageManager: 'poetry' })
    expect(analyzers.map(a => a.name)).toEqual(['ruff'])
  })

  it('for a polyglot project (node + python) includes both, Node first then Python', () => {
    const analyzers = selectAnalyzers({ discovery: discovery({ ecosystems: ['node', 'python'] }), run: stubRunner({}), packageManager: 'pnpm' })
    expect(analyzers.map(a => a.name)).toEqual(['pnpm audit', 'tsc', 'ruff'])
  })

  it('an unknown stack forces no inapplicable analyzers', () => {
    const analyzers = selectAnalyzers({ discovery: discovery({ language: 'unknown', packageManager: 'unknown', ecosystems: [] }), run: stubRunner({}), packageManager: 'unknown' })
    expect(analyzers).toHaveLength(0)
  })

  it('falls back to the primary language when ecosystems is absent (backward compatible)', () => {
    const d = discovery()
    delete (d.stack as { ecosystems?: string[] }).ecosystems
    const analyzers = selectAnalyzers({ discovery: d, run: stubRunner({}), packageManager: 'pnpm' })
    expect(analyzers.map(a => a.name)).toEqual(['pnpm audit', 'tsc'])
  })
})

describe('Ruff mapping (WI-111)', () => {
  it('maps Ruff JSON to confirmed lint findings with evidence, provenance and location (AC-03)', () => {
    const findings = mapRuffFindings(RUFF_JSON)
    expect(findings).toHaveLength(2)
    const unused = findings.find(f => f.title.startsWith('F401'))!
    expect(unused).toMatchObject({ category: 'lint', provenance: 'ruff', confidence: 'confirmed', severity: 'medium', location: { file: 'app/main.py', line: 1 } })
    expect(unused.evidence).toMatch(/app\/main\.py:1:1 F401:/)
    expect(unused.recommendation).toMatch(/ruff\/rules\/unused-import/)
    expect(unused.id).toMatch(/^AF-[0-9a-f]{16}$/)
    expect(findings.find(f => f.title.startsWith('E501'))!.severity).toBe('low')
  })

  it('maps severity honestly by rule class and never guesses up', () => {
    expect([ruffSeverity(undefined), ruffSeverity('E999'), ruffSeverity('F821'), ruffSeverity('E501'), ruffSeverity('W291')])
      .toEqual(['high', 'high', 'medium', 'low', 'low'])
  })

  it('an empty array is a legitimately clean result (no findings), not a failure', () => {
    expect(mapRuffFindings('[]')).toEqual([])
  })

  it('unparseable / non-array output throws (missing or broken tool)', () => {
    expect(() => mapRuffFindings('not json')).toThrow(/parseable JSON/)
    expect(() => mapRuffFindings('{"code":"F401"}')).toThrow(/not an array/)
  })

  it('finding ids are stable so the same diagnostic dedupes across runs', () => {
    expect(mapRuffFindings(RUFF_JSON).map(f => f.id)).toEqual(mapRuffFindings(RUFF_JSON).map(f => f.id))
  })
})

describe('Ruff analyzer + availability discipline (WI-111)', () => {
  it('runs Ruff when present: non-zero exit with valid JSON (issues found) is a success (AC-03/AC-06)', async () => {
    const analyzer = createRuffAnalyzer({ run: stubRunner({ ruff: { stdout: RUFF_JSON, stderr: '', exitCode: 1 } }), isAvailable: present })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.status).toBe('completed')
    expect(run.tools[0]).toMatchObject({ name: 'ruff', status: 'ok' })
    expect(run.findings.map(f => f.category)).toEqual(['lint', 'lint'])
    expect(run.coverage.evaluated).toContain('python lint (ruff)')
    // No reclassification: confidence/severity are exactly what the mapper produced.
    expect(run.findings.every(f => f.confidence === 'confirmed' && f.provenance === 'ruff')).toBe(true)
  })

  it('an absent tool is skipped (not installed) and its area is notEvaluated → partial (AC-04)', async () => {
    const analyzer = createRuffAnalyzer({ run: stubRunner({ ruff: { stdout: RUFF_JSON, stderr: '', exitCode: 0 } }), isAvailable: absent })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.tools[0]).toMatchObject({ name: 'ruff', status: 'skipped' })
    expect(run.coverage.complete).toBe(false)
    expect(run.coverage.notEvaluated).toContain('python lint (ruff)')
    expect(run.findings).toHaveLength(0)
    expect(run.status).toBe('partial')
  })

  it('does not run the command when the tool is absent (no install, no invocation)', async () => {
    let invoked = false
    const run: CommandRunner = async () => { invoked = true; return { stdout: '[]', stderr: '', exitCode: 0 } }
    const analyzer = createRuffAnalyzer({ run, isAvailable: absent })
    await runAudit({ ...base, analyzers: [analyzer] })
    expect(invoked).toBe(false)
  })

  it('broken tool output throws → the orchestrator records a failed tool → partial coverage', async () => {
    const analyzer = createRuffAnalyzer({ run: stubRunner({ ruff: { stdout: '', stderr: 'segfault', exitCode: 139 } }), isAvailable: present })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.tools[0].status).toBe('failed')
    expect(run.coverage.complete).toBe(false)
  })

  it('an unsupported scope (module) is skipped honestly, not run', async () => {
    let invoked = false
    const run: CommandRunner = async () => { invoked = true; return { stdout: '[]', stderr: '', exitCode: 0 } }
    const analyzer = createRuffAnalyzer({ run, isAvailable: present })
    const moduleScope = { kind: 'module' as const, modules: ['app'] }
    const result = await runAudit({ ...base, scope: moduleScope, context: { dir: '/x', scope: moduleScope }, analyzers: [analyzer] })
    expect(invoked).toBe(false)
    expect(result.tools[0].status).toBe('skipped')
    expect(result.coverage.notEvaluated).toContain('python lint (ruff)')
  })
})

describe('generic command analyzer factory (WI-111)', () => {
  it('builds an Analyzer from a spec with a pure mapping and availability discipline', async () => {
    const analyzer = createCommandAnalyzer({
      name: 'demo', command: 'demo', args: ['--json'], area: 'demo area',
      map: (res) => JSON.parse(res.stdout) as never[],
      run: stubRunner({ demo: { stdout: '[]', stderr: '', exitCode: 0 } }), isAvailable: present,
    })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.tools[0]).toMatchObject({ name: 'demo', status: 'ok' })
    expect(run.coverage.evaluated).toContain('demo area')
  })
})

describe('Core barrel + default presence (WI-111)', () => {
  it('exports the selection layer and Ruff analyzer from the Core barrel (AC-01/AC-03)', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.selectAnalyzers).toBe('function')
    expect(typeof core.createRuffAnalyzer).toBe('function')
    expect(typeof core.createCommandAnalyzer).toBe('function')
    expect(typeof core.mapRuffFindings).toBe('function')
    expect(typeof core.toolOnPath).toBe('function')
  })

  it('default PATH presence check returns false for a non-existent tool and never runs it', () => {
    expect(toolOnPath('kaddo-definitely-not-a-real-tool-xyz')).toBe(false)
  })
})
