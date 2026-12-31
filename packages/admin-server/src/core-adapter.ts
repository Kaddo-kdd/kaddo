import {
  buildProjectExplanation,
  buildImpactReport,
  renderImpactMarkdown,
  serializeImpactJson,
  buildDriftReport,
  renderDriftMarkdown,
  serializeDriftJson,
  buildSavingsReport,
  renderSavingsMarkdown,
  serializeSavingsJson,
  buildReadinessReport,
  buildProjectRoute,
  knowledgeLayers,
  loadConfig,
  projectMode,
  setProjectMode,
  isModule,
  loadMappedModules,
  detectModuleStatus,
  readModuleContext,
  readModuleCurrentState,
  readModuleCodebase,
  moduleContextRelPath,
  presentArtifacts,
  discoverKnowledge,
  getWorkItems as coreGetWorkItems,
  getWorkItem as coreGetWorkItem,
  getWorkItemCollaboration as coreGetWorkItemCollaboration,
  getWorkItemsCollaboration as coreGetWorkItemsCollaboration,
  getInitiativeCollaboration as coreGetInitiativeCollaboration,
  getEpicCollaboration as coreGetEpicCollaboration,
  getPlanCollaboration as coreGetPlanCollaboration,
  WorkItemNotFoundError,
  createWorkItem as coreCreateWorkItem,
  updateWorkItem as coreUpdateWorkItem,
  updateWorkItemAssignments as coreUpdateWorkItemAssignments,
  getWorkItemForEdit as coreGetWorkItemForEdit,
  validateWorkItem as coreValidateWorkItem,
  transitionWorkItem as coreTransitionWorkItem,
  getWorkItemCaptureDefinition as coreGetCaptureDefinition,
  buildRefinementHandoff as coreBuildRefinementHandoff,
  getSystemMapProjection as coreGetSystemMapProjection,
  buildTopologyEnrichmentHandoff as coreBuildTopologyHandoff,
  listIntegrations as coreListIntegrations,
  getIntegration as coreGetIntegration,
  getIntegrationSecretStatus as coreGetIntegrationSecretStatus,
  getAvailableIntegrationTypes as coreGetAvailableIntegrationTypes,
  createIntegration as coreCreateIntegration,
  updateIntegration as coreUpdateIntegration,
  deleteIntegration as coreDeleteIntegration,
  enableIntegration as coreEnableIntegration,
  disableIntegration as coreDisableIntegration,
  setIntegrationSecret as coreSetIntegrationSecret,
  removeIntegrationSecret as coreRemoveIntegrationSecret,
  verifyIntegration as coreVerifyIntegration,
  listExternalWorkItems as coreListExternalWorkItems,
  getExternalWorkItem as coreGetExternalWorkItem,
  previewImport as corePreviewImport,
  importExternalWorkItem as coreImportExternalWorkItem,
  discoverExternalWorkItems as coreDiscoverExternalWorkItems,
  getIntegrationFilters as coreGetIntegrationFilters,
  updateIntegrationFilters as coreUpdateIntegrationFilters,
  IntegrationError,
  IntegrationServiceError,
  WorkItemWriteError,
  discoverInitiatives,
  getInitiative as coreGetInitiative,
  computeInitiativeProgress,
  associatedWorkItems,
  analyzeInitiative,
  evaluateInitiativeCompletion,
  createInitiative as coreCreateInitiative,
  transitionInitiative as coreTransitionInitiative,
  updateInitiative as coreUpdateInitiative,
  addCandidate as coreAddCandidate,
  updateCandidate as coreUpdateCandidate,
  removeCandidate as coreRemoveCandidate,
  materializeCandidate as coreMaterializeCandidate,
  recordInitiativeOutcomeVerification as coreRecordInitiativeOutcomeVerification,
  completeInitiative as coreCompleteInitiative,
  revisionOf as coreRevisionOf,
  InitiativeWriteError,
  InitiativeNotReadyError,
  InitiativeConflictError,
  getResources as coreGetResources,
  getResource as coreGetResource,
  createResource as coreCreateResource,
  updateResource as coreUpdateResource,
  deleteResource as coreDeleteResource,
  getResourceReferences as coreGetResourceReferences,
  ResourceWriteError,
  getDeprecationPlans as coreGetDeprecationPlans,
  getDeprecationPlan as coreGetDeprecationPlan,
  createPlan as coreCreatePlan,
  DeprecationWriteError,
  deriveRemovalWaves,
  planIntelligence,
  environmentSummary,
  observationStatus,
  parseWorkItemDeprecationTargets,
  getProductionRunbook as coreGetProductionRunbook,
  buildPocReportContext,
  redactSecrets,
  type ResourceInput,
  exists,
  join,
  readFile,
  type WorkItemFilters,
  type WorkItemInput as CoreWorkItemInput,
  type ExternalWorkItemFilters,
  type Initiative,
  type InitiativeStatus,
  type InitiativeProgress,
  type InitiativeCandidate,
  type InitiativeExternalLink,
  type AssociatedWorkItem,
  type InitiativeAnalysis,
  type InitiativeCompletionEvaluation,
  type UpdateCandidateInput,
  type CandidateInput,
  type InitiativeEvidenceInput,
  type MaterializeCandidateResult,
  buildConsolidationPlan,
  consolidationPlanStaleness,
  renderConsolidationMarkdown,
  serializeConsolidationJson,
  type ConsolidationPlan,
  type ConsolidationScope,
  discoverDeliveryPlans,
  discoverEpics,
  getPlan as coreGetPlan,
  getEpic as coreGetEpic,
  epicsInPlan,
  initiativesInEpic,
  workItemsInEpic,
  computePlanProgress,
  computeEpicProgress,
  recommendEpicNextStep,
  validatePlanningGraph,
  computePlanningInsights,
  computePlanningDelivery,
  revisionOf,
  createDeliveryPlan as coreCreateDeliveryPlan,
  updateDeliveryPlan as coreUpdateDeliveryPlan,
  createEpic as coreCreateEpic,
  updateEpic as coreUpdateEpic,
  associateInitiativeWithEpic as coreAssociateInitiativeWithEpic,
  disassociateInitiativeFromEpic as coreDisassociateInitiativeFromEpic,
  transitionDeliveryPlan as coreTransitionDeliveryPlan,
  transitionEpic as coreTransitionEpic,
  recordPlanOutcomeVerification as coreRecordPlanOutcomeVerification,
  recordEpicOutcomeVerification as coreRecordEpicOutcomeVerification,
  recordMilestoneExitVerification as coreRecordMilestoneExitVerification,
  completeDeliveryPlan as coreCompleteDeliveryPlan,
  completeEpic as coreCompleteEpic,
  evaluatePlanCompletion,
  evaluateEpicCompletion,
  DeliveryPlanningWriteError,
  PlanningConflictError,
  PlanningNotReadyError,
  type UpdatePlanInput,
  type UpdateEpicInput,
  type OutcomeEvidenceInput,
  type PlanStatus,
  type EpicStatus,
} from '@kaddo/cli/core'
import fs from 'node:fs'
import path from 'node:path'
import type {
  ProjectOverview,
  ProjectSummary,
  KnowledgeSummary,
  WorkItemSummary,
  ModuleSummary,
  ModuleDetail,
  ProjectReadiness,
  ProjectRouteResponse,
  FindingsSummary,
  PocReportSummary,
  KnowledgeInventory,
  KnowledgeArtifactDetail,
  WorkItemsList,
  WorkItemDetail,
  WorkItemEditModel,
  WorkItemInput,
  ValidationResult,
  WorkItemWriteResult,
  SystemMapProjection,
} from './contracts/schemas.js'

export function getProjectSummary(dir: string): ProjectSummary {
  const config = loadConfig(dir)
  if (!config) throw new CoreError('PROJECT_NOT_FOUND', 'No Kaddo project was found.')
  return {
    name: config.project.name ?? 'unknown',
    state: config.project.state ?? 'unknown',
    mode: projectMode(config),
    structure: config.project.structure ?? 'unknown',
    language: (config.project as { language?: string }).language ?? 'en',
    teamSize: config.team.size ?? 'unknown',
  }
}

/** Admin mutation delegates to the same Core boundary used by the CLI. */
export function updateProjectMode(dir: string, mode: 'standard' | 'poc'): ProjectSummary {
  setProjectMode(dir, mode)
  return getProjectSummary(dir)
}

export function getKnowledgeSummary(dir: string): KnowledgeSummary {
  const exp = buildProjectExplanation(dir)
  return {
    layers: exp.layers.map((l) => ({ layer: l.layer, status: l.status })),
    missing: exp.missingKnowledge,
  }
}

/** Reports are calculated by the public Core builders; Admin never reinterprets their evidence. */
export function getImpactReportAdmin(dir: string, scope?: 'all' | 'active') {
  return buildImpactReport(dir, scope ? { scope } : {})
}

export function getDriftReportAdmin(dir: string) {
  return buildDriftReport(dir)
}

export function getSavingsReportAdmin(dir: string, scope?: 'all' | 'active') {
  return buildSavingsReport(dir, scope ? { scope } : {})
}

export function exportReportAdmin(dir: string, report: 'impact' | 'drift' | 'savings', format: 'markdown' | 'json', scope?: 'all' | 'active'): string {
  if (report === 'impact') {
    const value = getImpactReportAdmin(dir, scope)
    return format === 'json' ? serializeImpactJson(value) : renderImpactMarkdown(value)
  }
  if (report === 'drift') {
    const value = getDriftReportAdmin(dir)
    return format === 'json' ? serializeDriftJson(value) : renderDriftMarkdown(value)
  }
  const value = getSavingsReportAdmin(dir, scope)
  return format === 'json' ? serializeSavingsJson(value) : renderSavingsMarkdown(value)
}

// --- Knowledge Consolidation Explorer (WI-073) -------------------------------
// Admin surface over the deterministic Core analyzer. Reads/persists ONLY the derived projections
// under .kaddo/; never touches knowledge/, never runs a shell, never calls an LLM. Core is the single
// source of analysis (no logic duplicated here).

const CONSOLIDATION_JSON = '.kaddo/consolidation-plan.json'
const CONSOLIDATION_MD = '.kaddo/consolidation-plan.md'

export type ConsolidationAvailability = 'not-generated' | 'current' | 'stale' | 'unavailable'

export type ConsolidationPlanResponse = {
  availability: ConsolidationAvailability
  plan: ConsolidationPlan | null
  staleness: { stale: boolean; changed: string[]; removed: string[] } | null
  /** Present only when availability is 'unavailable': a safe, non-sensitive reason. */
  reason?: string
}

/** Validate the minimal shape of a persisted plan before trusting it (corruption / version drift). */
function isPlanShape(value: unknown): value is ConsolidationPlan {
  if (!value || typeof value !== 'object') return false
  const p = value as Record<string, unknown>
  return (
    typeof p.generated_at === 'string' &&
    typeof p.scope === 'string' &&
    Array.isArray(p.opportunities) &&
    Array.isArray(p.source_files) &&
    typeof p.summary === 'object' &&
    p.summary !== null &&
    typeof p.coverage === 'object' &&
    p.coverage !== null
  )
}

/**
 * Read the persisted Consolidation Plan and compute its availability + staleness WITHOUT running a
 * new analysis. A missing plan is `not-generated`; a corrupt/incompatible plan is `unavailable`.
 */
export function getConsolidationPlanAdmin(dir: string): ConsolidationPlanResponse {
  const jsonPath = path.join(dir, CONSOLIDATION_JSON)
  if (!fs.existsSync(jsonPath)) return { availability: 'not-generated', plan: null, staleness: null }
  let raw: string
  try {
    raw = fs.readFileSync(jsonPath, 'utf-8')
  } catch {
    return { availability: 'unavailable', plan: null, staleness: null, reason: 'The consolidation plan could not be read.' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { availability: 'unavailable', plan: null, staleness: null, reason: 'The consolidation plan is not valid JSON.' }
  }
  if (!isPlanShape(parsed)) {
    return { availability: 'unavailable', plan: null, staleness: null, reason: 'The consolidation plan has an incompatible structure.' }
  }
  const plan = parsed as ConsolidationPlan
  const staleness = consolidationPlanStaleness(dir, plan)
  return { availability: staleness.stale ? 'stale' : 'current', plan, staleness }
}

/**
 * Build a plan with Core and persist BOTH projections atomically: both strings are produced first, so
 * a build error writes nothing; each file is written to a temp sibling and renamed, minimizing the
 * window for an inconsistent JSON/Markdown pair. `knowledge/` is never written.
 */
export function generateConsolidationPlanAdmin(dir: string, scope: ConsolidationScope): ConsolidationPlanResponse {
  let plan: ConsolidationPlan
  try {
    plan = buildConsolidationPlan(dir, { scope })
  } catch (err) {
    throw new CoreError('CONSOLIDATION_GENERATE_FAILED', err instanceof Error ? err.message : 'Could not generate the consolidation plan.')
  }
  const json = serializeConsolidationJson(plan)
  const md = renderConsolidationMarkdown(plan)
  const kaddoDir = path.join(dir, '.kaddo')
  try {
    fs.mkdirSync(kaddoDir, { recursive: true })
    const jsonPath = path.join(dir, CONSOLIDATION_JSON)
    const mdPath = path.join(dir, CONSOLIDATION_MD)
    const jsonTmp = `${jsonPath}.tmp`
    const mdTmp = `${mdPath}.tmp`
    fs.writeFileSync(jsonTmp, json, 'utf-8')
    fs.writeFileSync(mdTmp, md, 'utf-8')
    fs.renameSync(jsonTmp, jsonPath)
    fs.renameSync(mdTmp, mdPath)
  } catch (err) {
    throw new CoreError('CONSOLIDATION_WRITE_FAILED', err instanceof Error ? err.message : 'Could not persist the consolidation plan.')
  }
  const staleness = consolidationPlanStaleness(dir, plan)
  return { availability: staleness.stale ? 'stale' : 'current', plan, staleness }
}

/** Return the persisted snapshot's content for export — never recomputes. */
export function exportConsolidationAdmin(dir: string, format: 'markdown' | 'json'): string {
  const rel = format === 'json' ? CONSOLIDATION_JSON : CONSOLIDATION_MD
  const abs = path.join(dir, rel)
  if (!fs.existsSync(abs)) {
    throw new CoreError('CONSOLIDATION_NOT_GENERATED', 'No consolidation plan has been generated yet.')
  }
  try {
    return fs.readFileSync(abs, 'utf-8')
  } catch {
    throw new CoreError('CONSOLIDATION_UNAVAILABLE', 'The consolidation plan could not be read.')
  }
}

// --- Delivery Planning Explorer (WI-074) — read-only projections over Core ---

export function getPlanningOverviewAdmin(dir: string) {
  const plans = discoverDeliveryPlans(dir).map((p) => {
    const prog = computePlanProgress(dir, p)
    return { id: p.id, title: p.title, status: p.status, milestones: p.milestones.length, epics: prog.epics.total, delivery: prog.delivery }
  })
  const epics = discoverEpics(dir).map((e) => {
    const prog = computeEpicProgress(dir, e)
    return { id: e.id, title: e.title, status: e.status, plan: e.plan, milestone: e.milestone, delivery: prog.delivery }
  })
  // Initiatives are shown in the unified Planning overview even when no Plan/Epic exists (WI-075).
  const initiatives = discoverInitiatives(dir).map((ini) => {
    const prog = computeInitiativeProgress(dir, ini)
    // The Initiative's delivery (total + byState) is normalized to include `completed` so indicators
    // never render undefined; Initiatives do not track blocked Work Items here, so blocked is 0.
    const completed = prog.delivery.byState?.completed ?? 0
    return {
      id: ini.id, title: ini.title, status: ini.status,
      epic: ini.epic, owners: ini.owners, contributors: ini.contributors,
      planning: prog.planning,
      delivery: { total: prog.delivery.total, byState: prog.delivery.byState, completed, blocked: 0 },
      // Linked Work Items derived from the Initiative's own associations only (never inferred).
      hasWorkItems: prog.delivery.total > 0,
    }
  })
  const findings = validatePlanningGraph(dir)
  // WI-083: Work Item counts come from the SINGLE deduped delivery projection shared with Execution
  // Insights, so the Overview and Insights can never diverge. `workItems`/`blockedWorkItems` are the
  // planning-associated universe (includes Work Items tied directly to Initiatives with no Epic — the
  // old Epic-only sum reported 0 blocked in Initiative-first projects). Independent Work Items are a
  // separate universe, surfaced distinctly, never forced into a hierarchy.
  const delivery = computePlanningDelivery(dir)
  const totals = {
    plans: plans.length,
    epics: epics.length,
    initiatives: initiatives.length,
    workItems: delivery.associated.total,
    independentWorkItems: delivery.independent.total,
    // Blocked WORK ITEMS (a WI with an unfinished dependency), deduped across the associated universe.
    // Distinct from `Blocking issues` (integrity/dependency findings) and from an Epic-level pending
    // dependency — a planning signal that never changes an Epic's lifecycle state.
    blockedWorkItems: delivery.associated.blocked,
    independentBlockedWorkItems: delivery.independent.blocked,
    epicsWithPendingDependencies: new Set(findings.filter((f) => f.kind === 'pending_dependency').map((f) => f.subject)).size,
    unassignedInitiatives: initiatives.filter((i) => !i.epic).length,
  }
  return { plans, epics, initiatives, findings, totals }
}

/** Read-only Planning Insights projection (WI-081). Pure delegation to Core — no mutation, heavier than
 * the overview because it reads evidence per entity, hence its own route. */
export function getPlanningInsightsAdmin(dir: string) {
  return computePlanningInsights(dir)
}

export function getPlanDetailAdmin(dir: string, id: string) {
  const plan = coreGetPlan(dir, id)
  if (!plan) throw new CoreError('PLAN_NOT_FOUND', `Delivery Plan ${id} was not found.`)
  const progress = computePlanProgress(dir, plan)
  const epics = epicsInPlan(dir, plan.id).map((e) => {
    const prog = computeEpicProgress(dir, e)
    return { id: e.id, title: e.title, status: e.status, milestone: e.milestone, delivery: prog.delivery, blocked: prog.readiness.blockingDependencies }
  })
  const findings = validatePlanningGraph(dir).filter((f) => f.subject.toLowerCase() === plan.id.toLowerCase())
  return {
    id: plan.id, title: plan.title, status: plan.status, objective: plan.objective,
    milestones: plan.milestones, dependsOn: plan.dependsOn, successCriteria: plan.successCriteria,
    unreadableCriteria: plan.unreadableCriteria,
    risks: plan.risks, references: plan.references, body: plan.body,
    // Concurrency fingerprint (WI-076): the UI echoes it back on PATCH to detect stale edits.
    revision: revisionOf(readFile(plan.filePath)),
    // Recorded human completion decision (WI-078), if the Plan has been completed.
    completionDecision: (plan.rawFrontmatter?.completion_decision as Record<string, unknown> | undefined) ?? null,
    progress, epics, findings,
  }
}

export function getEpicDetailAdmin(dir: string, id: string) {
  const epic = coreGetEpic(dir, id)
  if (!epic) throw new CoreError('EPIC_NOT_FOUND', `Epic ${id} was not found.`)
  const progress = computeEpicProgress(dir, epic)
  const initiatives = initiativesInEpic(dir, epic.id).map((i) => ({ id: i.id, title: i.title, status: i.status, owners: i.owners, contributors: i.contributors }))
  const workItems = workItemsInEpic(dir, epic.id).map((w) => ({ id: w.id, title: w.title, status: w.lifecycle ?? 'ready' }))
  const findings = validatePlanningGraph(dir).filter((f) => f.subject.toLowerCase() === epic.id.toLowerCase())
  return {
    id: epic.id, title: epic.title, status: epic.status, outcome: epic.outcome,
    plan: epic.plan, milestone: epic.milestone, dependsOn: epic.dependsOn,
    successCriteria: epic.successCriteria, unreadableCriteria: epic.unreadableCriteria,
    relatedCapabilities: epic.relatedCapabilities,
    decisions: epic.decisions, body: epic.body,
    // Concurrency fingerprint (WI-076): the UI echoes it back on PATCH to detect stale edits.
    revision: revisionOf(readFile(epic.filePath)),
    // Recorded human completion decision (WI-078), if the Epic has been completed.
    completionDecision: (epic.rawFrontmatter?.completion_decision as Record<string, unknown> | undefined) ?? null,
    // WI-089 — deterministic, read-only next-step recommendation (Initiative-first), shared with CLI/MCP.
    recommendation: recommendEpicNextStep(dir, epic),
    progress, initiatives, workItems, findings,
  }
}

// --- Planning Management write adapters (WI-076) -----------------------------
// Every mutation delegates to Core (no direct Markdown writes here) and maps Core errors to safe
// HTTP-mappable codes. Lifecycle is never changed by these metadata operations.

function assertPlanningId(kind: 'Plan' | 'Epic' | 'Initiative', id: string): void {
  if (!id || id.includes('..') || id.includes('/') || id.includes('\\') || id.startsWith('.') || !/^[A-Za-z0-9._-]+$/.test(id)) {
    throw new CoreError('INVALID_PLANNING_ID', `Invalid ${kind} identifier.`)
  }
}

function mapPlanningError(err: unknown): never {
  if (err instanceof PlanningConflictError) throw new CoreError('PLANNING_CONFLICT', err.message)
  if (err instanceof PlanningNotReadyError) throw new CoreError('PLANNING_NOT_READY', err.message)
  if (err instanceof DeliveryPlanningWriteError) throw new CoreError('PLANNING_WRITE', err.message)
  if (err instanceof InitiativeWriteError) throw new CoreError('INITIATIVE_WRITE', err.message)
  throw err as Error
}

export function createPlanAdmin(dir: string, body: { title: string; objective?: string }): { id: string } {
  try {
    const plan = coreCreateDeliveryPlan(dir, { title: body.title, objective: body.objective })
    return { id: plan.id }
  } catch (err) { mapPlanningError(err) }
}

export function updatePlanAdmin(
  dir: string,
  id: string,
  body: UpdatePlanInput & { expectedRevision?: string },
): ReturnType<typeof getPlanDetailAdmin> {
  assertPlanningId('Plan', id)
  const { expectedRevision, ...patch } = body
  try {
    coreUpdateDeliveryPlan(dir, id, patch, expectedRevision ? { expectedRevision } : undefined)
    return getPlanDetailAdmin(dir, id)
  } catch (err) { mapPlanningError(err) }
}

export function createEpicAdmin(
  dir: string,
  body: { title: string; outcome?: string; plan?: string; milestone?: string },
): { id: string } {
  try {
    const epic = coreCreateEpic(dir, { title: body.title, outcome: body.outcome, plan: body.plan, milestone: body.milestone })
    return { id: epic.id }
  } catch (err) { mapPlanningError(err) }
}

export function updateEpicAdmin(
  dir: string,
  id: string,
  body: UpdateEpicInput & { expectedRevision?: string },
): ReturnType<typeof getEpicDetailAdmin> {
  assertPlanningId('Epic', id)
  const { expectedRevision, ...patch } = body
  try {
    coreUpdateEpic(dir, id, patch, expectedRevision ? { expectedRevision } : undefined)
    return getEpicDetailAdmin(dir, id)
  } catch (err) { mapPlanningError(err) }
}

export function associateInitiativeAdmin(dir: string, epicId: string, initiativeId: string): { id: string; epic: string } {
  assertPlanningId('Epic', epicId)
  assertPlanningId('Initiative', initiativeId)
  try {
    if (!coreGetEpic(dir, epicId)) throw new CoreError('EPIC_NOT_FOUND', `Epic ${epicId} was not found.`)
    const ini = coreAssociateInitiativeWithEpic(dir, initiativeId, epicId)
    return { id: ini.id, epic: ini.epic ?? epicId }
  } catch (err) {
    if (err instanceof CoreError) throw err
    mapPlanningError(err)
  }
}

export function disassociateInitiativeAdmin(dir: string, epicId: string, initiativeId: string): { id: string } {
  assertPlanningId('Epic', epicId)
  assertPlanningId('Initiative', initiativeId)
  try {
    const ini = coreGetInitiative(dir, initiativeId)
    if (!ini) throw new CoreError('INITIATIVE_NOT_FOUND', `Initiative ${initiativeId} was not found.`)
    // Only remove the association the caller actually targeted (guards against a stale UI link).
    if ((ini.epic ?? '').toLowerCase() !== epicId.toLowerCase()) {
      throw new CoreError('PLANNING_WRITE', `Initiative ${initiativeId} is not associated with Epic ${epicId}.`)
    }
    const updated = coreDisassociateInitiativeFromEpic(dir, initiativeId)
    return { id: updated.id }
  } catch (err) {
    if (err instanceof CoreError) throw err
    mapPlanningError(err)
  }
}

// --- Lifecycle, outcome verification and completion (WI-078) ------------------
// Every mutation delegates to Core; the server never writes Markdown. Completion is human-gated and
// records the decision. `verify` is read-only and is the canonical source of Completion Readiness.

type EvidenceBody = { criterion: string; status: string; evidence?: string; reference?: string; method?: string; verifiedBy?: string; expectedRevision?: string }

function toEvidenceInput(body: EvidenceBody): OutcomeEvidenceInput {
  const method = body.method === 'automated' || body.method === 'manual' ? body.method : undefined
  return { criterion: body.criterion, status: body.status as OutcomeEvidenceInput['status'], evidence: body.evidence, reference: body.reference, method, verifiedBy: body.verifiedBy }
}

export function verifyPlanAdmin(dir: string, id: string): ReturnType<typeof evaluatePlanCompletion> {
  assertPlanningId('Plan', id)
  const plan = coreGetPlan(dir, id)
  if (!plan) throw new CoreError('PLAN_NOT_FOUND', `Delivery Plan ${id} was not found.`)
  return evaluatePlanCompletion(dir, plan)
}

export function verifyEpicAdmin(dir: string, id: string): ReturnType<typeof evaluateEpicCompletion> {
  assertPlanningId('Epic', id)
  const epic = coreGetEpic(dir, id)
  if (!epic) throw new CoreError('EPIC_NOT_FOUND', `Epic ${id} was not found.`)
  return evaluateEpicCompletion(dir, epic)
}

export function transitionPlanAdmin(dir: string, id: string, to: string, expectedRevision?: string): ReturnType<typeof getPlanDetailAdmin> {
  assertPlanningId('Plan', id)
  try {
    coreTransitionDeliveryPlan(dir, id, to as PlanStatus, expectedRevision ? { expectedRevision } : undefined)
    return getPlanDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function transitionEpicAdmin(dir: string, id: string, to: string, expectedRevision?: string): ReturnType<typeof getEpicDetailAdmin> {
  assertPlanningId('Epic', id)
  try {
    coreTransitionEpic(dir, id, to as EpicStatus, expectedRevision ? { expectedRevision } : undefined)
    return getEpicDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function recordPlanEvidenceAdmin(dir: string, id: string, body: EvidenceBody & { milestone?: string }): ReturnType<typeof getPlanDetailAdmin> {
  assertPlanningId('Plan', id)
  const { expectedRevision } = body
  try {
    if (body.milestone) coreRecordMilestoneExitVerification(dir, id, body.milestone, toEvidenceInput(body), expectedRevision ? { expectedRevision } : undefined)
    else coreRecordPlanOutcomeVerification(dir, id, toEvidenceInput(body), expectedRevision ? { expectedRevision } : undefined)
    return getPlanDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function recordEpicEvidenceAdmin(dir: string, id: string, body: EvidenceBody): ReturnType<typeof getEpicDetailAdmin> {
  assertPlanningId('Epic', id)
  const { expectedRevision } = body
  try {
    coreRecordEpicOutcomeVerification(dir, id, toEvidenceInput(body), expectedRevision ? { expectedRevision } : undefined)
    return getEpicDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function completePlanAdmin(dir: string, id: string, body: { decidedBy?: string; note?: string; expectedRevision?: string }): ReturnType<typeof getPlanDetailAdmin> {
  assertPlanningId('Plan', id)
  try {
    coreCompleteDeliveryPlan(dir, id, { decidedBy: body.decidedBy, note: body.note }, body.expectedRevision ? { expectedRevision: body.expectedRevision } : undefined)
    return getPlanDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function completeEpicAdmin(dir: string, id: string, body: { decidedBy?: string; note?: string; expectedRevision?: string }): ReturnType<typeof getEpicDetailAdmin> {
  assertPlanningId('Epic', id)
  try {
    coreCompleteEpic(dir, id, { decidedBy: body.decidedBy, note: body.note }, body.expectedRevision ? { expectedRevision: body.expectedRevision } : undefined)
    return getEpicDetailAdmin(dir, id)
  } catch (err) { if (err instanceof CoreError) throw err; mapPlanningError(err) }
}

export function getWorkItemSummary(dir: string): WorkItemSummary {
  const exp = buildProjectExplanation(dir)
  return {
    total: exp.workItems.total,
    byState: exp.workItems.byState,
    byType: exp.workItems.byType,
    items: exp.workItems.items.map((i) => ({
      id: i.id,
      title: i.title,
      type: i.type,
      lifecycle: i.lifecycle,
      initiative: i.initiative,
    })),
  }
}

export function getWorkItemsList(dir: string, filters: WorkItemFilters = {}): WorkItemsList {
  return coreGetWorkItems(dir, filters)
}

export function getWorkItemDetail(dir: string, workItemId: string): WorkItemDetail {
  // Path security: the endpoint accepts a Work Item id, never a filesystem path.
  if (
    !workItemId ||
    workItemId.includes('..') ||
    workItemId.includes('/') ||
    workItemId.includes('\\') ||
    workItemId.startsWith('.')
  ) {
    throw new CoreError('INVALID_WORK_ITEM_ID', 'Invalid Work Item identifier.')
  }
  try {
    return coreGetWorkItem(dir, workItemId)
  } catch (err) {
    if (err instanceof WorkItemNotFoundError) {
      throw new CoreError('WORK_ITEM_NOT_FOUND', 'This Work Item does not exist in the current project.')
    }
    throw err
  }
}

/** Derived Git evidence; never writes Git or canonical Work Item content. */
export async function getWorkItemCollaborationAdmin(dir: string, workItemId: string) {
  assertValidWorkItemId(workItemId)
  try {
    return await coreGetWorkItemCollaboration(dir, workItemId)
  } catch (err) { mapWriteError(err) }
}
export async function getWorkItemsCollaborationAdmin(dir: string) {
  const workItems = coreGetWorkItems(dir).items
  return coreGetWorkItemsCollaboration(dir, workItems.map((item) => item.id))
}

export async function getInitiativeCollaborationAdmin(dir: string, id: string) {
  try { return await coreGetInitiativeCollaboration(dir, id) } catch (err) { mapWriteError(err) }
}
export async function getEpicCollaborationAdmin(dir: string, id: string) {
  try { return await coreGetEpicCollaboration(dir, id) } catch (err) { mapWriteError(err) }
}
export async function getPlanCollaborationAdmin(dir: string, id: string) {
  try { return await coreGetPlanCollaboration(dir, id) } catch (err) { mapWriteError(err) }
}

function assertValidWorkItemId(workItemId: string): void {
  if (
    !workItemId ||
    workItemId.includes('..') ||
    workItemId.includes('/') ||
    workItemId.includes('\\') ||
    workItemId.startsWith('.')
  ) {
    throw new CoreError('INVALID_WORK_ITEM_ID', 'Invalid Work Item identifier.')
  }
}

function mapWriteError(err: unknown): never {
  if (err instanceof WorkItemWriteError) throw new CoreError(err.code, err.message)
  if (err instanceof WorkItemNotFoundError) throw new CoreError('WORK_ITEM_NOT_FOUND', 'This Work Item does not exist in the current project.')
  throw err as Error
}

export function getCaptureDefinition(): ReturnType<typeof coreGetCaptureDefinition> {
  return coreGetCaptureDefinition()
}

export function getSystemMap(dir: string): SystemMapProjection {
  return coreGetSystemMapProjection(dir) as SystemMapProjection
}

export function getTopologyHandoff(dir: string): ReturnType<typeof coreBuildTopologyHandoff> {
  const config = loadConfig(dir)
  if (!config) throw new CoreError('PROJECT_NOT_FOUND', 'No Kaddo project was found.')
  return coreBuildTopologyHandoff(dir, config.project.name ?? 'this project')
}

export function getRefinementHandoff(dir: string, workItemId: string): ReturnType<typeof coreBuildRefinementHandoff> {
  assertValidWorkItemId(workItemId)
  try {
    return coreBuildRefinementHandoff(dir, workItemId)
  } catch (err) { mapWriteError(err) }
}

export function createWorkItemAdmin(dir: string, body: { intent: string; type: string; answers?: Record<string, string> }): WorkItemWriteResult {
  try {
    const res = coreCreateWorkItem(dir, { intent: body.intent, type: body.type, answers: body.answers, telemetrySource: 'adapter' })
    return { id: res.id, path: res.path, revision: res.revision, status: 'draft' }
  } catch (err) { mapWriteError(err) }
}

export function getWorkItemEdit(dir: string, workItemId: string): WorkItemEditModel {
  assertValidWorkItemId(workItemId)
  try {
    return coreGetWorkItemForEdit(dir, workItemId) as WorkItemEditModel
  } catch (err) { mapWriteError(err) }
}

export function updateWorkItemAdmin(dir: string, workItemId: string, body: { model: WorkItemInput; expectedRevision: string }): WorkItemWriteResult {
  assertValidWorkItemId(workItemId)
  try {
    const res = coreUpdateWorkItem(dir, workItemId, body.model as CoreWorkItemInput, body.expectedRevision, 'adapter')
    return { id: workItemId, path: res.path, revision: res.revision }
  } catch (err) { mapWriteError(err) }
}

export function updateWorkItemAssignmentsAdmin(dir: string, workItemId: string, body: { owners: string[]; contributors: string[]; expectedRevision: string }): WorkItemWriteResult {
  assertValidWorkItemId(workItemId)
  try {
    const res = coreUpdateWorkItemAssignments(dir, workItemId, body, body.expectedRevision)
    return { id: workItemId, path: res.path, revision: res.revision, status: res.status }
  } catch (err) { mapWriteError(err) }
}

export function validateWorkItemAdmin(dir: string, workItemId: string): ValidationResult {
  assertValidWorkItemId(workItemId)
  try {
    return coreValidateWorkItem(dir, workItemId)
  } catch (err) { mapWriteError(err) }
}

export function transitionWorkItemAdmin(dir: string, workItemId: string, to: 'ready' | 'draft', expectedRevision: string): WorkItemWriteResult {
  assertValidWorkItemId(workItemId)
  try {
    const res = coreTransitionWorkItem(dir, workItemId, to, expectedRevision)
    return { id: workItemId, path: res.path, revision: res.revision, status: res.status }
  } catch (err) { mapWriteError(err) }
}

export function getModules(dir: string): ModuleSummary {
  const mapped = loadMappedModules(dir)
  return {
    // WI-117: core's MappedModuleWithCoverage exposes `repoPath`/`status`, not `role`/`path`/`available`.
    // Derive the UI contract from the real on-disk inspection (`detectModuleStatus`, the same check
    // `kaddo modules list`/`validate` use): available = the module repo is configured as `role: module`.
    modules: mapped.map((m) => {
      const info = detectModuleStatus(dir, m.repoPath)
      return {
        id: m.id,
        role: info.role ?? 'module',
        path: m.repoPath,
        available: info.status === 'configured',
      }
    }),
  }
}

// WI-118 — Module detail: structured fields + the module's context/architecture docs.
// Returns null when the id is not in .kaddo/modules.yml (the route maps that to 404).
// Only knowledge docs are read (readModule* helpers); secondary-repo source code is never exposed.
export function getModuleDetail(dir: string, id: string): ModuleDetail | null {
  const mod = loadMappedModules(dir).find((m) => m.id === id)
  if (!mod) return null

  const info = detectModuleStatus(dir, mod.repoPath)
  const warnings: string[] = []
  if (info.warning) warnings.push(info.warning)

  const moduleContext = readModuleContext(dir, mod.repoPath)
  if (moduleContext && /<!--\s*(placeholder|TODO)/i.test(moduleContext)) {
    warnings.push('module-context.md still contains placeholder sections.')
  }

  return {
    id: mod.id,
    name: mod.name,
    repoPath: mod.repoPath,
    role: info.role ?? 'module',
    available: info.status === 'configured',
    status: info.status,
    mainTechnology: mod.mainTechnology,
    capabilities: mod.capabilities,
    code: mod.code,
    artifacts: presentArtifacts(mod.artifacts),
    context: {
      moduleContext: { path: `${mod.repoPath}/${moduleContextRelPath(dir, mod.repoPath)}`, content: moduleContext },
      currentState: { path: `${mod.repoPath}/knowledge/tech/current-state.md`, content: readModuleCurrentState(dir, mod.repoPath) },
      codebase: { path: `${mod.repoPath}/knowledge/tech/codebase.md`, content: readModuleCodebase(dir, mod.repoPath) },
    },
    warnings,
  }
}

export function getProjectReadiness(dir: string): ProjectReadiness {
  const report = buildReadinessReport(dir)
  return {
    overall: report.overall,
    recommendedNextStep: {
      label: report.nextStepRecommendation.label,
      command: report.nextStepRecommendation.command,
    },
  }
}

export function getProjectRoute(dir: string): ProjectRouteResponse {
  const route = buildProjectRoute(dir)
  return {
    type: route.type,
    completed: route.completed,
    total: route.total,
    progressPercent: route.progressPercent,
    steps: route.steps.map((s) => ({
      id: s.id,
      label: s.label,
      status: s.status,
      ...(s.evidence ? { evidence: s.evidence } : {}),
      ...(s.reason ? { reason: s.reason } : {}),
      ...(s.command ? { command: s.command } : {}),
    })),
  }
}

export function getFindings(dir: string): FindingsSummary {
  const exp = buildProjectExplanation(dir)
  const items: FindingsSummary['items'] = []

  if (exp.missingKnowledge.length > 0) {
    for (const m of exp.missingKnowledge) {
      items.push({ level: 'warning', message: `Missing: ${m}` })
    }
  }

  if (exp.duplicateWorkItems.length > 0) {
    for (const d of exp.duplicateWorkItems) {
      items.push({ level: 'warning', message: `Possible duplicate Work Items: ${d.items.map((i) => i.id).join(', ')} (${d.reason})` })
    }
  }

  const blocking = items.filter((i) => i.level === 'blocking').length
  const warning = items.filter((i) => i.level === 'warning').length
  const fyi = items.filter((i) => i.level === 'fyi').length

  return { blocking, warning, fyi, items }
}

/** Project the Core report context without leaking source contents or fingerprints. */
export function getPocReportSummary(dir: string): PocReportSummary {
  const report = buildPocReportContext(dir)
  const reportContent = report.latestReport
    ? redactSecrets(readFile(join(dir, report.latestReport.path)))
    : null

  return {
    eligible: report.eligible,
    conclusion: report.conclusion,
    status: report.status,
    latestReport: report.latestReport
      ? { path: report.latestReport.path, version: report.latestReport.version }
      : null,
    nextPath: report.nextPath,
    sources: report.sources.map(({ path, kind }) => ({ path, kind })),
    changesSinceLatest: report.changesSinceLatest,
    handoff: report.handoff,
    reportContent,
  }
}

export function getProjectOverview(dir: string): ProjectOverview {
  const project = getProjectSummary(dir)
  return {
    project,
    knowledge: getKnowledgeSummary(dir),
    workItems: getWorkItemSummary(dir),
    modules: getModules(dir),
    readiness: getProjectReadiness(dir),
    route: getProjectRoute(dir),
    findings: getFindings(dir),
    ...(project.mode === 'poc' ? { pocReport: getPocReportSummary(dir) } : {}),
  }
}

export function getKnowledgeInventory(dir: string): KnowledgeInventory {
  const artifacts = discoverKnowledge(dir).filter((a) => !a.isWorkItem)
  const layerSummary = knowledgeLayers(dir)

  const layerMap = new Map<string, { id: string; label: string; status: string; artifacts: KnowledgeInventory['layers'][0]['artifacts'] }>()

  for (const ls of layerSummary) {
    const id = ls.layer.toLowerCase()
    layerMap.set(id, { id, label: ls.layer, status: ls.status, artifacts: [] })
  }

  for (const a of artifacts) {
    const layerId = a.layer === 'module' ? 'tech' : a.layer
    if (!layerMap.has(layerId)) {
      layerMap.set(layerId, { id: layerId, label: layerId.charAt(0).toUpperCase() + layerId.slice(1), status: 'unknown', artifacts: [] })
    }
    const layer = layerMap.get(layerId)!
    const status = a.status || 'available'
    layer.artifacts.push({
      id: a.id || a.relPath.replaceAll(/[/\\]/g, '-').replace(/\.md$/, ''),
      title: a.title || a.relPath.split('/').pop()?.replace(/\.md$/, '').replaceAll(/[-_]/g, ' ').replaceAll(/\b\w/g, (c) => c.toUpperCase()) || 'Untitled',
      layer: layerId,
      path: a.relPath,
      status: normalizeArtifactStatus(status),
      type: a.type || undefined,
    })
  }

  return { layers: Array.from(layerMap.values()) }
}

function normalizeArtifactStatus(status: string): string {
  if (!status || status === 'active' || status === 'ready') return 'available'
  if (status === 'placeholder' || status === 'draft') return 'placeholder'
  if (status === 'missing') return 'missing'
  if (status === 'not-applicable' || status === 'n/a') return 'not-applicable'
  return 'available'
}

export function getKnowledgeArtifactDetail(dir: string, artifactId: string): KnowledgeArtifactDetail {
  if (artifactId.includes('..') || artifactId.startsWith('/') || artifactId.includes('\\')) {
    throw new CoreError('INVALID_PATH', 'Invalid artifact identifier.')
  }

  const artifacts = discoverKnowledge(dir).filter((a) => !a.isWorkItem)
  const match = artifacts.find((a) => {
    const derivedId = a.id || a.relPath.replaceAll(/[/\\]/g, '-').replace(/\.md$/, '')
    return derivedId === artifactId
  })

  if (!match) {
    throw new CoreError('ARTIFACT_NOT_FOUND', 'Knowledge artifact not found.')
  }

  const fullPath = join(dir, match.relPath)
  if (!exists(fullPath)) {
    throw new CoreError('ARTIFACT_UNAVAILABLE', 'This artifact existed when the Knowledge inventory was loaded but can no longer be read.')
  }

  const raw = readFile(fullPath)
  const contentStart = raw.indexOf('---', raw.indexOf('---') + 3)
  const content = contentStart > 0 ? raw.slice(contentStart + 3).trim() : raw

  const layerId = match.layer === 'module' ? 'tech' : match.layer
  const status = normalizeArtifactStatus(match.status || 'available')

  return {
    id: match.id || match.relPath.replaceAll(/[/\\]/g, '-').replace(/\.md$/, ''),
    title: match.title || match.relPath.split('/').pop()?.replace(/\.md$/, '').replaceAll(/[-_]/g, ' ').replaceAll(/\b\w/g, (c) => c.toUpperCase()) || 'Untitled',
    layer: layerId,
    path: match.relPath,
    status,
    format: 'markdown',
    content,
    type: match.type || undefined,
  }
}

export class CoreError extends Error {
  constructor(public code: string, message: string) {
    super(message)
    this.name = 'CoreError'
  }
}

// --- Integrations (VS-102) ---------------------------------------------------
// The Admin surface over the Integration Adapter Foundation. Reads never mutate; import always goes
// through the human-confirmed Core boundary. Errors are mapped to safe CoreError codes — secrets and
// raw provider messages are never surfaced.

function mapIntegrationError(err: unknown): never {
  if (err instanceof IntegrationError) throw new CoreError(err.code, err.safeMessage)
  if (err instanceof IntegrationServiceError) throw new CoreError(err.code, err.message)
  throw err as Error
}

function assertExternalId(externalId: string): void {
  if (!externalId || externalId.includes('/') || externalId.includes('\\') || externalId.includes('..')) {
    throw new CoreError('INVALID_EXTERNAL_ID', 'Invalid external work item identifier.')
  }
}

function assertIntegrationId(id: string): void {
  if (!id || id.includes('..') || id.includes('/') || id.includes('\\') || id.startsWith('.') || !/^[a-z0-9][a-z0-9._-]*$/i.test(id)) {
    throw new CoreError('INVALID_INTEGRATION_ID', 'Invalid integration identifier.')
  }
}

function assertSecretName(name: string): void {
  if (!name || name.includes('..') || name.includes('/') || name.includes('\\') || !/^[a-zA-Z0-9_-]+$/.test(name)) {
    throw new CoreError('INVALID_SECRET_NAME', 'Invalid secret name.')
  }
}

export function getIntegrations(dir: string): ReturnType<typeof coreListIntegrations> {
  return coreListIntegrations(dir)
}

export async function getIntegrationStatus(dir: string, id: string): Promise<Awaited<ReturnType<typeof coreVerifyIntegration>>> {
  assertIntegrationId(id)
  try {
    return await coreVerifyIntegration(dir, id)
  } catch (err) {
    mapIntegrationError(err)
  }
}

export async function getExternalWorkItems(
  dir: string,
  id: string,
  opts: { cursor?: string; pageSize?: number; filters?: ExternalWorkItemFilters },
): Promise<Awaited<ReturnType<typeof coreListExternalWorkItems>>> {
  assertIntegrationId(id)
  try {
    return await coreListExternalWorkItems(dir, id, { cursor: opts.cursor, pageSize: opts.pageSize, filters: opts.filters })
  } catch (err) {
    mapIntegrationError(err)
  }
}

export async function getExternalWorkItemDetail(dir: string, id: string, externalId: string): Promise<Awaited<ReturnType<typeof coreGetExternalWorkItem>>> {
  assertIntegrationId(id)
  assertExternalId(externalId)
  try {
    return await coreGetExternalWorkItem(dir, id, externalId)
  } catch (err) {
    mapIntegrationError(err)
  }
}

export async function previewIntegrationImport(dir: string, id: string, externalId: string, opts: { type?: string }): Promise<Awaited<ReturnType<typeof corePreviewImport>>> {
  assertIntegrationId(id)
  assertExternalId(externalId)
  try {
    return await corePreviewImport(dir, id, externalId, { type: opts.type })
  } catch (err) {
    mapIntegrationError(err)
  }
}

/** Mutating, human-confirmed (the UI confirm) import into a canonical Draft. Requires an explicit type. */
export async function importIntegrationWorkItem(dir: string, id: string, externalId: string, opts: { type: string }): Promise<Awaited<ReturnType<typeof coreImportExternalWorkItem>>> {
  assertIntegrationId(id)
  assertExternalId(externalId)
  try {
    return await coreImportExternalWorkItem(dir, id, externalId, { type: opts.type })
  } catch (err) {
    if (err instanceof WorkItemWriteError) throw new CoreError(err.code, err.message)
    mapIntegrationError(err)
  }
}

// --- Integration management (VS-103) ----------------------------------------

export function getIntegrationDetail(dir: string, id: string): ReturnType<typeof coreGetIntegration> {
  assertIntegrationId(id)
  try { return coreGetIntegration(dir, id) } catch (err) { mapIntegrationError(err) }
}

export async function getIntegrationSecretStatusAdmin(dir: string, id: string): Promise<Awaited<ReturnType<typeof coreGetIntegrationSecretStatus>>> {
  assertIntegrationId(id)
  try { return await coreGetIntegrationSecretStatus(dir, id) } catch (err) { mapIntegrationError(err) }
}

export function getAvailableIntegrationTypesAdmin(): ReturnType<typeof coreGetAvailableIntegrationTypes> {
  return coreGetAvailableIntegrationTypes()
}

export function createIntegrationAdmin(dir: string, body: { id: string; adapter: string; enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> }): ReturnType<typeof coreCreateIntegration> {
  try { return coreCreateIntegration(dir, body) } catch (err) { mapIntegrationError(err) }
}

export function updateIntegrationAdmin(dir: string, id: string, body: { enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> }): ReturnType<typeof coreUpdateIntegration> {
  assertIntegrationId(id)
  try { return coreUpdateIntegration(dir, id, body) } catch (err) { mapIntegrationError(err) }
}

export function deleteIntegrationAdmin(dir: string, id: string): void {
  assertIntegrationId(id)
  try { coreDeleteIntegration(dir, id) } catch (err) { mapIntegrationError(err) }
}

export function enableIntegrationAdmin(dir: string, id: string): ReturnType<typeof coreEnableIntegration> {
  assertIntegrationId(id)
  try { return coreEnableIntegration(dir, id) } catch (err) { mapIntegrationError(err) }
}

export function disableIntegrationAdmin(dir: string, id: string): ReturnType<typeof coreDisableIntegration> {
  assertIntegrationId(id)
  try { return coreDisableIntegration(dir, id) } catch (err) { mapIntegrationError(err) }
}

export async function setIntegrationSecretAdmin(dir: string, id: string, secretName: string, value: string): Promise<void> {
  assertIntegrationId(id)
  assertSecretName(secretName)
  try { await coreSetIntegrationSecret(dir, id, secretName, value) } catch (err) { mapIntegrationError(err) }
}

export async function removeIntegrationSecretAdmin(dir: string, id: string, secretName: string): Promise<void> {
  assertIntegrationId(id)
  assertSecretName(secretName)
  try { await coreRemoveIntegrationSecret(dir, id, secretName) } catch (err) { mapIntegrationError(err) }
}

// --- Discovery & filter management (VS-104) ----------------------------------

export async function discoverExternalWorkItemsAdmin(
  dir: string,
  opts: { filters?: ExternalWorkItemFilters; pageSize?: number; integrationIds?: string[]; cursors?: Record<string, string> },
): Promise<Awaited<ReturnType<typeof coreDiscoverExternalWorkItems>>> {
  try {
    return await coreDiscoverExternalWorkItems(dir, opts)
  } catch (err) {
    mapIntegrationError(err)
  }
}

// --- Initiatives (WI-022) ---------------------------------------------------

export type InitiativeListItemAdmin = {
  id: string
  title: string
  status: InitiativeStatus
  horizon: string | null
  priority: string | null
  planning: InitiativeProgress['planning']
  delivery: InitiativeProgress['delivery']
}

export type InitiativeDetailAdmin = {
  id: string
  title: string
  status: InitiativeStatus
  horizon: string | null
  priority: string | null
  knowledgeLevel: string | null
  domains: string[]
  relatedCapabilities: string[]
  source: string | null
  sourceId: string | null
  externalLinks: InitiativeExternalLink[]
  candidates: InitiativeCandidate[]
  progress: InitiativeProgress
  workItems: AssociatedWorkItem[]
  analysis: InitiativeAnalysis
  completion: InitiativeCompletionEvaluation
  epic: string | null
  owners: string[]
  contributors: string[]
  body: string
  /** Concurrency fingerprint (WI-079 AC-04): echo back on edits to reject stale forms. */
  revision: string
}

function assertValidInitiativeId(id: string): void {
  if (!id || id.includes('..') || id.includes('/') || id.includes('\\') || id.startsWith('.')) {
    throw new CoreError('INVALID_INITIATIVE_ID', 'Invalid Initiative identifier.')
  }
}

function mapInitiativeError(err: unknown): never {
  if (err instanceof InitiativeNotReadyError) throw new CoreError('INITIATIVE_NOT_READY', err.message)
  if (err instanceof InitiativeConflictError) throw new CoreError('INITIATIVE_CONFLICT', err.message)
  if (err instanceof InitiativeWriteError) throw new CoreError('INITIATIVE_WRITE', err.message)
  throw err as Error
}

export function getInitiativesListAdmin(dir: string): { initiatives: InitiativeListItemAdmin[] } {
  const initiatives = discoverInitiatives(dir).map((ini: Initiative) => {
    const p = computeInitiativeProgress(dir, ini)
    return {
      id: ini.id,
      title: ini.title,
      status: ini.status,
      horizon: ini.horizon,
      priority: ini.priority,
      planning: p.planning,
      delivery: p.delivery,
    }
  })
  return { initiatives }
}

export function getInitiativeDetailAdmin(dir: string, id: string): InitiativeDetailAdmin {
  assertValidInitiativeId(id)
  const ini = coreGetInitiative(dir, id)
  if (!ini) throw new CoreError('INITIATIVE_NOT_FOUND', 'This Initiative does not exist in the current project.')
  return {
    id: ini.id,
    title: ini.title,
    status: ini.status,
    horizon: ini.horizon,
    priority: ini.priority,
    knowledgeLevel: ini.knowledgeLevel,
    domains: ini.domains,
    relatedCapabilities: ini.relatedCapabilities,
    source: ini.source,
    sourceId: ini.sourceId,
    externalLinks: ini.externalLinks,
    candidates: ini.candidates,
    progress: computeInitiativeProgress(dir, ini),
    workItems: associatedWorkItems(dir, ini.id),
    analysis: analyzeInitiative(dir, ini),
    completion: evaluateInitiativeCompletion(dir, ini),
    // Planning context (WI-076): the Epic association (if any) so the UI can show/manage it.
    epic: ini.epic ?? null,
    owners: ini.owners,
    contributors: ini.contributors,
    body: ini.body,
    revision: coreRevisionOf(readFile(ini.filePath)),
  }
}

export function createInitiativeAdmin(
  dir: string,
  body: { title: string; domains?: string[]; horizon?: string; priority?: string },
): { id: string } {
  try {
    const ini = coreCreateInitiative(dir, {
      title: body.title,
      domains: body.domains,
      horizon: body.horizon,
      priority: body.priority,
    })
    return { id: ini.id }
  } catch (err) { mapInitiativeError(err) }
}

export function updateInitiativeAdmin(
  dir: string,
  id: string,
  body: { status?: string; title?: string; horizon?: string; priority?: string; domains?: string[]; owners?: string[]; contributors?: string[]; sections?: Record<string, string>; expectedRevision?: string },
): { id: string; status: InitiativeStatus } {
  assertValidInitiativeId(id)
  try {
    let ini = coreGetInitiative(dir, id)
    if (!ini) throw new CoreError('INITIATIVE_NOT_FOUND', 'This Initiative does not exist in the current project.')
    // A status change is a lifecycle transition, never a metadata edit (AC-04: no lifecycle change during
    // a metadata edit). Completion stays off this path — it is evidence-gated via completeInitiativeAdmin.
    if (body.status) {
      ini = coreTransitionInitiative(dir, id, body.status as InitiativeStatus)
    }
    const hasMetadata = body.title !== undefined || body.horizon !== undefined || body.priority !== undefined || body.domains !== undefined || body.owners !== undefined || body.contributors !== undefined || body.sections !== undefined
    if (hasMetadata) {
      ini = coreUpdateInitiative(dir, id, {
        title: body.title,
        horizon: body.horizon,
        priority: body.priority,
        domains: body.domains,
        owners: body.owners,
        contributors: body.contributors,
        ...(body.sections ? { sections: body.sections } : {}),
      }, body.expectedRevision ? { expectedRevision: body.expectedRevision } : undefined)
    }
    return { id: ini.id, status: ini.status }
  } catch (err) {
    if (err instanceof CoreError) throw err
    mapInitiativeError(err)
  }
}

// --- Initiative candidates, outcome evidence & evidence-based completion (WI-079) ----------------

export function addInitiativeCandidateAdmin(dir: string, id: string, body: CandidateInput): { candidates: InitiativeCandidate[] } {
  assertValidInitiativeId(id)
  try {
    const ini = coreAddCandidate(dir, id, body)
    return { candidates: ini.candidates }
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

export function updateInitiativeCandidateAdmin(dir: string, id: string, candidateId: string, patch: UpdateCandidateInput): { candidates: InitiativeCandidate[] } {
  assertValidInitiativeId(id)
  try {
    const ini = coreUpdateCandidate(dir, id, candidateId, patch)
    return { candidates: ini.candidates }
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

export function removeInitiativeCandidateAdmin(dir: string, id: string, candidateId: string, reason: string): { candidates: InitiativeCandidate[] } {
  assertValidInitiativeId(id)
  try {
    const ini = coreRemoveCandidate(dir, id, candidateId, reason)
    return { candidates: ini.candidates }
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

export function materializeInitiativeCandidateAdmin(dir: string, id: string, candidateId: string): MaterializeCandidateResult {
  assertValidInitiativeId(id)
  try {
    return coreMaterializeCandidate(dir, id, candidateId)
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

/** Read-only readiness evaluation (declared success criteria vs recorded evidence + delivery + provenance). */
export function getInitiativeCompletionAdmin(dir: string, id: string): InitiativeCompletionEvaluation {
  assertValidInitiativeId(id)
  const ini = coreGetInitiative(dir, id)
  if (!ini) throw new CoreError('INITIATIVE_NOT_FOUND', 'This Initiative does not exist in the current project.')
  return evaluateInitiativeCompletion(dir, ini)
}

export function recordInitiativeEvidenceAdmin(dir: string, id: string, body: InitiativeEvidenceInput): { completion: InitiativeCompletionEvaluation } {
  assertValidInitiativeId(id)
  try {
    coreRecordInitiativeOutcomeVerification(dir, id, body)
    const ini = coreGetInitiative(dir, id)!
    return { completion: evaluateInitiativeCompletion(dir, ini) }
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

/** Evidence-gated completion. Refuses (INITIATIVE_NOT_READY) unless readiness is READY_*. */
export function completeInitiativeAdmin(dir: string, id: string, body: { decidedBy?: string; notes?: string } = {}): { id: string; status: InitiativeStatus; completion: InitiativeCompletionEvaluation } {
  assertValidInitiativeId(id)
  try {
    const done = coreCompleteInitiative(dir, id, {
      ...(body.decidedBy ? { decidedBy: body.decidedBy } : {}),
      ...(body.notes ? { note: body.notes } : {}),
    })
    return { id: done.id, status: done.status, completion: evaluateInitiativeCompletion(dir, done) }
  } catch (err) { if (err instanceof CoreError) throw err; mapInitiativeError(err) }
}

export function getIntegrationFiltersAdmin(dir: string, id: string): ReturnType<typeof coreGetIntegrationFilters> {
  assertIntegrationId(id)
  try { return coreGetIntegrationFilters(dir, id) } catch (err) { mapIntegrationError(err) }
}

export function updateIntegrationFiltersAdmin(dir: string, id: string, filters: ExternalWorkItemFilters): ReturnType<typeof coreUpdateIntegrationFilters> {
  assertIntegrationId(id)
  try { return coreUpdateIntegrationFilters(dir, id, filters) } catch (err) { mapIntegrationError(err) }
}

// --- Project Resources (WI-039) — read + CRUD, delegating to the Core contract. ------------------

function mapResourceError(err: unknown): never {
  if (err instanceof ResourceWriteError) throw new CoreError(err.code, err.message)
  throw err
}

export function getResourcesAdmin(dir: string) {
  return { resources: coreGetResources(dir) }
}

export function getResourceDetailAdmin(dir: string, id: string) {
  const resource = coreGetResource(dir, id)
  if (!resource) throw new CoreError('RESOURCE_NOT_FOUND', 'This Project Resource does not exist in the current project.')
  const references = coreGetResourceReferences(dir, resource.id)
  return { ...resource, references }
}

export function createResourceAdmin(dir: string, body: ResourceInput) {
  try {
    return coreCreateResource(dir, body)
  } catch (err) {
    mapResourceError(err)
  }
}

export function updateResourceAdmin(dir: string, id: string, body: ResourceInput) {
  try {
    return coreUpdateResource(dir, id, body)
  } catch (err) {
    mapResourceError(err)
  }
}

export function deleteResourceAdmin(dir: string, id: string, confirm: boolean) {
  try {
    return coreDeleteResource(dir, id, { confirm })
  } catch (err) {
    mapResourceError(err)
  }
}

// --- Controlled Deprecation (WI-053) ----------------------------------------
// The adapter projects Core facts for Admin; lifecycle and dependency rules are never recreated in
// the browser.
function assertDeprecationId(value: string): void {
  if (!value || value.includes('..') || value.includes('/') || value.includes('\\')) {
    throw new CoreError('INVALID_DEPRECATION_ID', 'Invalid Deprecation identifier.')
  }
}

function deprecationPlanProjection(dir: string, planId: string) {
  const plan = coreGetDeprecationPlan(dir, planId)
  if (!plan) throw new CoreError('DEPRECATION_NOT_FOUND', 'This Deprecation Plan does not exist in the current project.')
  const intelligence = planIntelligence(plan)
  const { waves, blocked } = deriveRemovalWaves(plan)
  const waveByTarget = new Map(waves.flatMap((wave, index) => wave.map((id) => [id, index + 1] as const)))
  const targets = plan.targets.map((target) => {
    const environment = environmentSummary(target)
    const relatedWorkItems = discoverKnowledge(dir)
      .filter((artifact) => artifact.isWorkItem)
      .filter((artifact) => parseWorkItemDeprecationTargets(artifact.rawFrontmatter)
        .some((ref) => ref.target === target.id && (!ref.plan || ref.plan === plan.id)))
      .map((artifact) => ({ id: artifact.id, title: artifact.title, lifecycle: artifact.lifecycle ?? 'ready' }))
    const runbooks = discoverKnowledge(dir)
      .filter((artifact) => artifact.type === 'production-runbook')
      .filter((artifact) => artifact.rawFrontmatter.deprecation_plan === plan.id && artifact.rawFrontmatter.deprecation_target === target.id)
      .map((artifact) => coreGetProductionRunbook(dir, artifact.id))
      .filter((runbook): runbook is NonNullable<typeof runbook> => Boolean(runbook))
      .map((runbook) => ({ id: runbook.id, path: runbook.path, approval: runbook.approval }))
    return {
      ...target,
      environment,
      observation: observationStatus(target),
      wave: waveByTarget.get(target.id) ?? null,
      dependents: plan.targets.filter((candidate) => candidate.dependsOnRemoval.includes(target.id)).map((candidate) => candidate.id),
      resource: target.resource ? coreGetResource(dir, target.resource) : null,
      relatedWorkItems,
      runbooks,
    }
  })
  const lifecycleCounts = plan.lifecycleCounts
  return {
    ...plan,
    summary: {
      targets: plan.targetCount,
      softDeprecated: lifecycleCounts['soft-deprecated'] ?? 0,
      devTestRemoved: plan.targets.filter((target) => environmentSummary(target).removedInDevTest).length,
      productionPending: plan.targets.filter((target) => ['production-ready', 'production-changed', 'observing'].includes(String(target.lifecycle))).length,
      completed: lifecycleCounts.completed ?? 0,
    },
    pipeline: lifecycleCounts,
    board: Object.entries(lifecycleCounts).map(([state, count]) => ({ state, count, targets: targets.filter((target) => target.lifecycle === state).map((target) => target.id) })),
    dependency: { waves, blocked },
    targets,
    intelligence,
  }
}

export function getDeprecationsAdmin(dir: string) {
  return { plans: coreGetDeprecationPlans(dir).map((plan) => deprecationPlanProjection(dir, plan.id)) }
}

export function getDeprecationPlanAdmin(dir: string, planId: string) {
  assertDeprecationId(planId)
  return deprecationPlanProjection(dir, planId)
}

/**
 * Create a single Deprecation Plan from Admin (WI-056). Captures a draft INTENT — title + purpose —
 * through the existing Core contract. Admin Server never writes Markdown and never creates targets,
 * runs discovery, or authorizes any removal; the plan starts as a draft with zero targets.
 */
export function createDeprecationAdmin(dir: string, body: { title: string; purpose?: string }) {
  try {
    const result = coreCreatePlan(dir, { title: body.title, purpose: body.purpose })
    return deprecationPlanProjection(dir, result.id)
  } catch (err) {
    if (err instanceof DeprecationWriteError) throw new CoreError(err.code, err.message)
    throw err
  }
}

export function getDeprecationTargetAdmin(dir: string, planId: string, targetId: string) {
  assertDeprecationId(planId); assertDeprecationId(targetId)
  const plan = deprecationPlanProjection(dir, planId)
  const target = plan.targets.find((item) => item.id === targetId)
  if (!target) throw new CoreError('DEPRECATION_TARGET_NOT_FOUND', 'This Deprecation Target does not exist in the selected plan.')
  return { plan: { id: plan.id, title: plan.title }, target, dependency: plan.dependency }
}
