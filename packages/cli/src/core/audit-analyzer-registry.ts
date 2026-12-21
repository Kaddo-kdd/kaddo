// WI-111 (EP-001 / INI-003, candidate AUD-AI-C4) — the analyzer SELECTION layer of the audit flow. Given the
// Discover inventory, it returns the list of Analyzer adapters (WI-092) to run, chosen from the ecosystems
// detected in the project's manifests. It introduces NO new analysis engine: it reuses the existing Analyzer
// interface and the runAudit orchestrator, and simply replaces the hard-wired TypeScript pair that
// executeAudit used before.
//
// Additive and honest: for a TypeScript/Node project it yields exactly today's behavior (dependency audit +
// tsc). It adds the Python/Ruff analyzer only when a Python ecosystem is present, and that analyzer is itself
// availability-gated — an absent tool is skipped (partial coverage), never installed. Unknown stacks never
// force inapplicable analyzers.

import type { Analyzer } from './audit-orchestrator.js'
import type { ProjectDiscovery } from './discovery.js'
import {
  createDependencyAnalyzer,
  createTypescriptAnalyzer,
  createRuffAnalyzer,
  createCargoAuditAnalyzer,
  type CommandRunner,
  type ToolPresence,
} from './audit-analyzers.js'

export type SelectAnalyzersInput = {
  discovery: ProjectDiscovery
  run: CommandRunner
  /** Node package manager, used only by the dependency analyzer (ignored when no Node ecosystem is present). */
  packageManager: string
  /** Injectable tool-presence check for availability-gated analyzers (e.g. Ruff); defaults to PATH resolution. */
  isAvailable?: ToolPresence
}

/**
 * Resolve the ecosystems to drive selection. Prefer the manifest-derived `stack.ecosystems` (AUD-AI-C4); fall
 * back to the primary `language` for discovery JSON produced before that field existed (backward compatible).
 */
function ecosystemsOf(discovery: ProjectDiscovery): Set<string> {
  const set = new Set(discovery.stack.ecosystems ?? [])
  if (set.size === 0) {
    const lang = discovery.stack.language
    if (lang === 'typescript' || lang === 'javascript') set.add('node')
    if (lang === 'python') set.add('python')
    if (lang === 'rust') set.add('rust')
  }
  return set
}

/**
 * Select the analyzers to run for a project. Pure and deterministic given the discovery and dependencies: it
 * constructs adapters but runs none. Reuses the existing Analyzer interface and orchestrator — no new engine.
 *
 * - Node (package.json / TS / JS): the current pair — dependency audit (project scope) + tsc — unchanged.
 * - Python (pyproject.toml / requirements.txt / setup.py): the Ruff analyzer, availability-gated.
 * - Rust (Cargo.toml): the cargo-audit dependency-security analyzer, availability-gated (WI-116).
 *
 * Analyzers are ordered deterministically (Node, then Python, then Rust). An unknown stack yields none, so no
 * inapplicable analyzer is ever forced.
 */
export function selectAnalyzers(input: SelectAnalyzersInput): Analyzer[] {
  const ecosystems = ecosystemsOf(input.discovery)
  const analyzers: Analyzer[] = []
  if (ecosystems.has('node')) {
    analyzers.push(createDependencyAnalyzer({ run: input.run, packageManager: input.packageManager }))
    analyzers.push(createTypescriptAnalyzer({ run: input.run }))
  }
  if (ecosystems.has('python')) {
    analyzers.push(createRuffAnalyzer({ run: input.run, ...(input.isAvailable ? { isAvailable: input.isAvailable } : {}) }))
  }
  if (ecosystems.has('rust')) {
    analyzers.push(createCargoAuditAnalyzer({ run: input.run, ...(input.isAvailable ? { isAvailable: input.isAvailable } : {}) }))
  }
  return analyzers
}
