import { getModifiedFiles, getUntrackedFiles, getGitRoot, isGitRepo } from '../services/git.js'
import { discoverKnowledge } from '../services/knowledge-artifacts.js'
import { analyzeGuard, normalizeTouchedPathForProject, type ArtifactMatch } from '../core/diff-analysis.js'
import { loadIgnores, saveIgnore, isIgnored } from '../services/ignore-store.js'
import { collectWorkspaceChanges, type WorkspaceScan } from '../services/workspace-guard.js'
import { analyzeMetadataHealth } from '../core/metadata-health.js'
import { analyzeCrossRepoEvidence, type WIEvidenceSummary } from '../core/cross-repo-evidence.js'
import { analyzeScopeCoverage, type ScopeCoverageSummary } from '../core/scope-coverage.js'
import { loadMappedModules } from '../services/mapped-modules.js'
import { exists, join, cwd, readFile } from '../utils/fs.js'
import path from 'path'
import { parse as parseYaml } from 'yaml'
import { confirm, text, log } from '../utils/ui.js'
import { resolvePlugins, runPlugins, type PluginSignal } from '../plugins/registry.js'
import { loadOwners, resolveAffectedOwners, collectMatchedDomains } from '../services/owners.js'
import { loadConfig as loadKaddoConfig } from '../core/config.js'
import { recordGuardRun, type GuardWarning } from '../core/guard-history.js'
import { analyzeLegacyRiskIntersections } from '../core/legacy-guard.js'

const ARCH_DIR = 'knowledge'
const CONFIG_PATH = '.kaddo/config.yml'

type KaddoConfig = {
  guard?: { silent_without_ownership?: boolean }
  plugins?: string[]
}

function loadConfig(dir: string): KaddoConfig {
  const configPath = join(dir, CONFIG_PATH)
  if (!exists(configPath)) return {}
  try {
    return parseYaml(readFile(configPath)) as KaddoConfig
  } catch {
    return {}
  }
}

function printHeader(touchedFiles: string[]) {
  console.log('')
  console.log('Touched files:')
  touchedFiles.forEach((f) => console.log(`  - ${f}`))
  console.log('')
}

/** Stable identifier for an artifact: id, then title, then its workspace-relative path. */
function artifactLabel(artifact: ArtifactMatch['artifact'], dir: string): string {
  if (artifact.id) return artifact.id
  if (artifact.title) return artifact.title
  const rel = path.relative(dir, artifact.filePath).split(path.sep).join('/')
  return rel || artifact.filePath
}

function printWorkspaceHeader(scan: WorkspaceScan) {
  console.log('Workspace mode enabled.')
  console.log('Checking mapped modules from .kaddo/modules.yml.')
  console.log(
    `  Modules checked: ${scan.modulesChecked} · skipped: ${scan.modulesSkipped}`
  )
  for (const s of scan.skippedModules) {
    console.log(`  ↷ skipped ${s.id} (${s.repoPath || '—'}) — ${s.reason}`)
  }
  console.log('')
}

function printFYI(match: ArtifactMatch, dir: string) {
  const { artifact, matchedFiles, evidence } = match
  const id = artifactLabel(artifact, dir)
  const descriptor = [artifact.type, artifact.knowledgeLevel].filter(Boolean).join(', ')
  const heading = descriptor ? `${id} (${descriptor})` : id

  console.log(`  ⚠ Possible knowledge drift: ${heading}`)
  console.log(`    Changed code matching this artifact:`)
  matchedFiles.forEach((f) => console.log(`      - ${f}`))
  if (artifact.codeGlobs.length > 0) {
    console.log(`    Declared ownership:`)
    artifact.codeGlobs.forEach((g) => console.log(`      - ${g}`))
  }
  console.log(`    ${id} was not updated in this diff.`)
  console.log(`    Evidence: ${evidence.signals.join(' · ')}`)
  console.log(`    Suggested action: review ${id} and update it if the behavior changed,`)
  console.log(`    or ignore this artifact below if the change does not affect the knowledge.`)
  console.log('')
}

function printIgnored(artifactId: string, reason: string) {
  console.log(`  ↷ ${artifactId} ignored — ${reason}`)
}

function printPluginSignals(signals: PluginSignal[]) {
  if (signals.length === 0) return
  console.log('Plugin signals:')
  for (const s of signals) {
    let icon = 'i'
    if (s.severity === 'critical') icon = '⚠'
    else if (s.severity === 'warn') icon = '!'
    console.log(`  [${s.plugin}] ${icon} ${s.file}`)
    console.log(`    ${s.message}`)
  }
  console.log('')
}

async function offerIgnore(dir: string, match: ArtifactMatch): Promise<boolean> {
  const id = match.artifact.id || match.artifact.title
  const shouldIgnore = await confirm({
    message: `Ignore ${id} in future guard runs?`,
    initialValue: false,
  })
  if (!shouldIgnore) return false

  const reason = await text({
    message: 'Reason for ignoring',
    placeholder: 'e.g. This file was moved, not functionally changed',
    validate: (v) => (v.trim().length === 0 ? 'Reason is required.' : undefined),
  })

  saveIgnore(dir, {
    artifact_id: id,
    reason: reason.trim(),
    created_at: new Date().toISOString().split('T')[0],
    files: match.matchedFiles,
  })

  log.success(`${id} added to .kaddo/ignores.yml`)
  return true
}

function printCIJson(
  dir: string,
  touchedFiles: string[],
  activeMatches: ArtifactMatch[],
  ignoredCount: number,
  pluginSignals: PluginSignal[],
  affectedOwners: Array<{ domain: string; owners: string[] }>,
  workspace: WorkspaceScan | null,
  includeArchived: boolean,
  normalizedFiles: { raw_path: string; project_path: string }[],
  outsideProjectFiles: string[]
): void {
  const output: Record<string, unknown> = {
    kaddo_guard: true,
    ci: true,
    ownership_scope: {
      included: includeArchived
        ? ['draft', 'ready', 'in-progress', 'blocked', 'completed', 'archived']
        : ['draft', 'ready', 'in-progress', 'blocked', 'completed'],
      excluded: includeArchived ? [] : ['archived'],
    },
    // Git-root-relative → project-root-relative mapping used for matching (VS-060.1).
    normalized_files: normalizedFiles,
    files_outside_project: outsideProjectFiles,
    touched_files: touchedFiles.length,
    fyi_count: activeMatches.length,
    ignored_count: ignoredCount,
    plugin_signals: pluginSignals,
    domain_owners: affectedOwners,
    findings: activeMatches.map((m) => {
      const label = artifactLabel(m.artifact, dir)
      return {
        artifact_id: label,
        artifact_type: m.artifact.type,
        knowledge_level: m.artifact.knowledgeLevel,
        matched_files: m.matchedFiles,
        ownership: m.artifact.codeGlobs,
        evidence: m.evidence.signals,
        message: `${label} was not modified in this diff`,
      }
    }),
  }
  if (workspace) {
    output.workspace = {
      enabled: true,
      modulesChecked: workspace.modulesChecked,
      modulesSkipped: workspace.modulesSkipped,
      skippedModules: workspace.skippedModules,
    }
  }
  console.log(JSON.stringify(output, null, 2))
}

/** Ownership scope lines (VS-060): Guard reads active + completed Work Items; archived excluded by default. */
function printOwnershipScope(includeArchived: boolean): void {
  console.log('Ownership scope:')
  console.log('- Active and completed Work Items')
  console.log(includeArchived ? '- Archived Work Items included (--include-archived)' : '- Archived Work Items excluded')
  console.log('')
}

export async function runGuard(opts: { staged?: boolean; interactive?: boolean; ci?: boolean; json?: boolean; workspace?: boolean; includeArchived?: boolean; record?: boolean } = {}): Promise<void> {
  const dir = cwd()
  const interactive = opts.interactive !== false && !opts.ci && !opts.json
  const jsonMode = opts.json || opts.ci

  const isRepo = await isGitRepo(dir)
  if (!isRepo) {
    console.error('Not a Git repository. kaddo guard requires Git.')
    process.exit(1)
  }

  const config = loadConfig(dir)
  const silentWithoutOwnership = config.guard?.silent_without_ownership ?? true
  const ignores = loadIgnores(dir)
  const plugins = resolvePlugins(config.plugins ?? [])

  const mode = opts.staged ? 'staged' : 'head'
  const currentFilesRaw = await getModifiedFiles(mode)

  // Git reports paths relative to the GIT root, but `code:` globs are relative to the Kaddo
  // PROJECT root. When the project is a subfolder of the repo, normalize so they match (VS-060.1).
  const gitRoot = await getGitRoot(dir)
  const currentPairs = currentFilesRaw.map((raw) => ({
    raw,
    project: normalizeTouchedPathForProject(raw, gitRoot, dir),
  }))
  // In-project current files (raw kept for display, project path used for matching).
  const inProjectPairs = currentPairs.filter((p) => p.project !== null) as { raw: string; project: string }[]
  const currentFiles = inProjectPairs.map((p) => p.project)
  const outsideProjectFiles = currentPairs.filter((p) => p.project === null).map((p) => p.raw)

  // Untracked-file awareness (VS-052): new files git does not see yet. FYI only, never blocks.
  const untrackedFiles = opts.staged
    ? []
    : (await getUntrackedFiles())
        .map((f) => normalizeTouchedPathForProject(f, gitRoot, dir))
        .filter((f): f is string => f !== null)
  const printUntracked = (): void => {
    if (untrackedFiles.length === 0 || jsonMode) return
    console.log('')
    console.log(`Untracked files detected (${untrackedFiles.length}):`)
    for (const f of untrackedFiles.slice(0, 10)) console.log(`  - ${f}`)
    if (untrackedFiles.length > 10) console.log(`  …and ${untrackedFiles.length - 10} more`)
    console.log('Guard may not fully evaluate these files until they are tracked. (FYI — non-blocking)')
  }

  // Workspace mode (opt-in): also collect diffs from local mapped module repos.
  let workspaceScan: WorkspaceScan | null = null
  if (opts.workspace) {
    workspaceScan = await collectWorkspaceChanges(dir, mode)
  }
  const workspaceFiles = workspaceScan
    ? workspaceScan.changedFiles.map((c) => c.normalizedPath)
    : []

  // Project-relative paths drive artifact matching; raw paths are shown in the header so users
  // recognize what Git reported. Plugins still run on current-repo files only.
  const touchedFiles = [...new Set([...currentFiles, ...workspaceFiles])]
  const displayTouched = [...new Set([...inProjectPairs.map((p) => p.raw), ...workspaceFiles])]

  if (touchedFiles.length === 0) {
    if (workspaceScan) printWorkspaceHeader(workspaceScan)
    console.log('kaddo guard: no modified files detected.')
    printUntracked()
    return
  }

  const archDir = join(dir, ARCH_DIR)
  if (!exists(archDir)) {
    console.log('kaddo guard: no knowledge/ directory found. Run `kaddo init` first.')
    return
  }

  // Unified discovery (VS-046): guard analyzes exactly the artifacts explain/owners/context see.
  // Ownership scope (VS-060): active + completed Work Items; archived excluded unless requested.
  // Non-Work-Item artifacts (ADRs, etc.) are always considered.
  const includeArchived = opts.includeArchived === true
  const artifacts = discoverKnowledge(dir).filter(
    (a) => !(a.isWorkItem && a.lifecycle === 'archived' && !includeArchived)
  )
  const result = analyzeGuard(touchedFiles, artifacts, silentWithoutOwnership)

  // Run plugins on current-repo files only — workspace mode never reads sibling source.
  const pluginSignals = runPlugins(plugins, currentFiles, (filePath) => {
    const abs = join(dir, filePath)
    try { return exists(abs) ? readFile(abs) : null } catch { return null }
  })

  const fyiMatches = result.matches.filter((m) => !m.artifactWasModified)
  const alreadyIgnoredMatches = fyiMatches.filter((m) =>
    isIgnored(ignores, m.artifact.id || m.artifact.title)
  )
  const activeMatches = fyiMatches.filter(
    (m) => !isIgnored(ignores, m.artifact.id || m.artifact.title)
  )

  // Optional deterministic history (VS-063): `--record` persists this run to .kaddo/history/.
  // Never blocks, never touches src/ or knowledge/, never runs git.
  if (opts.record) {
    recordGuardRunDetails(dir, result, touchedFiles, includeArchived, jsonMode)
  }

  // JSON / CI mode — emit clean JSON early (no human headers), always when requested.
  if (jsonMode) {
    const ownerMapCI = loadOwners(dir)
    const matchedDomainsCI = collectMatchedDomains(activeMatches.map((m) => m.artifact.domains))
    const affectedOwnersCI = resolveAffectedOwners(matchedDomainsCI, ownerMapCI)
    printCIJson(dir, touchedFiles, activeMatches, alreadyIgnoredMatches.length, pluginSignals, affectedOwnersCI, workspaceScan, includeArchived, inProjectPairs.map((p) => ({ raw_path: p.raw, project_path: p.project })), outsideProjectFiles)
    return
  }

  if (result.silenced && pluginSignals.length === 0) {
    if (workspaceScan) printWorkspaceHeader(workspaceScan)
    return
  }

  if (result.matches.length === 0 && pluginSignals.length === 0) {
    if (workspaceScan) printWorkspaceHeader(workspaceScan)
    printHeader(displayTouched)
    printOwnershipScope(includeArchived)
    console.log('  No artifact ownership matches found.')
    console.log('')
    console.log('Note:')
    console.log('Guard checks ownership from active and completed Work Items.')
    console.log('Run `kaddo explain` to inspect ownership coverage.')
    printUntracked()
    return
  }

  if (workspaceScan) printWorkspaceHeader(workspaceScan)
  printHeader(displayTouched)
  printOwnershipScope(includeArchived)
  printUntracked()

  // Show active FYIs
  for (const match of activeMatches) {
    printFYI(match, dir)
  }

  // Show already-ignored artifacts (compact)
  if (alreadyIgnoredMatches.length > 0) {
    for (const match of alreadyIgnoredMatches) {
      const id = match.artifact.id || match.artifact.title
      const entry = isIgnored(ignores, id)!
      printIgnored(id, entry.reason)
    }
    console.log('')
  }

  // Show plugin signals
  printPluginSignals(pluginSignals)

  // Metadata health warnings (VS-084).
  const mh = analyzeMetadataHealth(dir)
  if (mh.findings.length > 0) {
    console.log('Metadata health:')
    for (const f of mh.findings) {
      console.log(`  ⚠ ${f.file}: ${f.detail}`)
    }
    console.log('')
  }

  // Legacy risk intersections (WI-012): detect when touched files overlap with known legacy risks.
  printLegacyRiskContext(dir, touchedFiles)

  // Cross-repo implementation evidence (VS-094).
  printCrossRepoEvidence(dir, artifacts, workspaceScan)

  // Scope coverage analysis (VS-095): validate module_coverage, impact_analysis, scope_confidence.
  printScopeCoverage(dir, artifacts)

  // Show domain owners for matched domains
  const ownerMap = loadOwners(dir)
  const matchedDomains = collectMatchedDomains(activeMatches.map((m) => m.artifact.domains))
  const affectedOwners = resolveAffectedOwners(matchedDomains, ownerMap)
  if (affectedOwners.length > 0) {
    console.log('Domain owners to notify:')
    for (const { domain, owners } of affectedOwners) {
      console.log(`  ${owners.join(', ')}  (${domain})`)
    }
    console.log('')
  }

  if (fyiMatches.length === 0) {
    if (pluginSignals.length === 0) {
      console.log('  All matched artifacts were updated in this diff.')
    }
    return
  }

  // Offer to ignore active FYIs interactively
  if (interactive && activeMatches.length > 0) {
    for (const match of activeMatches) {
      await offerIgnore(dir, match)
    }
  }
}

// Persist a deterministic guard run to .kaddo/history/ (VS-063, `--record`). Extracted from
// runGuard to keep that orchestrator readable (MAINT-C4).
function recordGuardRunDetails(
  dir: string,
  result: ReturnType<typeof analyzeGuard>,
  touchedFiles: string[],
  includeArchived: boolean,
  jsonMode: boolean | undefined
): void {
  const idOf = (m: ArtifactMatch) => m.artifact.id || m.artifact.title
  const matchedArtifacts = [...new Set(result.matches.map(idOf))]
  const updatedArtifacts = [...new Set(result.matches.filter((m) => m.artifactWasModified).map(idOf))]
  // One warning per touched code path that matches artifacts not all updated.
  const byPath = new Map<string, { related: Set<string>; updated: Set<string> }>()
  for (const m of result.matches) {
    for (const f of m.matchedFiles) {
      const e = byPath.get(f) ?? { related: new Set(), updated: new Set() }
      e.related.add(idOf(m))
      if (m.artifactWasModified) e.updated.add(idOf(m))
      byPath.set(f, e)
    }
  }
  const warnings: GuardWarning[] = []
  for (const [code_path, e] of byPath) {
    if ([...e.related].some((a) => !e.updated.has(a))) {
      warnings.push({
        type: 'possible-knowledge-drift',
        code_path,
        related_artifacts: [...e.related],
        updated_artifacts: [...e.updated],
        status: 'open',
      })
    }
  }
  const project = loadKaddoConfig(dir)?.project.name ?? 'unknown'
  const rec = recordGuardRun(dir, {
    project,
    scope: includeArchived ? 'active-completed-archived' : 'active-and-completed',
    touched_files: touchedFiles,
    matched_artifacts: matchedArtifacts,
    updated_artifacts: updatedArtifacts,
    warnings,
  })
  if (!jsonMode) {
    console.log('')
    console.log('Guard run recorded:')
    console.log(`- ${rec.runsPath}`)
    console.log(`- ${rec.summaryPath}`)
  }
}

// Legacy risk intersections (WI-012). Extracted from runGuard (MAINT-C4).
function printLegacyRiskContext(dir: string, touchedFiles: string[]): void {
  const legacyIntersections = analyzeLegacyRiskIntersections(dir, touchedFiles)
  if (legacyIntersections.length === 0) return
  console.log('Legacy risk context:')
  for (const li of legacyIntersections) {
    console.log(`  ⚠ ${li.riskId}: ${li.title}`)
    console.log(`    Blast radius: ${li.blastRadius} · Confidence: ${li.confidence}`)
    console.log(`    Touched files in risk area:`)
    for (const f of li.matchedFiles.slice(0, 5)) console.log(`      - ${f}`)
    if (li.matchedFiles.length > 5) console.log(`      …and ${li.matchedFiles.length - 5} more`)
  }
  console.log('')
  console.log('  These files intersect known legacy risks. Consider consulting')
  console.log('  `knowledge/legacy/risks.md` and the legacy-risk-assessment skill')
  console.log('  before completing this change.')
  console.log('')
}

// Cross-repo implementation evidence (VS-094). Extracted from runGuard (MAINT-C4).
function printCrossRepoEvidence(
  dir: string,
  artifacts: ReturnType<typeof discoverKnowledge>,
  workspaceScan: WorkspaceScan | null
): void {
  const registeredModuleIds = loadMappedModules(dir).map((m) => m.id)
  const modifiedRepoIds = workspaceScan
    ? [...new Set(workspaceScan.changedFiles.map((c) => c.repoId))]
    : []
  const wiArtifacts = artifacts.filter((a) => a.isWorkItem && a.affectedModules.length > 0)
  if (wiArtifacts.length === 0) return
  const evidenceSummaries: WIEvidenceSummary[] = []
  for (const wi of wiArtifacts) {
    const summary = analyzeCrossRepoEvidence({
      id: wi.id || wi.title,
      lifecycle: wi.lifecycle ?? 'ready',
      implementationStatus: wi.implementationStatus,
      validationStatus: wi.validationStatus,
      releaseStatus: wi.releaseStatus,
      affectedModules: wi.affectedModules,
      rawFrontmatter: wi.rawFrontmatter,
      registeredModuleIds,
      modifiedRepoIds,
    })
    if (summary.findings.length > 0) evidenceSummaries.push(summary)
  }
  if (evidenceSummaries.length > 0) {
    console.log('Cross-repo implementation evidence:')
    for (const s of evidenceSummaries) {
      console.log(`  ${s.id}:`)
      for (const f of s.findings) {
        let icon = '·'
        if (f.severity === 'blocking') icon = '✗'
        else if (f.severity === 'warning') icon = '!'
        console.log(`    ${icon} ${f.message}`)
      }
    }
    console.log('')
  }
}

// Scope coverage analysis (VS-095). Extracted from runGuard (MAINT-C4).
function printScopeCoverage(dir: string, artifacts: ReturnType<typeof discoverKnowledge>): void {
  const mappedModules = loadMappedModules(dir)
  const registeredModuleIdsForScope = mappedModules.map((m) => m.id)
  const frontendModuleIds = mappedModules
    .filter((m) => m.type === 'frontend' || m.type === 'web' || m.type === 'mobile' || m.type === 'ui')
    .map((m) => m.id)
  const wiArtifactsForScope = artifacts.filter((a) => a.isWorkItem)
  const scopeSummaries: ScopeCoverageSummary[] = []
  for (const wi of wiArtifactsForScope) {
    if (!wi.scopeConfidence && !wi.moduleCoverage && !wi.impactAnalysis) continue
    const summary = analyzeScopeCoverage(wi, registeredModuleIdsForScope, frontendModuleIds)
    if (summary.findings.length > 0) scopeSummaries.push(summary)
  }
  if (scopeSummaries.length === 0) return
  console.log('Scope coverage:')
  for (const s of scopeSummaries) {
    console.log(`  ${s.id}:`)
    for (const f of s.findings) {
      let icon = '·'
      if (f.severity === 'blocking') icon = '✗'
      else if (f.severity === 'warning') icon = '!'
      console.log(`    ${icon} ${f.message}`)
    }
  }
  console.log('')
}
