// Project readiness (VS-072 / folded into explain by VS-072.1).
//
// Deterministic diagnosis of where a project sits in the Kaddo cycle and the single next step. Reads
// existing signals only — config, scan, understand, agents/skills, knowledge files, open-questions
// readiness, roadmap, Work Items and adapter status. Never runs other commands, never writes, never
// edits knowledge, no git, no LLM. Surfaced inside `kaddo explain`.

import { exists, join } from '../utils/fs.js'
import { loadConfig, isModule } from './config.js'
import { buildOpenQuestionsReport } from './open-questions.js'
import { buildCodexAdapterContext } from './codex-adapter.js'
import { analyzeKnowledgeArtifact, type ArtifactQuality } from './artifact-quality.js'
import {
  resolveNextStep,
  roadmapSignal,
  workItemsSignal,
  installedAdapters,
  type NextStepRecommendation,
  type RoadmapSignal,
  type WorkItemsSignal,
} from './next-step.js'
import { discoverWorkItems } from '../services/knowledge-artifacts.js'
import { lifecycleStateOf } from './lifecycle.js'

export type ReadinessStatus =
  | 'not-initialized'
  | 'not-applicable'
  | 'legacy-project'
  | 'initialized'
  | 'scanned'
  | 'bootstrap-incomplete'
  | 'agents-missing'
  | 'skills-missing'
  | 'knowledge-incomplete'
  | 'needs-decisions'
  | 'ready-for-roadmap'
  | 'ready-for-work-item'
  | 'ready-for-implementation'
  | 'ready-for-core-orchestration'
  | 'delivery-completed'
  | 'delivery-completed-release-ready'
  | 'delivery-completed-release-blocked'
  | 'active-implementation'
  | 'implementation-blocked'

export type Presence = ArtifactQuality
export type { RoadmapSignal, WorkItemsSignal }

export type ReadinessReport = {
  project_name: string
  project_type: string
  project_role?: 'core' | 'module'
  overall: ReadinessStatus
  signals: {
    scan: 'available' | 'missing'
    understand: 'available' | 'missing'
    bootstrap_baseline: 'complete' | 'incomplete'
    agents: 'present' | 'missing' | 'managed-by-core'
    skills: 'present' | 'missing' | 'managed-by-core'
    current_state: Presence | 'managed-by-core'
    codebase: Presence | 'managed-by-core'
    module_context?: Presence
    capabilities: Presence | 'managed-by-core'
    product: Presence | 'not-applicable'
    business: Presence | 'not-applicable'
    roadmap: RoadmapSignal | 'managed-by-core'
    work_items: WorkItemsSignal | 'managed-by-core'
    adapters: string[]
    blocking_open_questions: number
    assumed_questions: number
    resolved_questions: number
    deferred_questions: number
  }
  recommended_next_step: { label: string; command?: string }
  /** The unified next-step recommendation shared across context/understand/explain (VS-073.2). */
  nextStepRecommendation: NextStepRecommendation
}

const KNOWLEDGE_FILES: { key: 'current_state' | 'codebase' | 'capabilities' | 'product' | 'business'; path: string; label: string; agent: string }[] = [
  { key: 'current_state', path: 'knowledge/tech/current-state.md', label: 'knowledge/tech/current-state.md', agent: 'architecture-agent' },
  { key: 'codebase', path: 'knowledge/tech/codebase.md', label: 'knowledge/tech/codebase.md', agent: 'codebase-agent' },
  { key: 'capabilities', path: 'knowledge/product/capabilities.md', label: 'knowledge/product/capabilities.md', agent: 'capability-agent' },
  { key: 'product', path: 'knowledge/product/product.md', label: 'knowledge/product/product.md', agent: 'product-agent' },
  { key: 'business', path: 'knowledge/business/business.md', label: 'knowledge/business/business.md', agent: 'business-agent' },
]

/** Build the deterministic project readiness diagnosis. */
export function buildReadinessReport(dir: string, now: Date = new Date()): ReadinessReport {
  const config = loadConfig(dir)

  const rec = resolveNextStep(dir, now)

  const stub = (overall: ReadinessStatus, label: string, command?: string): ReadinessReport => ({
    project_name: config?.project.name ?? 'unknown',
    project_type: config?.project.state ?? 'unknown',
    overall,
    signals: {
      scan: 'missing', understand: 'missing', bootstrap_baseline: 'incomplete', agents: 'missing', skills: 'missing',
      current_state: 'missing', codebase: 'missing', capabilities: 'missing', product: 'missing', business: 'missing',
      roadmap: 'missing', work_items: 'none', adapters: [],
      blocking_open_questions: 0, assumed_questions: 0, resolved_questions: 0, deferred_questions: 0,
    },
    recommended_next_step: { label, ...(command ? { command } : {}) },
    nextStepRecommendation: rec,
  })

  if (!config) return stub('not-initialized', rec.label, rec.command)
  if (config.project.state === 'new') return stub('not-applicable', 'This project uses the standard new-project Kaddo flow.')
  if (config.project.state === 'legacy') return stub('legacy-project', 'Use the legacy project flow.')

  // Module repos have a completely different readiness model (VS-093.2).
  if (isModule(config)) {
    const scan = exists(join(dir, '.kaddo', 'scan.json')) ? 'available' as const : 'missing' as const
    const understand = exists(join(dir, '.kaddo', 'understand.md')) ? 'available' as const : 'missing' as const
    const mcNew = 'knowledge/tech/module/module-context.md'
    const mcLegacy = 'knowledge/module/module-context.md'
    const mcPath = exists(join(dir, mcNew)) ? mcNew : mcLegacy
    const qMC = analyzeKnowledgeArtifact(dir, mcPath)
    const qCS = analyzeKnowledgeArtifact(dir, 'knowledge/tech/current-state.md')
    const qCB = analyzeKnowledgeArtifact(dir, 'knowledge/tech/codebase.md')
    const moduleBaseline = qMC !== 'missing' && qCS !== 'missing' && qCB !== 'missing' ? 'complete' as const : 'incomplete' as const
    const moduleReady = qMC === 'useful' && qCS === 'useful' && qCB === 'useful'
    let overall: ReadinessStatus = 'knowledge-incomplete'
  if (moduleReady) overall = 'ready-for-core-orchestration'
  else if (moduleBaseline === 'incomplete') overall = 'bootstrap-incomplete'

    return {
      project_name: config.project.name,
      project_type: config.project.state,
      project_role: 'module' as const,
      overall,
      signals: {
        scan,
        understand,
        bootstrap_baseline: moduleBaseline,
        agents: 'managed-by-core' as any,
        skills: 'managed-by-core' as any,
        current_state: qCS,
        codebase: qCB,
        module_context: qMC,
        capabilities: 'managed-by-core' as any,
        product: 'not-applicable' as any,
        business: 'not-applicable' as any,
        roadmap: 'managed-by-core' as any,
        work_items: 'managed-by-core' as any,
        adapters: [] as string[],
        blocking_open_questions: 0,
        assumed_questions: 0,
        resolved_questions: 0,
        deferred_questions: 0,
      },
      recommended_next_step: { label: rec.label, ...(rec.command ? { command: rec.command } : {}) },
      nextStepRecommendation: rec,
    }
  }

  const scan = exists(join(dir, '.kaddo', 'scan.json')) ? 'available' : 'missing'
  const understand = exists(join(dir, '.kaddo', 'understand.md')) ? 'available' : 'missing'
  const presence = Object.fromEntries(KNOWLEDGE_FILES.map((f) => [f.key, analyzeKnowledgeArtifact(dir, f.path)])) as Record<typeof KNOWLEDGE_FILES[number]['key'], Presence>
  const ctx = buildCodexAdapterContext(dir)
  const agents = ctx.hasAgents ? 'present' : 'missing'
  const skills = ctx.hasSkills ? 'present' : 'missing'
  const bootstrapBaseline = presence.business !== 'missing' && presence.product !== 'missing' ? 'complete' : 'incomplete'
  const roadmap = roadmapSignal(dir)
  const work_items = workItemsSignal(dir)
  const adapters = installedAdapters(dir)
  const oq = buildOpenQuestionsReport(dir, now)

  const signals: ReadinessReport['signals'] = {
    scan, understand, bootstrap_baseline: bootstrapBaseline, agents, skills,
    current_state: presence.current_state, codebase: presence.codebase, capabilities: presence.capabilities,
    product: presence.product, business: presence.business,
    roadmap, work_items, adapters,
    blocking_open_questions: oq.summary.blocking_open,
    assumed_questions: oq.summary.resolution.assumed,
    resolved_questions: oq.summary.resolution.resolved,
    deferred_questions: oq.summary.resolution.deferred,
  }

  const firstWeak = KNOWLEDGE_FILES.find((f) => presence[f.key] !== 'useful')
  let overall: ReadinessStatus
  if (scan === 'missing') overall = 'initialized'
  else if (bootstrapBaseline === 'incomplete') overall = 'bootstrap-incomplete'
  else if (agents === 'missing') overall = 'agents-missing'
  else if (skills === 'missing') overall = 'skills-missing'
  else if (understand === 'missing') overall = 'scanned'
  else if (firstWeak) overall = 'knowledge-incomplete'
  else if (oq.summary.blocking_open > 0) overall = 'needs-decisions'
  else if (work_items === 'in-progress') overall = 'active-implementation'
  else if (work_items === 'completed-only') overall = deriveDeliveryCompletedStatus(dir)
  else if (roadmap !== 'has-candidates') overall = 'ready-for-roadmap'
  else if (work_items === 'none' || work_items === 'none-ready') overall = 'ready-for-work-item'
  else overall = 'ready-for-implementation'

  return {
    project_name: config.project.name,
    project_type: config.project.state,
    overall,
    signals,
    recommended_next_step: { label: rec.label, ...(rec.command ? { command: rec.command } : {}) },
    nextStepRecommendation: rec,
  }
}

function deriveDeliveryCompletedStatus(dir: string): ReadinessStatus {
  const wis = discoverWorkItems(dir)
  const completed = wis.filter((w) => lifecycleStateOf({ status: w.status, filePath: w.filePath }) === 'completed')
  if (completed.length === 0) return 'delivery-completed'
  const hasReleaseBlocked = completed.some((w) => w.releaseStatus === 'blocked')
  const hasReleaseReady = completed.some((w) => w.releaseStatus === 'ready' || w.releaseStatus === 'released')
  if (hasReleaseBlocked) return 'delivery-completed-release-blocked'
  if (hasReleaseReady) return 'delivery-completed-release-ready'
  return 'delivery-completed'
}
