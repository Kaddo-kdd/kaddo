// Deterministic project explainer (VS-013).
//
// `buildProjectExplanation` gathers what Kaddo currently knows about a project from existing
// artifacts (config, scan baseline, architecture knowledge, work items, ownership) and reports
// what is missing plus actionable next steps. No LLM, no inference — pure file reads.

import { exists, readFile, readDir, join, isFile } from '../utils/fs.js'
import { loadConfig, isModule, languageLabel, projectLanguage } from './config.js'
import { discoverWorkItems } from '../services/knowledge-artifacts.js'
import { assessPhase } from './delivery-phase.js'
import { loadExternalCapsules, type ConsumedCapsule } from './capsule.js'
import { loadGraphSummary, type GraphSummary } from './graph.js'
import { loadGraphHints, type GraphHintsSummary } from './graph-hints.js'
import { discoverInstalledSkills, skillGroupCounts } from '../services/installed-skills.js'
import {
  loadMappedModules,
  presentArtifacts,
  type MappedModuleWithCoverage,
} from '../services/mapped-modules.js'
import { knowledgeLayers, renderLayersMarkdown, type LayerStatus } from './layers.js'
import { roadmapStats, type RoadmapStats } from './roadmap.js'
import { buildReadinessReport, type ReadinessReport } from './readiness.js'
import { buildTechDecisions, type TechDecisions } from './decisions.js'
import { installedAssetsSummary } from './assets.js'
import { buildRoadmapQuality, type RoadmapQuality } from './roadmap-quality.js'
import {
  LIFECYCLE_STATES,
  lifecycleStateOf,
  lifecycleCounts,
  emptyLifecycleCounts,
  isActiveState,
  type LifecycleState,
} from './lifecycle.js'
import { buildProjectRoute, renderRouteMarkdown, type ProjectRoute } from './project-route.js'
import { type ScanSignals, renderSignalsCompact, signalCount } from './scan-signals.js'
import { parseWorkItemSource, summarizeWorkItemSources, renderSourcesSummary } from './work-item-source.js'
import { analyzeMetadataHealth, type MetadataHealth } from './metadata-health.js'

const ARCH_DIR = 'knowledge'

export type ProjectExplanation = {
  project: {
    name: string
    state: string
    teamSize: string
    structure: string
    language: string
  }
  stack: {
    language?: string
    framework?: string
    packageManager?: string
    sourceDirectories: string[]
    migrationDirectories: string[]
    contractFiles: string[]
    infrastructureFiles: string[]
  } | null
  knowledge: {
    hasScan: boolean
    hasInventory: boolean
    hasContextPack: boolean
    hasUnderstand: boolean
    hasCapabilities: boolean
    hasArchitecture: boolean
    hasRoadmap: boolean
    hasAgents: boolean
  }
  workItems: {
    total: number
    inProgress: number
    done: number
    cancelled: number
    byState: Record<LifecycleState, number>
    byType: Record<string, number>
    initiatives: { name: string; states: Record<LifecycleState, number> }[]
    items: {
      id: string
      title: string
      type: string
      status: string
      lifecycle: LifecycleState
      initiative: string
      knowledgeLevel: string
      hasOwnership: boolean
      domains: string[]
      /** Source metadata (VS-082). */
      source: { type: string; id?: string; inferred: boolean }
    }[]
  }
  ownership: {
    workItemsTotal: number
    workItemsWithOwnership: number
    workItemsMissingOwnership: number
  }
  domains: string[]
  /** Possible duplicate Work Items (same source_id or normalized title). VS-052. */
  duplicateWorkItems: { reason: string; items: { id: string; title: string }[] }[]
  /** External Knowledge Capsules imported as context (VS-054). */
  externalCapsules: ConsumedCapsule[]
  /** Summary of the exported knowledge graph (VS-055); null if not exported yet. */
  graph: GraphSummary | null
  /** Summary of graph relationship-quality hints (VS-056); null if not exported yet. */
  graphHints: GraphHintsSummary | null
  /** Installed reusable skills (VS-059): total + per-group counts. */
  skills: { total: number; byGroup: Record<string, number> }
  layers: LayerStatus[]
  roadmap: RoadmapStats
  mappedModules: MappedModuleWithCoverage[]
  missingKnowledge: string[]
  suggestedNextSteps: string[]
  /** Project readiness: where the project sits in the Kaddo cycle + the single next step (VS-072.1). */
  readiness: ReadinessReport
  /** The unified next-step recommendation, shared across context/understand/explain (VS-073.2). */
  nextStepRecommendation: ReadinessReport['nextStepRecommendation']
  /** Technical decisions: candidates vs materialized ADRs (VS-075). */
  techDecisions: TechDecisions
  /** Tech knowledge layout: core artifacts, decisions and discovery notes (VS-075.2). */
  techKnowledge: {
    core: { currentState: boolean; codebase: boolean }
    discovery: { architectureNotes: boolean; decisionCandidates: boolean; legacyLocation: boolean }
  }
  /** Installed agent/skill version status vs the current package (VS-074.2). */
  installedAssets: ReturnType<typeof installedAssetsSummary>
  /** How well roadmap candidates are grounded in capabilities/signals (VS-077). */
  roadmapQuality: RoadmapQuality
  /** Project route progress map (VS-080). */
  projectRoute: ProjectRoute
  /** Scan signals: auth, payments, webhooks, etc. (VS-081). */
  scanSignals: ScanSignals | null
  /** Knowledge file metadata health (VS-084). */
  metadataHealth: MetadataHealth
  /** Whether this is a module repo (VS-093.1). */
  isModuleRepo: boolean
  /** Delivery summary for maintenance phase (VS-094.1). */
  deliverySummary: {
    completedWorkItems: number
    archivedWorkItems: number
    activeWorkItems: number
    implementationCompleted: number
    releaseBlocked: number
    releaseReady: number
  } | null
  /** Work Item scope coverage (VS-095). */
  scopeCoverage: {
    id: string
    scopeConfidence: { level: string; reasons: string[] } | null
    moduleCoverage: Record<string, { status: string; reason?: string }> | null
    unknownModules: string[]
    hasScopeCoverage: boolean
  }[]
  /** Cross-repo implementation evidence for WIs with affected_modules (VS-094). */
  implementationEvidence: {
    id: string
    lifecycle: string
    implementationStatus: string
    validationStatus: string
    releaseStatus: string
    affectedModules: string[]
    releaseGates: { id: string; status: string; reason?: string }[]
    completionExceptions: { id: string; status: string; reason?: string }[]
    repoEvidence: Record<string, { role: string; status: string }>
  }[]
}

function normalizeTitle(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Detect possible duplicate Work Items by shared source_id or normalized title (VS-052). */
export function findDuplicateWorkItems(
  items: { id: string; title: string; sourceId?: string }[]
): { reason: string; items: { id: string; title: string }[] }[] {
  const groups: { reason: string; items: { id: string; title: string }[] }[] = []
  const seen = new Set<string>()
  const bucket = (key: string, reason: string, pred: (i: typeof items[number]) => boolean) => {
    const matched = items.filter(pred)
    if (matched.length > 1) {
      const id = `${reason}:${key}:${matched.map((m) => m.id).sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).join(',')}`
      if (!seen.has(id)) {
        seen.add(id)
        groups.push({ reason, items: matched.map((m) => ({ id: m.id, title: m.title })) })
      }
    }
  }
  // Same roadmap source candidate.
  for (const sid of new Set(items.map((i) => i.sourceId).filter(Boolean) as string[])) {
    bucket(sid, `same source candidate (${sid})`, (i) => i.sourceId === sid)
  }
  // Same normalized title (catches translations after accent/whitespace normalization).
  for (const nt of new Set(items.map((i) => normalizeTitle(i.title)).filter(Boolean))) {
    bucket(nt, 'same normalized title', (i) => normalizeTitle(i.title) === nt)
  }
  return groups
}

function first(values: unknown): string | undefined {
  if (Array.isArray(values)) {
    const v = values.find((x) => typeof x === 'string' && x)
    return v ? String(v) : undefined
  }
  return typeof values === 'string' && values ? values : undefined
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v)).filter(Boolean) : []
}

type ScanDetected = {
  language?: string
  framework?: string
  packageManager?: string
  sourceDirectories: string[]
  migrationDirectories: string[]
  contractFiles: string[]
  infrastructureFiles: string[]
}

function loadScan(dir: string): ScanDetected | null {
  const scanPath = join(dir, '.kaddo', 'scan.json')
  if (!exists(scanPath)) return null
  try {
    const parsed = JSON.parse(readFile(scanPath)) as { detected?: Record<string, unknown> }
    const detected = parsed.detected ?? {}
    return {
      language: first(detected.languages),
      framework: first(detected.frameworks),
      packageManager: first(detected.packageManagers),
      sourceDirectories: toStringArray(detected.sourceDirectories),
      migrationDirectories: toStringArray(detected.migrationDirectories),
      contractFiles: toStringArray(detected.contractFiles),
      infrastructureFiles: toStringArray(detected.infrastructureFiles),
    }
  } catch {
    return null
  }
}

function loadScanSignals(dir: string): ScanSignals | null {
  const scanPath = join(dir, '.kaddo', 'scan.json')
  if (!exists(scanPath)) return null
  try {
    const parsed = JSON.parse(readFile(scanPath)) as { signals?: ScanSignals }
    return parsed.signals ?? null
  } catch {
    return null
  }
}

function hasAgents(dir: string): boolean {
  const agentsDir = join(dir, ARCH_DIR, 'agents')
  if (!exists(agentsDir)) return false
  // Agents install into per-layer subfolders (business/product/tech/…); also tolerate the
  // legacy flat layout. Any *-agent .md anywhere under knowledge/agents/ counts.
  function hasAgentMd(d: string): boolean {
    for (const e of readDir(d)) {
      const full = join(d, e)
      if (isFile(full)) {
        if (e.endsWith('-agent.md')) return true
      } else if (hasAgentMd(full)) {
        return true
      }
    }
    return false
  }
  return hasAgentMd(agentsDir)
}

function hasSkills(dir: string): boolean {
  const skillsDir = join(dir, ARCH_DIR, 'skills')
  if (!exists(skillsDir)) return false
  try {
    return readDir(skillsDir).some((e) => e.endsWith('.md') && isFile(join(skillsDir, e)))
  } catch {
    return false
  }
}

export function buildProjectExplanation(dir: string): ProjectExplanation {
  const config = loadConfig(dir)
  const project = {
    name: config?.project.name ?? 'unknown',
    state: config?.project.state ?? 'unknown',
    teamSize: config?.team.size ?? 'unknown',
    structure: config?.project.structure ?? 'unknown',
    language: config ? languageLabel(projectLanguage(config)) : 'English',
  }

  const scan = loadScan(dir)
  const stack = scan
    ? {
        language: scan.language,
        framework: scan.framework,
        packageManager: scan.packageManager,
        sourceDirectories: scan.sourceDirectories,
        migrationDirectories: scan.migrationDirectories,
        contractFiles: scan.contractFiles,
        infrastructureFiles: scan.infrastructureFiles,
      }
    : null

  // Layer presence is discovered by meaning (front-matter type), not exact file names, so
  // consolidated artifacts (business.md / product.md / codebase.md) count as real knowledge.
  const layers = knowledgeLayers(dir)
  const layerStatus = (name: string) => layers.find((l) => l.layer === name)?.status ?? 'Missing'

  const knowledge = {
    hasScan: scan !== null,
    hasInventory: exists(join(dir, ARCH_DIR, 'inventory.md')),
    hasContextPack: exists(join(dir, '.kaddo', 'context-pack.md')),
    hasUnderstand: exists(join(dir, '.kaddo', 'understand.md')),
    hasBusiness: exists(join(dir, 'knowledge/business/business.md')),
    hasProduct: exists(join(dir, 'knowledge/product/product.md')),
    hasCapabilities: layerStatus('Product') !== 'Missing',
    hasArchitecture: layerStatus('Tech') !== 'Missing',
    hasRoadmap: layerStatus('Delivery') !== 'Missing',
    hasAgents: hasAgents(dir),
    hasSkills: hasSkills(dir),
  }

  // Work Items come from the unified discovery service (VS-046): typed artifacts under
  // knowledge/delivery/work-items/** (recursive). This excludes ADRs, current-state, roadmap and
  // layer docs, and guarantees explain sees exactly what owners/guard/context see.
  const workItemArtifacts = discoverWorkItems(dir)

  const items = workItemArtifacts.map((a) => {
    const src = parseWorkItemSource(a.rawFrontmatter)
    return {
      id: a.id || a.title,
      title: a.title,
      type: a.type,
      status: a.status,
      lifecycle: lifecycleStateOf({ status: a.status, filePath: a.filePath }),
      initiative: a.initiative,
      knowledgeLevel: a.knowledgeLevel,
      hasOwnership: a.codeGlobs.length > 0,
      domains: a.domains,
      source: { type: src.type, ...(src.id ? { id: src.id } : {}), inferred: src.inferred },
    }
  })

  const byState = lifecycleCounts(items.map((i) => i.lifecycle))

  // Distribution by Work Item type (feature/bugfix/hotfix/spike/chore/…).
  const byType: Record<string, number> = {}
  for (const i of items) {
    const t = i.type || 'unknown'
    byType[t] = (byType[t] ?? 0) + 1
  }

  // Virtual grouping by initiative (functional traceability) — never folder-based.
  const initiativeMap = new Map<string, Record<LifecycleState, number>>()
  for (const i of items) {
    const name = i.initiative || 'Unassigned'
    if (!initiativeMap.has(name)) initiativeMap.set(name, emptyLifecycleCounts())
    initiativeMap.get(name)![i.lifecycle]++
  }
  const initiatives = [...initiativeMap.entries()]
    .map(([name, states]) => ({ name, states }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const workItems = {
    total: items.length,
    inProgress: items.filter((i) => i.lifecycle === 'in-progress').length,
    done: items.filter((i) => i.status === 'done').length,
    cancelled: items.filter((i) => i.status === 'cancelled').length,
    byState,
    byType,
    initiatives,
    items,
  }

  const withOwnership = items.filter((i) => i.hasOwnership).length
  const ownership = {
    workItemsTotal: items.length,
    workItemsWithOwnership: withOwnership,
    workItemsMissingOwnership: items.length - withOwnership,
  }

  const domains = [...new Set(workItemArtifacts.flatMap((a) => a.domains))].filter(Boolean)

  // Possible duplicate Work Items (VS-052) — non-blocking warning.
  const duplicateWorkItems = findDuplicateWorkItems(
    workItemArtifacts.map((a) => ({ id: a.id || a.title, title: a.title, sourceId: a.sourceId }))
  )

  // Roadmap candidates vs materialized Work Items (any roadmap format).
  const roadmapPath = join(dir, ARCH_DIR, 'delivery', 'roadmap.md')
  const roadmapMd = exists(roadmapPath) ? readFile(roadmapPath) : null
  const roadmap = roadmapStats(roadmapMd, items.length)

  // Multirepo modules registered with `kaddo modules map` (distinct from add-on modules
  // installed with `kaddo add`). Secondary repos are never scanned.
  const mappedModules = loadMappedModules(dir)

  const moduleRepo = config != null && isModule(config)

  const missingKnowledge: string[] = []
  if (moduleRepo) {
    if (!knowledge.hasScan) missingKnowledge.push('Scan baseline (.kaddo/scan.json)')
    if (!knowledge.hasContextPack) missingKnowledge.push('Context pack (.kaddo/context-pack.md)')
    if (!knowledge.hasArchitecture) missingKnowledge.push('Tech knowledge (knowledge/tech/)')
  } else {
    if (!knowledge.hasScan) missingKnowledge.push('Scan baseline (.kaddo/scan.json)')
    if (!knowledge.hasContextPack) missingKnowledge.push('Context pack (.kaddo/context-pack.md)')
    if (!knowledge.hasInventory) missingKnowledge.push('Inventory (knowledge/inventory.md)')
    if (!knowledge.hasCapabilities) missingKnowledge.push('Product knowledge (knowledge/product/)')
    if (!knowledge.hasArchitecture) missingKnowledge.push('Tech knowledge (knowledge/tech/)')
    if (!knowledge.hasRoadmap) missingKnowledge.push('Roadmap (knowledge/delivery/roadmap.md)')
    if (!knowledge.hasAgents) missingKnowledge.push('Agents (knowledge/agents/)')
    if (items.length === 0) missingKnowledge.push('Work items (knowledge/delivery/work-items/)')
  }

  const suggestedNextSteps: string[] = []
  if (moduleRepo) {
    if (!knowledge.hasScan) {
      suggestedNextSteps.push('Run `kaddo scan` to detect the technical stack.')
    } else if (!knowledge.hasContextPack) {
      suggestedNextSteps.push('Run `kaddo context` to prepare an LLM context pack.')
    } else if (!knowledge.hasArchitecture) {
      suggestedNextSteps.push('Use module-context-agent to refine knowledge/tech/module/module-context.md.')
    } else {
      suggestedNextSteps.push('Return to the core repository.')
      suggestedNextSteps.push('Create or continue the Work Item from the core.')
      suggestedNextSteps.push('Add this module to `affected_modules` when the change touches it.')
      suggestedNextSteps.push('Re-run `kaddo context` and `kaddo understand` from the core.')
    }
  } else {
    const baselineIncomplete = !knowledge.hasBusiness || !knowledge.hasProduct
    if (baselineIncomplete) {
      suggestedNextSteps.push('Run `kaddo bootstrap` to create the project knowledge baseline.')
      if (!knowledge.hasAgents) suggestedNextSteps.push('Then run `kaddo add agents`.')
      if (!knowledge.hasSkills) suggestedNextSteps.push('Then run `kaddo add skills`.')
      suggestedNextSteps.push('Then run `kaddo context`.')
      suggestedNextSteps.push('Then run `kaddo understand`.')
    } else {
      if (!knowledge.hasScan) {
        suggestedNextSteps.push('Run `kaddo scan` to detect the technical stack.')
      } else if (!knowledge.hasContextPack) {
        suggestedNextSteps.push('Run `kaddo context` to prepare an LLM context pack.')
      }
      if (!knowledge.hasAgents) {
        suggestedNextSteps.push('Run `kaddo add agents` to install knowledge agents.')
      }
      if (!knowledge.hasCapabilities) {
        suggestedNextSteps.push('Use capability-agent to generate knowledge/product/capabilities.md.')
      }
      if (!knowledge.hasArchitecture) {
        suggestedNextSteps.push('Use architecture-agent to generate knowledge/tech/current-state.md.')
      }
      if (!knowledge.hasRoadmap) {
        suggestedNextSteps.push('Use roadmap-agent to generate knowledge/delivery/roadmap.md.')
      } else if (roadmap.remaining > 0) {
        suggestedNextSteps.push(
          `Materialize ${roadmap.remaining} roadmap candidate(s) with \`kaddo create --from roadmap\`.`
        )
      }
      if (items.length === 0 && !roadmap.present) {
        suggestedNextSteps.push('Create your first Work Item with `kaddo create`.')
      } else if (ownership.workItemsMissingOwnership > 0) {
        suggestedNextSteps.push(
          'Run `kaddo owners suggest` for Work Items without code ownership.'
        )
      }
    }
  }

  const readiness = buildReadinessReport(dir)

  return {
    project,
    stack,
    knowledge,
    workItems,
    ownership,
    domains,
    duplicateWorkItems,
    externalCapsules: loadExternalCapsules(dir),
    graph: loadGraphSummary(dir),
    graphHints: loadGraphHints(dir),
    skills: (() => {
      const installed = discoverInstalledSkills(dir)
      return { total: installed.length, byGroup: skillGroupCounts(installed) }
    })(),
    layers,
    roadmap,
    mappedModules,
    missingKnowledge,
    suggestedNextSteps,
    readiness,
    nextStepRecommendation: readiness.nextStepRecommendation,
    techDecisions: buildTechDecisions(dir),
    techKnowledge: {
      core: {
        currentState: exists(join(dir, 'knowledge/tech/current-state.md')),
        codebase: exists(join(dir, 'knowledge/tech/codebase.md')),
      },
      discovery: {
        architectureNotes:
          exists(join(dir, 'knowledge/tech/discovery/architecture-notes.md')) ||
          exists(join(dir, 'knowledge/tech/architecture-notes.md')),
        decisionCandidates:
          exists(join(dir, 'knowledge/tech/discovery/decision-candidates.md')) ||
          exists(join(dir, 'knowledge/tech/decision-candidates.md')),
        legacyLocation:
          exists(join(dir, 'knowledge/tech/architecture-notes.md')) ||
          exists(join(dir, 'knowledge/tech/decision-candidates.md')),
      },
    },
    installedAssets: installedAssetsSummary(dir),
    roadmapQuality: buildRoadmapQuality(dir),
    projectRoute: buildProjectRoute(dir),
    scanSignals: loadScanSignals(dir),
    metadataHealth: analyzeMetadataHealth(dir),
    isModuleRepo: config != null && isModule(config),
    deliverySummary: (() => {
      const completed = workItemArtifacts.filter((a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }) === 'completed')
      const archived = workItemArtifacts.filter((a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }) === 'archived')
      const active = workItemArtifacts.filter((a) => isActiveState(lifecycleStateOf({ status: a.status, filePath: a.filePath })))
      if (completed.length === 0 && archived.length === 0) return null
      return {
        completedWorkItems: completed.length,
        archivedWorkItems: archived.length,
        activeWorkItems: active.length,
        implementationCompleted: completed.filter((a) => a.implementationStatus === 'completed').length,
        releaseBlocked: completed.filter((a) => a.releaseStatus === 'blocked').length,
        releaseReady: completed.filter((a) => a.releaseStatus === 'ready' || a.releaseStatus === 'released').length,
      }
    })(),
    scopeCoverage: workItemArtifacts
      .filter((a) => a.scopeConfidence || a.moduleCoverage || a.impactAnalysis)
      .map((a) => {
        const unknownModules = a.moduleCoverage
          ? Object.entries(a.moduleCoverage).filter(([, v]) => v.status === 'unknown').map(([k]) => k)
          : []
        return {
          id: a.id || a.title,
          scopeConfidence: a.scopeConfidence,
          moduleCoverage: a.moduleCoverage,
          unknownModules,
          hasScopeCoverage: true,
        }
      }),
    implementationEvidence: workItemArtifacts
      .filter((a) => a.affectedModules.length > 0)
      .map((a) => {
        const fm = a.rawFrontmatter
        const evidence = fm.implementation_evidence as { repositories?: Record<string, Record<string, unknown>> } | undefined
        const repos = evidence?.repositories ?? {}
        const repoEvidence: Record<string, { role: string; status: string }> = {}
        for (const [repoId, data] of Object.entries(repos)) {
          repoEvidence[repoId] = {
            role: String(data.role ?? (repoId === 'core' ? 'core' : 'module')),
            status: String(data.status ?? 'unknown'),
          }
        }
        const lc = lifecycleStateOf({ status: a.status, filePath: a.filePath })
        const historicalDefault = lc === 'completed' || lc === 'archived' ? 'not-assessed' : 'not-started'
        return {
          id: a.id || a.title,
          lifecycle: lc,
          implementationStatus: a.implementationStatus || historicalDefault,
          validationStatus: a.validationStatus || historicalDefault,
          releaseStatus: a.releaseStatus || 'not-assessed',
          affectedModules: a.affectedModules,
          releaseGates: (Array.isArray(fm.release_gates) ? fm.release_gates : []) as { id: string; status: string; reason?: string }[],
          completionExceptions: (Array.isArray(fm.completion_exceptions) ? fm.completion_exceptions : []) as { id: string; status: string; reason?: string }[],
          repoEvidence,
        }
      }),
  }
}

function stateLabel(state: string): string {
  return state === 'pre-ai' ? 'pre-ai' : state
}

/** Pluralized, capitalized label for a Work Item type (e.g. feature → Features). */
function typeLabel(type: string): string {
  const cap = type.charAt(0).toUpperCase() + type.slice(1)
  return cap.endsWith('s') ? cap : `${cap}s`
}

const LIFECYCLE_LABEL: Record<LifecycleState, string> = {
  draft: 'Draft',
  ready: 'Ready',
  'in-progress': 'In Progress',
  blocked: 'Blocked',
  completed: 'Completed',
  archived: 'Archived',
}

// renderExplanationHuman is assembled from small, independent section renderers
// (S3776 refactor, issue #8 MAINT-C1). Each helper returns the exact lines it
// contributed before — including its trailing blank line — so the concatenated
// output is byte-for-byte identical to the previous monolithic implementation.

function explainProjectSection(exp: ProjectExplanation): string[] {
  return [
    '# Project Explanation',
    '',
    '## Project',
    `- Name: ${exp.project.name}`,
    `- State: ${stateLabel(exp.project.state)}`,
    `- Team: ${exp.project.teamSize}`,
    `- Structure: ${exp.project.structure}`,
    `- Project language: ${exp.project.language}`,
    '',
    '## Knowledge Layers',
    renderLayersMarkdown(exp.layers),
    '',
  ]
}

function explainStackSection(exp: ProjectExplanation): string[] {
  if (!exp.stack) return []
  const lines: string[] = ['## Detected Stack']
  if (exp.stack.language) lines.push(`- Language: ${exp.stack.language}`)
  if (exp.stack.framework) lines.push(`- Framework: ${exp.stack.framework}`)
  if (exp.stack.packageManager) lines.push(`- Package manager: ${exp.stack.packageManager}`)
  if (exp.stack.sourceDirectories.length > 0)
    lines.push(`- Source: ${exp.stack.sourceDirectories.join(', ')}`)
  if (exp.stack.migrationDirectories.length > 0)
    lines.push(`- Migrations: ${exp.stack.migrationDirectories.join(', ')}`)
  if (exp.stack.infrastructureFiles.length > 0)
    lines.push(`- Infrastructure: ${exp.stack.infrastructureFiles.join(', ')}`)
  lines.push('')
  return lines
}

function explainScanSignalsSection(exp: ProjectExplanation): string[] {
  // Scan Signals (VS-081)
  if (!(exp.scanSignals && signalCount(exp.scanSignals) > 0)) return []
  return ['## Scan Signals', renderSignalsCompact(exp.scanSignals)]
}

function explainKnowledgeStatusSection(exp: ProjectExplanation): string[] {
  const ls = (name: string) => exp.layers.find((l) => l.layer === name)?.status ?? 'Missing'
  const lines: string[] = ['## Knowledge Status']
  lines.push(`- Inventory: ${exp.knowledge.hasInventory ? 'available' : 'missing'}`)
  lines.push(`- Context pack: ${exp.knowledge.hasContextPack ? 'available' : 'missing'}`)
  if (exp.isModuleRepo) {
    lines.push('- Business: Not applicable')
    lines.push('- Product: Not applicable')
    lines.push(`- Tech: ${ls('Tech')}`)
    lines.push('- Delivery: Managed by core')
    lines.push('- Agents: Managed by core')
  } else {
    lines.push(`- Business: ${ls('Business')}`)
    lines.push(`- Product: ${ls('Product')}`)
    lines.push(`- Tech: ${ls('Tech')}`)
    lines.push(`- Delivery: ${ls('Delivery')}`)
    lines.push(`- Agents: ${exp.knowledge.hasAgents ? 'available' : 'missing'}`)
  }
  if (exp.roadmap.present) {
    lines.push(`- Roadmap initiatives: ${exp.roadmap.initiatives}`)
    lines.push(`- Work Item candidates: ${exp.roadmap.work_item_candidates}`)
    lines.push(`- Materialized Work Items: ${exp.roadmap.materialized_work_items}`)
    if (exp.roadmap.remaining_work_item_candidates > 0)
      lines.push(`- Remaining Work Item candidates: ${exp.roadmap.remaining_work_item_candidates}`)
  } else {
    lines.push(`- Work items: ${exp.workItems.total}`)
  }
  lines.push(
    `- Ownership coverage: ${exp.ownership.workItemsWithOwnership}/${exp.ownership.workItemsTotal} work items`
  )
  lines.push('')
  return lines
}

function explainWorkItemsSection(exp: ProjectExplanation): string[] {
  if (!(exp.workItems.total > 0)) return []
  const lines: string[] = ['## Work Items']
  for (const s of LIFECYCLE_STATES) {
    lines.push(`- ${LIFECYCLE_LABEL[s]}: ${exp.workItems.byState[s]}`)
  }
  lines.push('')

  // Distribution by type (VS-045) — keeps chores/tooling distinct from features.
  const typeEntries = Object.entries(exp.workItems.byType).sort((a, b) => b[1] - a[1])
  if (typeEntries.length > 0) {
    lines.push('## Work Items by Type')
    for (const [t, n] of typeEntries) lines.push(`- ${typeLabel(t)}: ${n}`)
    lines.push('')
  }

  // Work Item Sources (VS-082) — non-intrusive summary of where work comes from.
  const sourceCounts: Record<string, number> = {}
  for (const i of exp.workItems.items) {
    const t = i.source?.type ?? 'unknown'
    sourceCounts[t] = (sourceCounts[t] ?? 0) + 1
  }
  const sourceEntries = Object.entries(sourceCounts).filter(([, n]) => n > 0)
  if (sourceEntries.length > 0) {
    lines.push('## Work Item Sources')
    for (const [t, n] of sourceEntries) lines.push(`- ${t.charAt(0).toUpperCase() + t.slice(1)}: ${n}`)
    lines.push('')
  }

  // Virtual grouping by initiative (functional traceability, not folders).
  const grouped = exp.workItems.initiatives.filter((g) =>
    LIFECYCLE_STATES.some((s) => g.states[s] > 0)
  )
  if (grouped.length > 0) {
    lines.push('## Work Items by Initiative')
    for (const g of grouped) {
      const parts = LIFECYCLE_STATES.filter((s) => g.states[s] > 0).map(
        (s) => `${LIFECYCLE_LABEL[s]}: ${g.states[s]}`
      )
      lines.push(`- ${g.name} — ${parts.join(' · ')}`)
    }
    lines.push('')
  }
  return lines
}

function explainInProgressSection(exp: ProjectExplanation): string[] {
  const active = exp.workItems.items.filter((i) => i.lifecycle === 'in-progress')
  if (active.length === 0) return []
  const lines: string[] = ['## In Progress']
  for (const wi of active) {
    const level = wi.knowledgeLevel ? ` [${wi.knowledgeLevel}]` : ''
    const owned = wi.hasOwnership ? ' ●' : ' ○'
    lines.push(`-${owned} ${wi.id}${level} — ${wi.title}`)
  }
  lines.push('')
  return lines
}

function explainImplementationEvidenceSection(exp: ProjectExplanation): string[] {
  // Implementation Evidence (VS-094): cross-repo evidence for WIs with affected_modules.
  if (exp.implementationEvidence.length === 0) return []
  const lines: string[] = ['## Implementation Evidence']
  for (const ev of exp.implementationEvidence) {
    lines.push('')
    lines.push(`### ${ev.id}`)
    lines.push(`- Lifecycle: ${ev.lifecycle.charAt(0).toUpperCase() + ev.lifecycle.slice(1)}`)
    lines.push(`- Implementation: ${ev.implementationStatus}`)
    lines.push(`- Validation: ${ev.validationStatus}`)
    lines.push(`- Release: ${ev.releaseStatus}`)
    if (Object.keys(ev.repoEvidence).length > 0) {
      lines.push('Repositories:')
      for (const [repoId, info] of Object.entries(ev.repoEvidence)) {
        lines.push(`- ${repoId} — ${info.status}`)
      }
    } else if (ev.affectedModules.length > 0) {
      lines.push(`Affected modules: ${ev.affectedModules.join(', ')}`)
    }
    const pendingGates = ev.releaseGates.filter((g) => g.status === 'blocked' || g.status === 'pending')
    if (pendingGates.length > 0) {
      lines.push('Pending release gates:')
      for (const g of pendingGates) lines.push(`- ${g.id}${g.reason ? ` — ${g.reason}` : ''}`)
    }
    const acceptedExceptions = ev.completionExceptions.filter((e) => e.status === 'accepted' || e.status === 'deferred')
    if (acceptedExceptions.length > 0) {
      lines.push('Completion exceptions:')
      for (const e of acceptedExceptions) lines.push(`- ${e.id}: ${e.status}${e.reason ? ` — ${e.reason}` : ''}`)
    }
  }
  lines.push('')
  return lines
}

function explainScopeCoverageSection(exp: ProjectExplanation): string[] {
  // Scope Coverage (VS-095).
  if (exp.scopeCoverage.length === 0) return []
  const lines: string[] = ['## Work Item Scope Coverage']
  for (const sc of exp.scopeCoverage) {
    lines.push('')
    lines.push(`### ${sc.id}`)
    if (sc.scopeConfidence) lines.push(`- Scope confidence: ${sc.scopeConfidence.level}`)
    if (sc.moduleCoverage) {
      const affected = Object.entries(sc.moduleCoverage).filter(([, v]) => v.status === 'affected').map(([k]) => k)
      const reviewed = Object.entries(sc.moduleCoverage).filter(([, v]) => v.status === 'reviewed-not-affected').map(([k]) => k)
      const unknown = Object.entries(sc.moduleCoverage).filter(([, v]) => v.status === 'unknown').map(([k]) => k)
      if (affected.length > 0) lines.push(`Affected: ${affected.join(', ')}`)
      if (reviewed.length > 0) lines.push(`Reviewed, not affected: ${reviewed.join(', ')}`)
      if (unknown.length > 0) lines.push(`Unknown: ${unknown.join(', ')}`)
    }
  }
  lines.push('')
  return lines
}

function explainDomainsSection(exp: ProjectExplanation): string[] {
  if (exp.domains.length === 0) return []
  return ['## Domains', `- ${exp.domains.join(', ')}`, '']
}

function explainModulesSection(exp: ProjectExplanation): string[] {
  const lines: string[] = ['## Mapped Modules']
  if (exp.mappedModules.length > 0) {
    for (const m of exp.mappedModules) {
      const owner = m.owner ? ` — owner: ${m.owner}` : ''
      lines.push(`- ${m.id} — ${m.type ?? 'unknown'} — ${m.repoPath || '—'}${owner}`)
    }
    lines.push('')
    lines.push('## Module Artifact Coverage')
    for (const m of exp.mappedModules) {
      const present = presentArtifacts(m.artifacts)
      lines.push(`- ${m.id}: ${present.length > 0 ? present.join(', ') : 'none'}`)
    }
    lines.push('')
  } else {
    lines.push('- Mapped modules: 0')
    lines.push('')
  }
  return lines
}

function explainCapsulesSection(exp: ProjectExplanation): string[] {
  // External Knowledge Capsules (VS-054) + staleness warning.
  if (exp.externalCapsules.length === 0) return []
  const lines: string[] = [`## External Knowledge Capsules: ${exp.externalCapsules.length}`]
  for (const cap of exp.externalCapsules) {
    const owner = cap.owner ? ` — owner: ${cap.owner}` : ''
    lines.push(`- ${cap.system}${owner}`)
    if (cap.ageDays !== null && cap.ageDays >= 90) {
      lines.push(`  ⚠ capsule last updated ${cap.ageDays} days ago — it may be stale.`)
    }
  }
  lines.push('')
  return lines
}

function explainGraphSection(exp: ProjectExplanation): string[] {
  // Knowledge Graph summary (VS-055) — shown only if `kaddo graph export` has been run.
  if (!exp.graph) return []
  const lines: string[] = ['## Knowledge Graph']
  lines.push(`- Scope: ${exp.graph.scope}`)
  lines.push(`- Nodes: ${exp.graph.nodes}`)
  lines.push(`- Edges: ${exp.graph.edges}`)
  if (exp.graphHints) {
    lines.push(`- Quality: ${exp.graphHints.quality}`)
    lines.push(`- Hints: ${exp.graphHints.totalHints}`)
  }
  if (exp.graph.scopeReason) lines.push(`- Reason: ${exp.graph.scopeReason}`)
  if (exp.graph.generatedAt) lines.push(`- Last exported: ${exp.graph.generatedAt}`)
  // Tip when the active graph is empty because there are no active Work Items (VS-060).
  if (exp.graph.scope === 'active' && exp.graphHints?.quality === 'empty') {
    lines.push('- Tip: Run `kaddo graph export --scope all` to include completed Work Items')
  }
  lines.push('')
  return lines
}

function explainSkillsSection(exp: ProjectExplanation): string[] {
  // Installed reusable skills (VS-059).
  if (!(exp.skills.total > 0)) return []
  const lines: string[] = [`## Skills installed: ${exp.skills.total}`]
  const groups = Object.entries(exp.skills.byGroup).sort((a, b) => a[0].localeCompare(b[0]))
  if (groups.length > 0) {
    lines.push('Groups:')
    for (const [g, n] of groups) lines.push(`- ${g}: ${n}`)
  }
  lines.push('')
  return lines
}

function explainMissingKnowledgeSection(exp: ProjectExplanation): string[] {
  if (exp.missingKnowledge.length === 0) return []
  const lines: string[] = ['## Missing Knowledge']
  for (const m of exp.missingKnowledge) lines.push(`- ${m}`)
  lines.push('')
  return lines
}

function explainDuplicatesSection(exp: ProjectExplanation): string[] {
  if (exp.duplicateWorkItems.length === 0) return []
  const lines: string[] = ['## Possible Duplicate Work Items']
  for (const g of exp.duplicateWorkItems) {
    lines.push(`- ${g.reason}:`)
    for (const i of g.items) lines.push(`  - ${i.id} — ${i.title}`)
  }
  lines.push('Review before continuing (non-blocking).')
  lines.push('')
  return lines
}

function explainPhaseSection(exp: ProjectExplanation): string[] {
  // Project Route (VS-080): visual progress within the lifecycle.
  const lines: string[] = [renderRouteMarkdown(exp.projectRoute)]
  // Phase + reason (VS-047): explain why the project is where it is, from real knowledge state.
  const assessment = assessPhase(exp)
  lines.push('## Phase')
  lines.push(`- Phase: ${assessment.phase}`)
  if (assessment.reasons.length > 0) {
    lines.push('- Reason:')
    for (const r of assessment.reasons) lines.push(`  - ${r}`)
  }
  // Unified next step (VS-073.2): the Phase section and Project Readiness show the SAME step.
  lines.push(`- Next step: ${exp.readiness.recommended_next_step.label}`)
  lines.push('')
  return lines
}

function explainDeliverySummarySection(exp: ProjectExplanation): string[] {
  // Delivery Summary (VS-094.1): show previous delivery when in maintenance.
  if (!exp.deliverySummary) return []
  const ds = exp.deliverySummary
  const lines: string[] = ['## Delivery Summary']
  lines.push(`- Completed Work Items: ${ds.completedWorkItems}`)
  if (ds.archivedWorkItems > 0) lines.push(`- Archived Work Items: ${ds.archivedWorkItems}`)
  lines.push(`- Active Work Items: ${ds.activeWorkItems}`)
  if (ds.implementationCompleted > 0) lines.push(`- Implementation completed: ${ds.implementationCompleted}`)
  if (ds.releaseBlocked > 0) lines.push(`- Release blocked: ${ds.releaseBlocked}`)
  if (ds.releaseReady > 0) lines.push(`- Release ready: ${ds.releaseReady}`)
  lines.push('')
  return lines
}

function explainSuggestedNextStepsSection(exp: ProjectExplanation): string[] {
  // Suggested Next Steps (VS-079): in a delivery phase, lead with the state-aware primary step and its
  // parallel (secondary) recommendations; otherwise fall back to the early-phase guidance list.
  const rec = exp.nextStepRecommendation
  const secondary = rec.secondary ?? []
  const steps =
    secondary.length > 0 || /Delivery|Active|Maintenance/.test(rec.phase)
      ? [rec.label, ...secondary.map((s) => s.label)]
      : exp.suggestedNextSteps
  if (steps.length === 0) return []
  const lines: string[] = ['## Suggested Next Steps']
  steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`))
  lines.push('')
  return lines
}

function explainReadinessSection(exp: ProjectExplanation): string[] {
  // Project Readiness (VS-072.1): where the project sits in the Kaddo cycle + the single next step.
  const r = exp.readiness
  const s = r.signals
  const lines: string[] = ['## Project Readiness']
  lines.push(`- overall: ${r.overall}`)
  if (r.overall !== 'not-initialized' && r.overall !== 'not-applicable' && r.overall !== 'legacy-project') {
    lines.push(`- bootstrap baseline: ${s.bootstrap_baseline}`)
    lines.push(`- scan: ${s.scan}`)
    lines.push(`- understand: ${s.understand}`)
    lines.push(`- agents: ${s.agents}`)
    lines.push(`- skills: ${s.skills}`)
    if (exp.isModuleRepo) {
      lines.push('- business: not-applicable')
      lines.push('- product: not-applicable')
    } else {
      lines.push(`- business: ${s.business}`)
      lines.push(`- product: ${s.product}`)
    }
    lines.push(`- capabilities: ${s.capabilities}`)
    lines.push(`- current-state: ${s.current_state}`)
    lines.push(`- codebase: ${s.codebase}`)
    if (s.module_context != null) {
      lines.push(`- module-context: ${s.module_context}`)
    }
    if (!exp.isModuleRepo) {
      lines.push(`- roadmap: ${s.roadmap}`)
      lines.push(`- work-items: ${s.work_items}`)
      if (exp.deliverySummary) {
        lines.push(`- work-items completed: ${exp.deliverySummary.completedWorkItems}`)
        lines.push(`- work-items active: ${exp.deliverySummary.activeWorkItems}`)
      }
      lines.push(`- adapters: ${s.adapters.length > 0 ? s.adapters.join(', ') + ' installed' : 'none installed'}`)
    } else {
      lines.push('- roadmap: managed-by-core')
      lines.push('- work-items: managed-by-core')
    }
    lines.push(`- blocking open questions: ${s.blocking_open_questions}`)
    lines.push(`- assumptions: ${s.assumed_questions}`)
    lines.push(`- deferred: ${s.deferred_questions}`)
  }
  lines.push('')
  lines.push('### Recommended next step')
  lines.push(r.recommended_next_step.label)
  lines.push('')
  return lines
}

function explainTechKnowledgeSection(exp: ProjectExplanation): string[] {
  // Tech Knowledge (VS-075.2): core artifacts vs decisions vs discovery notes.
  const td = exp.techDecisions
  const tk = exp.techKnowledge
  const mark = (b: boolean) => (b ? '✓' : '✗')
  const lines: string[] = ['## Tech Knowledge']
  lines.push('Core:')
  lines.push(`- ${mark(tk.core.currentState)} current-state.md`)
  lines.push(`- ${mark(tk.core.codebase)} codebase.md`)
  lines.push('Decisions:')
  lines.push(`- ADRs: ${td.adrs} (draft: ${td.draft_adrs}, accepted: ${td.accepted_adrs}) · status: ${td.status}`)
  lines.push('Discovery:')
  lines.push(`- ${mark(tk.discovery.architectureNotes)} architecture-notes.md`)
  lines.push(`- ${mark(tk.discovery.decisionCandidates)} decision-candidates.md`)
  lines.push('')
  if (td.candidates > 0 && td.adrs === 0) {
    lines.push('Use the adr-writing skill to materialize decision candidates into ADRs (`kaddo adr`) before implementing related technical Work Items.')
    lines.push('')
  }
  if (tk.discovery.legacyLocation) {
    lines.push('Tech discovery files are in the legacy `knowledge/tech/` root. Suggested cleanup: run `kaddo tech organize`.')
    lines.push('')
  }
  return lines
}

function explainRoadmapStatusSection(exp: ProjectExplanation): string[] {
  // Roadmap Status (VS-077.1): separate initiatives from Work Item candidates and materialization.
  if (!exp.roadmap.present) return []
  return [
    '## Roadmap Status',
    `- Initiatives: ${exp.roadmap.initiatives}`,
    `- Work Item candidates: ${exp.roadmap.work_item_candidates}`,
    `- Materialized Work Items: ${exp.roadmap.materialized_work_items}`,
    `- Remaining Work Item candidates: ${exp.roadmap.remaining_work_item_candidates}`,
    '',
  ]
}

function explainRoadmapQualitySection(exp: ProjectExplanation): string[] {
  // Roadmap Quality (VS-077 / VS-077.1): grade initiatives and Work Item candidates separately.
  const rq = exp.roadmapQuality
  const rqi = rq.initiatives
  const rqw = rq.work_item_candidates
  if (!(rqi.total > 0 || rqw.total > 0)) return []
  const lines: string[] = ['## Roadmap Quality']
  if (rqi.total > 0) {
    lines.push('Initiatives:')
    lines.push(`- Candidates evaluated: ${rqi.total}`)
    lines.push(`- Grounded: ${rqi.grounded}/${rqi.total}`)
    lines.push(`- With related domain: ${rqi.with_related_domain}/${rqi.total}`)
    lines.push(`- With related capability: ${rqi.with_related_capability}/${rqi.total}`)
    lines.push(`- With source signals: ${rqi.with_source_signals}/${rqi.total}`)
  }
  if (rqw.total > 0) {
    lines.push('')
    lines.push('Work Item Candidates:')
    lines.push(`- Candidates: ${rqw.total}`)
    lines.push(`- With source initiative: ${rqw.with_source_initiative}/${rqw.total}`)
    lines.push(`- With related domain: ${rqw.with_related_domain}/${rqw.total}`)
    lines.push(`- With related capability: ${rqw.with_related_capability}/${rqw.total}`)
  }
  if (rqi.needs_refinement) {
    lines.push('')
    lines.push('Roadmap quality: needs refinement.')
    lines.push('Suggested: use roadmap-agent to add domain / capability / source signals.')
  } else if (rqw.total > 0) {
    lines.push('')
    lines.push('Work Item candidate quality: good.')
  }
  lines.push('')
  return lines
}

function explainInstalledAssetsSection(exp: ProjectExplanation): string[] {
  // Installed Assets (VS-074.2): agent/skill version alignment with the current package.
  const ia = exp.installedAssets
  const agentsInstalled = ia.agents.total - ia.agents.missing
  const skillsInstalled = ia.skills.total - ia.skills.missing
  if (!(agentsInstalled > 0 || skillsInstalled > 0)) return []
  const issues = (s: typeof ia.agents) =>
    [s.outdated ? `${s.outdated} outdated` : '', s.unknown_version ? `${s.unknown_version} unknown-version` : '', s.modified ? `${s.modified} modified` : '']
      .filter(Boolean)
      .join(', ')
  const lines: string[] = ['## Installed Assets']
  lines.push(`- CLI version: ${ia.version}`)
  lines.push(`- Agents: ${agentsInstalled} installed${issues(ia.agents) ? ` (${issues(ia.agents)})` : ''}`)
  lines.push(`- Skills: ${skillsInstalled} installed${issues(ia.skills) ? ` (${issues(ia.skills)})` : ''}`)
  if (ia.agents.outdated + ia.agents.unknown_version + ia.skills.outdated + ia.skills.unknown_version > 0) {
    lines.push('')
    lines.push('Suggested: run `kaddo agents status` and `kaddo skills status`.')
  }
  lines.push('')
  return lines
}

function explainMetadataHealthSection(exp: ProjectExplanation): string[] {
  // Metadata health (VS-084).
  if (exp.metadataHealth.findings.length === 0) return []
  const lines: string[] = ['## Metadata Health']
  for (const f of exp.metadataHealth.findings) {
    lines.push(`- \`${f.file}\`: ${f.detail}`)
  }
  lines.push('')
  return lines
}

export function renderExplanationHuman(exp: ProjectExplanation): string {
  const lines: string[] = [
    ...explainProjectSection(exp),
    ...explainStackSection(exp),
    ...explainScanSignalsSection(exp),
    ...explainKnowledgeStatusSection(exp),
    ...explainWorkItemsSection(exp),
    ...explainInProgressSection(exp),
    ...explainImplementationEvidenceSection(exp),
    ...explainScopeCoverageSection(exp),
    ...explainDomainsSection(exp),
    ...explainModulesSection(exp),
    ...explainCapsulesSection(exp),
    ...explainGraphSection(exp),
    ...explainSkillsSection(exp),
    ...explainMissingKnowledgeSection(exp),
    ...explainDuplicatesSection(exp),
    ...explainPhaseSection(exp),
    ...explainDeliverySummarySection(exp),
    ...explainSuggestedNextStepsSection(exp),
    ...explainReadinessSection(exp),
    ...explainTechKnowledgeSection(exp),
    ...explainRoadmapStatusSection(exp),
    ...explainRoadmapQualitySection(exp),
    ...explainInstalledAssetsSection(exp),
    ...explainMetadataHealthSection(exp),
  ]
  return lines.join('\n').trimEnd() + '\n'
}

export function renderExplanationAgent(exp: ProjectExplanation): string {
  // Expose mapped modules under a stable snake_case key for agents, distinct from add-on
  // `installed_modules`. The rest of the explanation is emitted as-is. `readiness` is emitted as-is.
  const { mappedModules, ...rest } = exp
  return JSON.stringify({ ...rest, mapped_modules: mappedModules }, null, 2) + '\n'
}
