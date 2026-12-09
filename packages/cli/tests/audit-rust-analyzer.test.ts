import { describe, it, expect } from 'vitest'
import { selectAnalyzers } from '../src/core/audit-analyzer-registry.js'
import {
  mapCargoAuditFindings, createCargoAuditAnalyzer,
  type CommandRunner, type CommandResult, type ToolPresence,
} from '../src/core/audit-analyzers.js'
import { runAudit } from '../src/core/audit-orchestrator.js'
import type { ProjectDiscovery } from '../src/core/discovery.js'

// WI-116 — Rust ecosystem support in the deterministic lane via `cargo audit`. Tested with a STUB command/
// presence so no real process is spawned: selection by detected ecosystem, pure RUSTSEC output→finding
// mapping, availability discipline (absent tool → skipped/partial), and no severity/confidence reclassification.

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

// Captured `cargo audit --json` output (one RUSTSEC advisory).
const CARGO_AUDIT_JSON = JSON.stringify({
  vulnerabilities: {
    found: true,
    count: 1,
    list: [
      {
        advisory: {
          id: 'RUSTSEC-2021-0124', package: 'tokio', title: 'Data race in `tokio::sync`',
          description: 'A race condition may occur.', url: 'https://rustsec.org/advisories/RUSTSEC-2021-0124',
        },
        versions: { patched: ['>=1.8.4, <1.9.0', '>=1.13.1'] },
        package: { name: 'tokio', version: '1.8.0' },
      },
    ],
  },
})

const base = { id: 'AUD-001', createdAt: '2026-12-09T00:00:00Z', scope: { kind: 'project' as const }, context: { dir: '/x', scope: { kind: 'project' as const } } }

describe('analyzer selection — Rust (WI-116)', () => {
  it('for a Rust project includes the cargo audit analyzer and no Node/Python analyzers', () => {
    const analyzers = selectAnalyzers({ discovery: discovery({ language: 'rust', packageManager: 'cargo', ecosystems: ['rust'] }), run: stubRunner({}), packageManager: 'cargo' })
    expect(analyzers.map(a => a.name)).toEqual(['cargo audit'])
  })

  it('for a polyglot project (node + python + rust) includes all, in deterministic order', () => {
    const analyzers = selectAnalyzers({ discovery: discovery({ ecosystems: ['node', 'python', 'rust'] }), run: stubRunner({}), packageManager: 'pnpm' })
    expect(analyzers.map(a => a.name)).toEqual(['pnpm audit', 'tsc', 'ruff', 'cargo audit'])
  })

  it('falls back to the primary language rust when ecosystems is absent (backward compatible)', () => {
    const d = discovery({ language: 'rust', packageManager: 'cargo' })
    delete (d.stack as { ecosystems?: string[] }).ecosystems
    const analyzers = selectAnalyzers({ discovery: d, run: stubRunner({}), packageManager: 'cargo' })
    expect(analyzers.map(a => a.name)).toEqual(['cargo audit'])
  })
})

describe('cargo audit mapping (WI-116)', () => {
  it('maps RUSTSEC advisories to confirmed dependency findings with evidence, provenance and crate location', () => {
    const findings = mapCargoAuditFindings(CARGO_AUDIT_JSON)
    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({
      category: 'dependency', provenance: 'cargo audit', confidence: 'confirmed', severity: 'medium',
      location: { symbol: 'tokio' }, title: 'Data race in `tokio::sync`',
    })
    expect(findings[0].evidence).toMatch(/RUSTSEC-2021-0124 advisory for tokio 1\.8\.0/)
    expect(findings[0].evidence).toMatch(/patched: >=1\.8\.4, <1\.9\.0, >=1\.13\.1/)
    expect(findings[0].recommendation).toMatch(/Upgrade tokio to a patched version/)
    expect(findings[0].id).toMatch(/^AF-[0-9a-f]{16}$/)
  })

  it('a clean audit (found:false, empty list) is a legitimately clean result, not a failure', () => {
    expect(mapCargoAuditFindings('{"vulnerabilities":{"found":false,"count":0,"list":[]}}')).toEqual([])
    expect(mapCargoAuditFindings('{"vulnerabilities":{"found":false,"count":0}}')).toEqual([])
  })

  it('unparseable output or a payload without a vulnerabilities report throws (missing/broken tool)', () => {
    expect(() => mapCargoAuditFindings('not json')).toThrow(/parseable JSON/)
    expect(() => mapCargoAuditFindings('{}')).toThrow(/no vulnerabilities report/)
    expect(() => mapCargoAuditFindings('{"vulnerabilities":{"list":"nope"}}')).toThrow(/not an array/)
  })

  it('finding ids are stable so the same advisory dedupes across runs', () => {
    expect(mapCargoAuditFindings(CARGO_AUDIT_JSON).map(f => f.id)).toEqual(mapCargoAuditFindings(CARGO_AUDIT_JSON).map(f => f.id))
  })
})

describe('cargo audit analyzer + availability discipline (WI-116)', () => {
  it('runs cargo audit when present: non-zero exit with valid JSON (vulns found) is a success', async () => {
    const analyzer = createCargoAuditAnalyzer({ run: stubRunner({ 'cargo-audit': { stdout: CARGO_AUDIT_JSON, stderr: '', exitCode: 1 } }), isAvailable: present })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.status).toBe('completed')
    expect(run.tools[0]).toMatchObject({ name: 'cargo audit', status: 'ok' })
    expect(run.findings.map(f => f.category)).toEqual(['dependency'])
    expect(run.coverage.evaluated).toContain('rust dependencies (cargo audit)')
    expect(run.findings.every(f => f.confidence === 'confirmed' && f.provenance === 'cargo audit')).toBe(true)
  })

  it('an absent tool is skipped (not installed) and its area is notEvaluated → partial', async () => {
    const analyzer = createCargoAuditAnalyzer({ run: stubRunner({ 'cargo-audit': { stdout: CARGO_AUDIT_JSON, stderr: '', exitCode: 0 } }), isAvailable: absent })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.tools[0]).toMatchObject({ name: 'cargo audit', status: 'skipped' })
    expect(run.coverage.complete).toBe(false)
    expect(run.coverage.notEvaluated).toContain('rust dependencies (cargo audit)')
    expect(run.findings).toHaveLength(0)
    expect(run.status).toBe('partial')
  })

  it('does not run the command when the tool is absent (no install, no invocation)', async () => {
    let invoked = false
    const run: CommandRunner = async () => { invoked = true; return { stdout: '{"vulnerabilities":{"list":[]}}', stderr: '', exitCode: 0 } }
    const analyzer = createCargoAuditAnalyzer({ run, isAvailable: absent })
    await runAudit({ ...base, analyzers: [analyzer] })
    expect(invoked).toBe(false)
  })

  it('broken tool output throws → the orchestrator records a failed tool → partial coverage', async () => {
    const analyzer = createCargoAuditAnalyzer({ run: stubRunner({ 'cargo-audit': { stdout: '', stderr: 'panic', exitCode: 101 } }), isAvailable: present })
    const run = await runAudit({ ...base, analyzers: [analyzer] })
    expect(run.tools[0].status).toBe('failed')
    expect(run.coverage.complete).toBe(false)
  })
})

describe('Core barrel (WI-116)', () => {
  it('exports the cargo audit mapping and analyzer from the Core barrel', async () => {
    const core = await import('../src/core.js')
    expect(typeof core.mapCargoAuditFindings).toBe('function')
    expect(typeof core.createCargoAuditAnalyzer).toBe('function')
  })
})
