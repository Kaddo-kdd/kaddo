import matter from 'gray-matter'
import { exists, readFile, join } from '../utils/fs.js'
import { loadConfig, isModule, languageLabel, projectLanguage, projectMode, type KaddoConfig, type ProjectState } from './config.js'
import { type Artifact } from '../services/artifact-reader.js'
import { discoverKnowledge } from '../services/knowledge-artifacts.js'
import { loadMappedModules, readModuleContext, detectModuleStatus, type MappedModuleWithCoverage, type ModuleStatusInfo } from '../services/mapped-modules.js'
import { knowledgeLayers, type LayerStatus } from './layers.js'
import { analyzeKnowledgeArtifact, type ArtifactQuality } from './artifact-quality.js'
import { resolveNextStep, buildDeliveryState, type NextStepRecommendation, type DeliveryState } from './next-step.js'
import { buildTechDecisions, type TechDecisions } from './decisions.js'
import { installedAssetsSummary } from './assets.js'
import { buildRoadmapQuality, type RoadmapQuality } from './roadmap-quality.js'
import { roadmapStats, type RoadmapStats } from './roadmap.js'
import { lifecycleStateOf, isActiveState, lifecycleCounts, type LifecycleState } from './lifecycle.js'
import { assessPhase, type PhaseAssessment } from './delivery-phase.js'
import { loadExternalCapsules, type ConsumedCapsule } from './capsule.js'
import { loadGraphSummary, type GraphSummary } from './graph.js'
import { loadGraphHints, type GraphHintsSummary } from './graph-hints.js'
import { discoverInstalledSkills } from '../services/installed-skills.js'
import { buildProjectRoute, type ProjectRoute } from './project-route.js'
import { type ScanSignals } from './scan-signals.js'
import { parseWorkItemSource, type WorkItemSource } from './work-item-source.js'
import { parseWorkItemResources } from './resources.js'
import { analyzeMetadataHealth, type MetadataHealth } from './metadata-health.js'
import { readPocSummary, type PocSummary } from './poc.js'

export const CONTEXT_PACK_VERSION = '1'

export type ContextWorkItem = {
  id: string
  type: string
  title: string
  status: string
  lifecycle: LifecycleState
  knowledgeLevel: string
  domains: string[]
  source: WorkItemSource
  implementationStatus?: string
  validationStatus?: string
  releaseStatus?: string
  affectedModules?: string[]
  scopeConfidence?: { level: string; reasons: string[] }
  moduleCoverage?: Record<string, { status: string; reason?: string }>
  impactAnalysis?: Record<string, { status: string; reason?: string }>
  scopeUnknowns?: string[]
  /** Project Resources (external systems) this WI relates to, by role (WI-032). Lightweight — only
   * the WI's own relationships, never the full catalog. */
  resources?: { id: string; role: string }[]
}

export type ContextArtifact = {
  id: string
  type: string
  title: string
  summary: string
  codeGlobs: string[]
}

export type ContextPack = {
  version: string
  generatedAt: string
  project: {
    name: string
    state: string
    mode: string
    teamSize: string
    structure: string
    /** Knowledge language label, e.g. "English" / "Spanish" (VS-051). */
    language: string
  }
  scan: {
    available: boolean
    languages: string[]
    frameworks: string[]
    packageManagers: string[]
    sourceDirectories: string[]
    migrationDirectories: string[]
    contractFiles: string[]
    infrastructureFiles: string[]
  }
  knowledge: {
    summary: string
    roadmapSummary: string
    inventoryAvailable: boolean
    /** Active Work Items only (draft/ready/in-progress/blocked). Legacy alias for activeWorkItems. */
    workItems: ContextWorkItem[]
    activeWorkItems: ContextWorkItem[]
    completedWorkItems: ContextWorkItem[]
    archivedWorkItems: ContextWorkItem[]
    allWorkItems: ContextWorkItem[]
    artifacts: ContextArtifact[]
  }
  /** Present only for POC projects; keeps the agent focused on evidence and conclusion. */
  poc?: PocSummary
  layers: LayerStatus[]
  /** Per-layer knowledge quality (VS-073.1): file existence ≠ ready knowledge. */
  knowledgeQuality: Record<'business' | 'product' | 'tech' | 'delivery', { status: string; artifacts: Record<string, ArtifactQuality> }>
  roadmap: RoadmapStats
  /** State-aware phase + next-step recommendation (VS-047), unified next step (VS-073.2). */
  phase: PhaseAssessment
  /** The single unified next-step recommendation (VS-073.2). */
  nextStepRecommendation: NextStepRecommendation
  deliveryState: DeliveryState
  /** Technical decisions: candidates vs materialized ADRs (VS-075). */
  techDecisions: TechDecisions
  /** Tech knowledge layout: core / decisions / discovery (VS-075.2). */
  techKnowledge: {
    core: Record<string, boolean>
    decisions: { adrs: number; dir: boolean }
    discovery: Record<string, boolean>
  }
  /** How well roadmap candidates are grounded in capabilities/signals (VS-077). */
  roadmapQuality: RoadmapQuality
  /** Installed agent/skill version status vs the current package (VS-074.2). */
  installedAssets: {
    version: string
    agents: { total: number; installed: number; outdated: number; unknown_version: number; modified: number }
    skills: { total: number; installed: number; outdated: number; unknown_version: number; modified: number }
  }
  /** Aggregated Work Item counts by lifecycle state (VS-094.1). */
  workItemSummary: {
    total: number
    active: number
    draft: number
    ready: number
    in_progress: number
    blocked: number
    completed: number
    archived: number
    summary: string
  }
  /** Active Work Items distribution by type (feature/bugfix/hotfix/spike/chore/…). */
  deliveryMix: Record<string, number>
  /** External Knowledge Capsules imported as context (VS-054). */
  external: ConsumedCapsule[]
  /** Summary of the exported knowledge graph (VS-055); null if not exported yet. */
  graph: GraphSummary | null
  /** Summary of graph relationship-quality hints (VS-056); null if not exported yet. */
  graphHints: GraphHintsSummary | null
  /** Installed reusable skill ids (VS-059) — summary only, content lives in knowledge/skills/. */
  skills: string[]
  /** Scan signals: auth, payments, webhooks, etc. (VS-081). */
  scanSignals: ScanSignals | null
  /** Project route progress map (VS-080). */
  projectRoute: ProjectRoute
  /** Knowledge file metadata health — frontmatter drift detection (VS-084). */
  metadataHealth: MetadataHealth
  mappedModules: MappedModuleWithCoverage[]
  /** Per-module Kaddo configuration status (VS-091). */
  moduleStatuses: Record<string, ModuleStatusInfo>
  /** Module context content for modules affected by active Work Items (VS-091). */
  affectedModuleContexts: Record<string, string>
  /** Whether this is a module repo (VS-093.2). */
  isModuleRepo: boolean
  missing: string[]
  handoff: {
    recommendedAgents: string[]
    nextSteps: string[]
    instructions: string[]
    operatingRules: string[]
  }
}

const ARCH_DIR = 'knowledge'

type ScanJson = {
  detected?: {
    languages?: string[]
    frameworks?: string[]
    packageManagers?: string[]
    sourceDirectories?: string[]
    migrationDirectories?: string[]
    contractFiles?: string[]
    infrastructureFiles?: string[]
  }
  signals?: ScanSignals
}

function readScanJson(dir: string): ScanJson | null {
  const scanPath = join(dir, '.kaddo', 'scan.json')
  if (!exists(scanPath)) return null
  try {
    return JSON.parse(readFile(scanPath)) as ScanJson
  } catch {
    return null
  }
}

/** First meaningful paragraph from a markdown body, ignoring headings. */
function firstParagraph(markdown: string): string {
  const body = matter(markdown).content.trim()
  const para = body
    .split('\n\n')
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('#'))
  return para ?? ''
}

function readMarkdownSummary(dir: string, file: string): string | null {
  const p = join(dir, ARCH_DIR, file)
  if (!exists(p)) return null
  try {
    return firstParagraph(readFile(p))
  } catch {
    return null
  }
}

/** State-aware recommended agent handoff. */
export function recommendedAgentsForState(state: ProjectState): string[] {
  switch (state) {
    case 'new':
      return ['roadmap-agent', 'architecture-agent']
    case 'legacy':
      return ['legacy-agent', 'architecture-agent', 'capability-agent']
    case 'pre-ai':
    default:
      return ['capability-agent', 'architecture-agent', 'roadmap-agent']
  }
}

function nextStepsForState(state: ProjectState): string[] {
  switch (state) {
    case 'new':
      return [
        'Use roadmap-agent to shape an initial roadmap.',
        'Use architecture-agent to outline the intended architecture.',
      ]
    case 'legacy':
      return [
        'Use legacy-agent to surface risks and unknowns before changing code.',
        'Use architecture-agent to reconstruct the current architecture.',
        'Use capability-agent to map existing capabilities.',
      ]
    case 'pre-ai':
    default:
      return [
        'Use capability-agent to extract system capabilities.',
        'Use architecture-agent to reconstruct the current architecture.',
        'Use roadmap-agent to propose roadmap candidates.',
      ]
  }
}

const LLM_INSTRUCTIONS = [
  'Use this context pack as the project baseline.',
  'Do not write code yet.',
  'First extract: system capabilities, architecture notes, risks, open questions and roadmap candidates.',
  'This pack is deterministic CLI output — it does not interpret the system. That is your job.',
]

/**
 * Operating rules the implementing agent MUST follow. Emitted prominently so a coding
 * assistant pasted this pack does not commit on its own.
 */
const OPERATING_RULES = [
  '**Never run `git commit`, `git push` or `git merge` without explicit human confirmation.**',
  'Never push or merge automatically — ever. Suggest a Conventional Commit message and wait.',
  'When implementing a Work Item, create a branch FIRST (per the project Git strategy, ' +
    '`.kaddo/git.yml`, default `feature/<id>-<slug>`). Never work directly on `main`.',
  'After significant changes run `kaddo scan`, `kaddo owners suggest` and `kaddo guard`, and ' +
    'update the affected knowledge (ADR / capabilities / current-state).',
  'Kaddo itself never calls an LLM and never runs git — every git action is the human’s.',
]

function toContextWorkItem(a: Artifact): ContextWorkItem {
  const lifecycle = lifecycleStateOf({ status: a.status, filePath: a.filePath })
  const isHistorical = lifecycle === 'completed' || lifecycle === 'archived'
  const wi: ContextWorkItem = {
    id: a.id,
    type: a.type,
    title: a.title,
    status: a.status,
    lifecycle,
    knowledgeLevel: a.knowledgeLevel,
    domains: a.domains,
    source: parseWorkItemSource(a.rawFrontmatter),
  }
  wi.implementationStatus = a.implementationStatus || (isHistorical ? 'not-assessed' : undefined)
  wi.validationStatus = a.validationStatus || (isHistorical ? 'not-assessed' : undefined)
  wi.releaseStatus = a.releaseStatus || (isHistorical ? 'not-assessed' : undefined)
  if (a.affectedModules.length > 0) wi.affectedModules = a.affectedModules
  const wiResources = parseWorkItemResources(a.rawFrontmatter)
  if (wiResources.length > 0) wi.resources = wiResources
  if (a.scopeConfidence) wi.scopeConfidence = a.scopeConfidence
  if (a.moduleCoverage) wi.moduleCoverage = a.moduleCoverage
  if (a.impactAnalysis) wi.impactAnalysis = a.impactAnalysis
  if (a.moduleCoverage) {
    const unknowns = Object.entries(a.moduleCoverage)
      .filter(([, v]) => v.status === 'unknown')
      .map(([k]) => k)
    if (unknowns.length > 0) wi.scopeUnknowns = unknowns
  }
  return wi
}

function toContextArtifact(a: Artifact): ContextArtifact {
  return { id: a.id, type: a.type, title: a.title, summary: a.summary, codeGlobs: a.codeGlobs }
}

function isDeliveryWorkItem(a: Artifact): boolean {
  return a.filePath.replaceAll('\\', '/').includes('/delivery/work-items/') && Boolean(a.type)
}

/**
 * Assemble a deterministic context pack from existing Kaddo artifacts.
 * Requires a loaded config (caller ensures the project is initialized).
 */
export function buildContextPack(
  dir: string,
  config: KaddoConfig,
  now: Date = new Date()
): ContextPack {
  const missing: string[] = []

  const scanJson = readScanJson(dir)
  if (!scanJson) {
    missing.push('Scan baseline missing. Run `kaddo scan` for better context.')
  }
  const detected = scanJson?.detected ?? {}

  const inventoryAvailable = exists(join(dir, ARCH_DIR, 'inventory.md'))
  if (!inventoryAvailable) {
    missing.push('No technical inventory found. Run `kaddo scan` to generate it.')
  }

  const moduleRepo = config != null && isModule(config)

  const knowledgeSummary = readMarkdownSummary(dir, 'knowledge.md') ?? ''
  if (!knowledgeSummary && !moduleRepo) {
    missing.push('No project knowledge summary found yet.')
  }

  const roadmapSummary = readMarkdownSummary(dir, 'delivery/roadmap.md') ?? ''
  if (!roadmapSummary && !moduleRepo) {
    missing.push('No roadmap baseline found.')
  }

  // Artifact metadata only — never full content / source code. Unified discovery (VS-046) so the
  // pack reflects exactly the same artifacts as explain/owners/guard.
  const allArtifacts = discoverKnowledge(dir)
  // Active workspace (VS-041): the pack ships only ACTIVE Work Items
  // (draft/ready/in-progress/blocked). Completed and archived items are historical and would
  // only add noise/tokens to the agent handoff, so they are excluded by default. Other typed
  // knowledge artifacts (ADRs, etc.) are kept as-is.
  const allWorkItemArtifacts = allArtifacts.filter((a) => isDeliveryWorkItem(a))
  const workItems = allWorkItemArtifacts.filter(
    (a) => isActiveState(lifecycleStateOf({ status: a.status, filePath: a.filePath }))
  )
  const completedWorkItems = allWorkItemArtifacts.filter(
    (a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }) === 'completed'
  )
  const archivedWorkItems = allWorkItemArtifacts.filter(
    (a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }) === 'archived'
  )
  if (allWorkItemArtifacts.length === 0 && !moduleRepo) {
    missing.push('No work items found.')
  }

  const state = config.project.state
  const mode = projectMode(config)

  // Roadmap candidates vs materialized work items (any roadmap format).
  const roadmapPath = join(dir, ARCH_DIR, 'delivery', 'roadmap.md')
  const materialized = allArtifacts.filter((a) =>
    a.filePath.replaceAll('\\', '/').includes('/delivery/work-items/') && Boolean(a.type)
  ).length
  const roadmap = roadmapStats(exists(roadmapPath) ? readFile(roadmapPath) : null, materialized)

  // Delivery mix: active Work Items by type (VS-045). Distinguishes chores/tooling from features.
  const deliveryMix: Record<string, number> = {}
  for (const a of allArtifacts) {
    const p = a.filePath.replaceAll('\\', '/')
    if (!a.type || !p.includes('/delivery/work-items/')) continue
    if (!isActiveState(lifecycleStateOf({ status: a.status, filePath: a.filePath }))) continue
    deliveryMix[a.type] = (deliveryMix[a.type] ?? 0) + 1
  }

  // Multirepo modules from `.kaddo/modules.yml` (descriptor + artifact coverage only —
  // secondary repos are never scanned).
  const mappedModules = loadMappedModules(dir)
  const layers = knowledgeLayers(dir)

  // Knowledge quality (VS-073.1): a bootstrap-created file is not ready knowledge. Classify each
  // baseline file and surface placeholders in Missing Context so nothing advances prematurely.
  const qa = (rel: string) => analyzeKnowledgeArtifact(dir, rel)
  const qBusiness = qa('knowledge/business/business.md')
  const qProduct = qa('knowledge/product/product.md')
  const qCapabilities = qa('knowledge/product/capabilities.md')
  const qCodebase = qa('knowledge/tech/codebase.md')
  const qCurrentState = qa('knowledge/tech/current-state.md')
  const qRoadmap = qa('knowledge/delivery/roadmap.md')
  const layerStatusOf = (name: string) => layers.find((l) => l.layer === name)?.status ?? 'Missing'
  const knowledgeQuality = {
    business: { status: layerStatusOf('Business'), artifacts: { 'knowledge/business/business.md': qBusiness } },
    product: { status: layerStatusOf('Product'), artifacts: { 'knowledge/product/product.md': qProduct, 'knowledge/product/capabilities.md': qCapabilities } },
    tech: { status: layerStatusOf('Tech'), artifacts: { 'knowledge/tech/codebase.md': qCodebase, 'knowledge/tech/current-state.md': qCurrentState } },
    delivery: { status: layerStatusOf('Delivery'), artifacts: { 'knowledge/delivery/roadmap.md': qRoadmap } },
  }
  if (qBusiness === 'placeholder' && !moduleRepo) missing.push('Business context exists but still looks like a bootstrap placeholder.')
  if ((qProduct === 'placeholder' || qCapabilities === 'placeholder') && !moduleRepo) missing.push('Product capabilities exist but still look like a bootstrap placeholder.')
  if (qCurrentState === 'placeholder') missing.push('Current state exists but still looks like a bootstrap placeholder.')
  if (qCodebase === 'placeholder') missing.push('Codebase map exists but still looks like a bootstrap placeholder.')

  // State-aware phase + next-step recommendation (VS-047) from the real knowledge state.
  const allWorkItems = allArtifacts.filter((a) => a.isWorkItem)
  const wiWithOwnership = allWorkItems.filter((a) => a.codeGlobs.length > 0).length
  const phase = assessPhase({
    layers,
    roadmap,
    workItems: {
      total: allWorkItems.length,
      byState: lifecycleCounts(
        allWorkItems.map((a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }))
      ),
      items: allWorkItems.map((a) => ({
        id: a.id || a.title,
        title: a.title,
        lifecycle: lifecycleStateOf({ status: a.status, filePath: a.filePath }),
      })),
    },
    ownership: {
      workItemsTotal: allWorkItems.length,
      workItemsWithOwnership: wiWithOwnership,
      workItemsMissingOwnership: allWorkItems.length - wiWithOwnership,
    },
    isModuleRepo: config != null && isModule(config),
  })

  // Unified next step (VS-073.2): the phase's next step + recommended agents are driven by the shared
  // resolver so context / understand / explain never contradict each other.
  const nextStepRecommendation = resolveNextStep(dir, now)
  const techDecisions = buildTechDecisions(dir)
  if (techDecisions.candidates > 0 && techDecisions.adrs === 0) {
    missing.push(`${techDecisions.candidates} technical decision candidate(s) not yet materialized as ADRs (run \`kaddo adr\`).`)
  }
  // Tech knowledge layout (VS-075.2): core vs decisions vs discovery, with legacy-location fallback.
  const techFile = (rel: string) => exists(join(dir, ARCH_DIR, rel))
  const techKnowledge = {
    core: {
      'current-state.md': techFile('tech/current-state.md'),
      'codebase.md': techFile('tech/codebase.md'),
    },
    decisions: { adrs: techDecisions.adrs, dir: exists(join(dir, ARCH_DIR, 'tech/decisions')) },
    discovery: {
      'architecture-notes.md': techFile('tech/discovery/architecture-notes.md') || techFile('tech/architecture-notes.md'),
      'decision-candidates.md': techFile('tech/discovery/decision-candidates.md') || techFile('tech/decision-candidates.md'),
      legacyLocation: techFile('tech/architecture-notes.md') || techFile('tech/decision-candidates.md'),
    },
  }
  if (techKnowledge.discovery.legacyLocation) {
    missing.push('Tech discovery files are in the legacy `knowledge/tech/` root. Run `kaddo tech organize` to move them to `knowledge/tech/discovery/`.')
  }
  const isBootstrap = nextStepRecommendation.id === 'bootstrap'
  const phaseAgents = nextStepRecommendation.agent ? [nextStepRecommendation.agent] : phase.recommendedAgents
  const unifiedPhase = {
    ...phase,
    phase: isBootstrap ? 'Setup' : phase.phase,
    reasons: isBootstrap ? ['The knowledge baseline is incomplete.'] : phase.reasons,
    nextStep: nextStepRecommendation.label,
    recommendedAgents: isBootstrap ? [] : phaseAgents,
    llmInstructions: isBootstrap
      ? ['Run `kaddo bootstrap` before using agent handoff.', 'Do not ask an LLM to generate baseline knowledge until bootstrap files exist.']
      : phase.llmInstructions,
  }
  // State-aware delivery snapshot (VS-079) — the counts behind the next-step recommendation.
  const deliveryState = { ...buildDeliveryState(dir), phase: nextStepRecommendation.phase }

  // Handoff agents (laziness preserved: recommendedAgentsForState only runs when nothing else applies).
  let handoffAgents: string[] = []
  if (!isBootstrap) {
    if (unifiedPhase.recommendedAgents.length > 0) handoffAgents = unifiedPhase.recommendedAgents
    else if (!moduleRepo) handoffAgents = recommendedAgentsForState(state)
  }
  const handoffInstructions = unifiedPhase.llmInstructions.length > 0 ? unifiedPhase.llmInstructions : LLM_INSTRUCTIONS

  return {
    version: CONTEXT_PACK_VERSION,
    generatedAt: now.toISOString(),
    project: {
      name: config.project.name,
      state,
      mode,
      teamSize: config.team.size,
      structure: config.project.structure,
      language: languageLabel(projectLanguage(config)),
    },
    scan: {
      available: scanJson !== null,
      languages: detected.languages ?? [],
      frameworks: detected.frameworks ?? [],
      packageManagers: detected.packageManagers ?? [],
      sourceDirectories: detected.sourceDirectories ?? [],
      migrationDirectories: detected.migrationDirectories ?? [],
      contractFiles: detected.contractFiles ?? [],
      infrastructureFiles: detected.infrastructureFiles ?? [],
    },
    knowledge: {
      summary: knowledgeSummary,
      roadmapSummary,
      inventoryAvailable,
      workItems: workItems.map(toContextWorkItem),
      activeWorkItems: workItems.map(toContextWorkItem),
      completedWorkItems: completedWorkItems.map(toContextWorkItem),
      archivedWorkItems: archivedWorkItems.map(toContextWorkItem),
      allWorkItems: allWorkItemArtifacts.map(toContextWorkItem),
      artifacts: allArtifacts.filter((a) => a.codeGlobs.length > 0).map(toContextArtifact),
    },
    ...(mode === 'poc' ? { poc: readPocSummary(dir) } : {}),
    layers,
    knowledgeQuality,
    roadmap,
    phase: unifiedPhase,
    nextStepRecommendation,
    deliveryState,
    techDecisions,
    techKnowledge,
    roadmapQuality: buildRoadmapQuality(dir),
    installedAssets: (() => {
      const s = installedAssetsSummary(dir)
      const compact = (a: typeof s.agents) => ({ total: a.total, installed: a.total - a.missing, outdated: a.outdated, unknown_version: a.unknown_version, modified: a.modified })
      return { version: s.version, agents: compact(s.agents), skills: compact(s.skills) }
    })(),
    workItemSummary: (() => {
      const lc = (s: string) => allWorkItemArtifacts.filter(
        (a) => lifecycleStateOf({ status: a.status, filePath: a.filePath }) === s
      ).length
      const draft = lc('draft')
      const ready = lc('ready')
      const inProgress = lc('in-progress')
      const blocked = lc('blocked')
      const completed = lc('completed')
      const archived = lc('archived')
      const active = draft + ready + inProgress + blocked
      const total = allWorkItemArtifacts.length
      let summary = 'none'
      if (total === 0) summary = 'none'
      else if (active === 0 && completed > 0 && archived === 0) summary = 'completed-only'
      else if (active === 0 && archived > 0 && completed === 0) summary = 'archived-only'
      else if (active === 0 && completed + archived > 0) summary = 'historical-only'
      else if (inProgress > 0) summary = 'active'
      else if (blocked > 0 && ready === 0 && inProgress === 0) summary = 'blocked'
      else if (ready > 0) summary = 'ready'
      else if (draft > 0 && ready === 0) summary = 'draft-only'
      else summary = 'mixed-active'
      return { total, active, draft, ready, in_progress: inProgress, blocked, completed, archived, summary }
    })(),
    deliveryMix,
    external: loadExternalCapsules(dir),
    graph: loadGraphSummary(dir),
    graphHints: loadGraphHints(dir),
    skills: discoverInstalledSkills(dir).map((s) => s.id),
    scanSignals: scanJson?.signals ?? null,
    projectRoute: buildProjectRoute(dir),
    metadataHealth: analyzeMetadataHealth(dir),
    mappedModules,
    moduleStatuses: (() => {
      const statuses: Record<string, ModuleStatusInfo> = {}
      for (const m of mappedModules) {
        if (m.repoPath) statuses[m.id] = detectModuleStatus(dir, m.repoPath)
      }
      return statuses
    })(),
    affectedModuleContexts: (() => {
      const contexts: Record<string, string> = {}
      const activeWIs = allArtifacts.filter((a) =>
        a.filePath.replaceAll('\\', '/').includes('/delivery/work-items/') &&
        isActiveState(lifecycleStateOf({ status: a.status, filePath: a.filePath }))
      )
      const affectedIds = new Set<string>()
      for (const wi of activeWIs) {
        const am = wi.rawFrontmatter?.affected_modules
        if (Array.isArray(am)) am.forEach((id) => affectedIds.add(String(id)))
      }
      for (const id of affectedIds) {
        const mod = mappedModules.find((m) => m.id === id)
        if (!mod?.repoPath) continue
        const ctx = readModuleContext(dir, mod.repoPath)
        if (ctx) contexts[id] = ctx
      }
      return contexts
    })(),
    isModuleRepo: moduleRepo,
    missing,
    // VS-052/VS-073.2: the handoff is driven by the unified next step, so the pack never contradicts
    // the Current Phase block above it.
    handoff: {
      recommendedAgents: handoffAgents,
      nextSteps: [nextStepRecommendation.label],
      instructions: isBootstrap
        ? ['No agent handoff yet.', 'Run `kaddo bootstrap` first to create the baseline files.']
        : handoffInstructions,
      operatingRules: OPERATING_RULES,
    },
  }
}

export function serializeContextPackJson(pack: ContextPack): string {
  return JSON.stringify(pack, null, 2) + '\n'
}

/** Convenience for callers that just want to load + build in one go. */
export function loadAndBuildContextPack(dir: string, now?: Date): ContextPack | null {
  const config = loadConfig(dir)
  if (!config) return null
  return buildContextPack(dir, config, now)
}
