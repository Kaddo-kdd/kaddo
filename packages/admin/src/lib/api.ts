const BASE = '/api/v1/admin'

export type ReportKind = 'impact' | 'drift' | 'savings'
export type ReportData = Record<string, unknown> & {
  generated_at: string
  project: string
  project_context: { state: string; mode: string; repository_structure: string }
}

export class ApiError extends Error {
  code: string
  status: number
  constructor(code: string, message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { credentials: 'include' })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error?.code ?? 'ERROR', body?.error?.message ?? `Request failed: ${res.status}`, res.status)
  }
  return res.json()
}

export async function downloadReport(kind: ReportKind, format: 'markdown' | 'json', scope?: 'all' | 'active'): Promise<void> {
  const params = new URLSearchParams({ format })
  if (scope) params.set('scope', scope)
  const response = await fetch(`${BASE}/reports/${kind}/export?${params}`, { credentials: 'include' })
  if (!response.ok) throw new ApiError('EXPORT_FAILED', `Could not export ${kind} report.`, response.status)
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${kind}-report.${format === 'markdown' ? 'md' : 'json'}`
  link.click()
  URL.revokeObjectURL(url)
}

async function mutateApi<T>(path: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (!res.ok) {
    const errBody = await res.json().catch(() => null)
    throw new ApiError(errBody?.error?.code ?? 'ERROR', errBody?.error?.message ?? `Request failed: ${res.status}`, res.status)
  }
  return res.json()
}

export type ProjectOverview = {
  project: { name: string; state: string; mode: 'standard' | 'poc'; structure: string; language: string; teamSize: string }
  knowledge: { layers: { layer: string; status: string }[]; missing: string[] }
  workItems: {
    total: number
    byState: Record<string, number>
    byType: Record<string, number>
    items: { id: string; title: string; type: string; lifecycle: string; initiative: string }[]
  }
  modules: { modules: { id: string; role: string; path?: string; available: boolean }[] }
  readiness: { overall: string; recommendedNextStep: { label: string; command?: string } }
  route: { type: string; completed: number; total: number; progressPercent: number; steps: { id: string; label: string; status: string }[] }
  findings: { blocking: number; warning: number; fyi: number; items: { level: string; message: string }[] }
  pocReport?: {
    eligible: boolean
    conclusion: 'pending' | 'validated' | 'rejected' | 'inconclusive'
    status: 'missing' | 'current' | 'stale'
    latestReport: { path: string; version: number } | null
    nextPath: string
    sources: { path: string; kind: 'poc' | 'work-item' | 'resource' | 'knowledge' }[]
    changesSinceLatest: string[]
    handoff: string
    reportContent: string | null
  }
}

// WI-118 — module detail (context & architecture).
export type ModuleDoc = { path: string; content: string | null }
export type ModuleDetailView = {
  id: string
  name?: string
  repoPath: string
  role: string
  available: boolean
  status: 'configured' | 'not_configured' | 'invalid'
  mainTechnology?: string
  capabilities: string[]
  code: string[]
  artifacts: string[]
  context: { moduleContext: ModuleDoc; currentState: ModuleDoc; codebase: ModuleDoc }
  warnings: string[]
}

export type KnowledgeArtifactSummary = {
  id: string
  title: string
  layer: string
  path: string
  status: string
  type?: string
}

export type KnowledgeInventoryLayer = {
  id: string
  label: string
  status: string
  artifacts: KnowledgeArtifactSummary[]
}

export type KnowledgeInventory = {
  layers: KnowledgeInventoryLayer[]
}

export type KnowledgeArtifactDetail = {
  id: string
  title: string
  layer: string
  path: string
  status: string
  format: string
  content: string
  type?: string
}

// --- Work Items (VS-098) -----------------------------------------------------

export type WorkItemsSummaryStats = {
  total: number
  active: number
  draft: number
  ready: number
  inProgress: number
  blocked: number
  completed: number
  archived: number
}

export type WorkItemListItem = {
  id: string
  title: string
  type: string
  status: string
  implementationStatus: string | null
  validationStatus: string | null
  releaseStatus: string | null
  affectedModules: string[]
  scopeConfidenceLevel: string | null
  initiative: string | null
  owners: string[]
  contributors: string[]
}

export type WorkItemsList = {
  summary: WorkItemsSummaryStats
  items: WorkItemListItem[]
  modules: string[]
}

export type CoverageEntry = { id: string; status: string; reason?: string }
export type ImpactEntry = { surface: string; status: string; reason?: string; question?: string }
export type AcceptanceCriterion = { text: string; checked: boolean | null }
export type ReleaseGateEntry = { id: string; status: string; reason?: string; requiredFor?: string }
export type CompletionExceptionEntry = { id: string; status: string; reason?: string; category?: string; impact?: string }
export type RepoValidation = { command: string; status: string; reason?: string }
export type RepoMigration = { id: string; environment: string; status: string; reason?: string }
export type EvidenceRepo = {
  module: string
  role: string
  status: string
  changedPaths: string[]
  validations: RepoValidation[]
  migrations: RepoMigration[]
}
export type LinkedDecision = { id: string; title?: string; knowledgeId?: string; knowledgeLayer?: string }
export type LinkedKnowledge = { id: string; title: string; layer: string }

export type WorkItemDetail = WorkItemListItem & {
  summary: string | null
  actor: string | null
  outcome: string | null
  currentBehavior: string | null
  targetBehavior: string | null
  entryPoints: string | null
  endToEndFlow: string | null
  scopeConfidence: { level: string; reasons: string[] } | null
  scopeUnknowns: string[]
  moduleCoverage: CoverageEntry[]
  impactAnalysis: ImpactEntry[]
  acceptanceCriteria: AcceptanceCriterion[]
  implementationEvidence: EvidenceRepo[]
  releaseGates: ReleaseGateEntry[]
  completionExceptions: CompletionExceptionEntry[]
  decisions: LinkedDecision[]
  relatedKnowledge: LinkedKnowledge[]
  affectedSystemEntities: SystemImpactEntity[]
  reviewedSystemEntities: ReviewedSystemEntity[]
  graphRevision: string | null
  graphCoverage: GraphCoverage
  source: {
    type: string; id?: string; inferred: boolean
    provider?: string; integration?: string; url?: string
    imported_at?: string; external_updated_at?: string
  }
  originalSnapshot: ExternalSnapshot | null
  path: string
  /** Canonical Markdown body (verbatim) for the full-definition view (WI-025). */
  markdownBody: string
  /** Project Resources (external systems) this WI relates to, by role (WI-034). */
  resources: { id: string; role: string }[]
  refinement: RefinementStatus
}

export type WorkItemCollaboration = {
  workItemId: string
  responsibility: { owners: string[]; contributors: string[] }
  git: {
    availability: 'available' | 'partial' | 'unavailable'
    repositories: string[]
    observedAuthors: string[]
    linkedCommits: { repository: string; sha: string; author: string; date: string; subject: string; paths: string[]; attribution: 'explicit-reference' | 'branch-associated'; evidence: string }[]
    relatedBranches: { repository: string; name: string; attribution: 'branch-associated'; evidence: string }[]
    unattributedActivityCount: number
    inspectedAt: string | null
    coverage: { maxCommits: number; inspectedCommits: number; note: string }
  }
}

export type ExternalSnapshot = {
  title: string; description?: string; type?: string; status?: string
  labels?: string[]; assignee?: string; created_at?: string; updated_at?: string
}

// System impact on a Work Item (VS-101 / VS-101.1). Persisted by an agent+human, resolved against
// the topology. Carries explainability (why reviewed / graph reason / repository evidence).
export type GraphCoverage = 'unavailable' | 'partial' | 'available'
export type SystemImpactGraphReason = { relationship: string | null; path: string[] }
export type SystemImpactEntity = {
  id: string
  nodeId: string
  label: string
  kind: string
  moduleId: string | null
  reason: string | null
  graphReason: SystemImpactGraphReason | null
  evidenceRefs: string[]
  evidenceSummary: string | null
}
export type ReviewedSystemEntity = SystemImpactEntity & { status: string }

export type WorkItemInput = {
  title: string
  type: string
  summary?: string
  actor?: string
  outcome?: string
  currentBehavior?: string
  targetBehavior?: string
  entryPoints?: string
  endToEndFlow?: string
  scopeConfidence: { level: string; reasons: string[] } | null
  scopeUnknowns: string[]
  affectedModules: string[]
  moduleCoverage: CoverageEntry[]
  impactAnalysis: ImpactEntry[]
  acceptanceCriteria: AcceptanceCriterion[]
  decisions: string[]
  relatedKnowledge: string[]
  owners: string[]
  contributors: string[]
}

export type WorkItemEditModel = WorkItemInput & {
  id: string
  status: string
  revision: string
  path: string
  editable: boolean
  editableReason?: string
}

export type ValidationFinding = { level: 'blocking' | 'warning' | 'fyi'; message: string }
export type ValidationResult = { findings: ValidationFinding[]; canMarkReady: boolean }
export type WorkItemWriteResult = { id: string; path: string; revision: string; status?: string }
export type CollaborationAggregate = { id: string; responsibility: { owners: string[]; contributors: string[] }; workItems: { id: string; owners: string[]; contributors: string[]; linkedCommitCount: number }[]; observedAuthors: string[]; linkedCommits: { repository: string; sha: string; author: string; date: string; subject: string; evidence: string; workItemIds: string[] }[]; unassignedWorkItemIds: string[]; git: WorkItemCollaboration['git'] }

// --- Refinement (VS-099.1) ---------------------------------------------------

export type CaptureQuestion = { id: string; prompt: string; placeholder: string; field: string; required: boolean }
export type WorkItemCaptureDefinition = { types: { value: string; label: string }[]; questions: Record<string, CaptureQuestion[]> }

export type RefinementStatus = {
  status: 'needs-refinement' | 'refined'
  aspects: { outcome: boolean; journey: boolean; modules: boolean; impact: boolean; acceptance: boolean }
}

export type RefinementHandoff = {
  workItemId: string
  title: string
  projectName: string
  refinement: RefinementStatus
  recommendedAgent: string
  recommendedSkill: string
  text: string
}

// --- System Map (VS-100) -----------------------------------------------------

export type SystemDimension = 'system' | 'knowledge' | 'delivery' | 'implementation' | 'unknown'
export type SystemMapNode = {
  id: string
  type: string
  label: string
  dimension: SystemDimension
  status?: string
  path?: string
  workItemRef?: string
  knowledgeRef?: { id: string; layer: string }
  moduleId?: string
  purpose?: string
  implementationRefs?: string[]
  knowledgeRefs?: { id: string; layer: string }[]
  provenance?: string
  evidence?: string[]
}
export type SystemMapRelationship = { id: string; source: string; target: string; type: string; label: string }
export type SystemMapGroup = { id: string; label: string; repositoryId: string; available: boolean }
export type SystemMapProjection = {
  system: { name: string }
  nodes: SystemMapNode[]
  relationships: SystemMapRelationship[]
  groups: SystemMapGroup[]
  metadata: {
    projectName: string; structure: string; nodeCount: number; relationshipCount: number
    coverage: 'good' | 'partial' | 'sparse' | 'empty'; available: boolean
    dimensions: Record<SystemDimension, number>; topologyAvailable: boolean
    topologyStatus: 'unavailable' | 'partial' | 'available'
    semanticEntityCount: number; technicalRelationshipCount: number
    topologyFindings: { level: 'blocking' | 'warning'; message: string }[]
  }
}
export type TopologyEnrichmentHandoff = { projectName: string; recommendedAgent: string; recommendedSkill: string; targetFile: string; text: string }

export type WorkItemFilters = { status?: string; module?: string; query?: string }

// --- Integrations (VS-102 + VS-103) ------------------------------------------
export type IntegrationCapabilities = { workItems: { list: boolean; read: boolean; import: boolean; write?: boolean; statusSync?: boolean; comments?: boolean; webhooks?: boolean } }
export type IntegrationStatusValue = 'configured' | 'available' | 'unavailable' | 'unauthorized' | 'invalid-config' | 'disabled'
export type ConfigFieldSchema = {
  type: 'string' | 'url' | 'password' | 'number' | 'boolean' | 'select' | 'multi-select'
  required: boolean; label: string; description?: string; placeholder?: string
  options?: { value: string; label: string }[]; defaultValue?: unknown
}
export type FilterCapabilities = {
  projects?: { supported: boolean; multiple?: boolean }
  types?: { supported: boolean; multiple?: boolean }
  statuses?: { supported: boolean; multiple?: boolean }
  labels?: { supported: boolean; multiple?: boolean }
  assignees?: { supported: boolean; multiple?: boolean }
  updatedAfter?: { supported: boolean }
  search?: { supported: boolean }
  providerQuery?: { supported: boolean; label?: string }
}
export type ExternalWorkItemFilters = {
  projects?: string[]; types?: string[]; statuses?: string[]; labels?: string[]; assignees?: string[]
  updatedAfter?: string; search?: string; providerQuery?: string
}
export type AdapterTypeInfo = {
  id: string; displayName: string; description?: string; icon?: string
  configSchema: Record<string, ConfigFieldSchema>; secretSchema: Record<string, ConfigFieldSchema>
  filterCapabilities?: FilterCapabilities
  capabilities: IntegrationCapabilities
}
export type IntegrationSummary = {
  id: string
  adapter: string
  enabled: boolean
  status: IntegrationStatusValue
  displayName: string
  capabilities: IntegrationCapabilities | null
  metadata: { id: string; displayName: string; icon?: string; configSchema?: Record<string, ConfigFieldSchema>; secretSchema?: Record<string, ConfigFieldSchema>; filterCapabilities?: FilterCapabilities } | null
  credentialRefs: string[]
  secretRefs: string[]
  secretStatus: Record<string, boolean>
  filters?: ExternalWorkItemFilters
  findings: { level: 'blocking' | 'warning'; message: string }[]
}
export type IntegrationStatusResult = { id: string; status: IntegrationStatusValue; connection: unknown; missingCredentials: string[]; message?: string }
export type ExternalWorkItem = {
  externalId: string; provider: string; title: string; description?: string; type?: string; status?: string; url?: string
  labels?: string[]; assignees?: { id?: string; name?: string; email?: string; url?: string }[]; createdAt?: string; updatedAt?: string
}
export type ExternalWorkItemPage = { items: ExternalWorkItem[]; hasMore: boolean; nextCursor?: string }
export type ImportPreview = {
  source: { provider: string; integration: string; externalId: string; url?: string; identityKey: string; displayKey: string }
  capturedIntent: string; description?: string; externalType?: string; externalStatus?: string; kaddoStatus: 'draft'; kaddoType: string | null; writes: false
}
export type ImportPreviewResult = { preview: ImportPreview; duplicate: { workItemId: string; title: string } | null }
export type ImportResult = { workItemId: string; created: boolean; duplicateOf?: string; path?: string }

// --- Discovery (VS-104 + VS-105) ---------------------------------------------
export type DiscoveryItemImportState = { imported: true; workItemId: string; title: string } | { imported: false }
export type EnrichedExternalWorkItem = ExternalWorkItem & { importState: DiscoveryItemImportState }
export type DiscoveryIntegrationResult = {
  integrationId: string; adapter: string; displayName: string; icon?: string
  items: EnrichedExternalWorkItem[]; hasMore: boolean; nextCursor?: string; error?: string
}
export type DiscoveryResult = { results: DiscoveryIntegrationResult[]; totalItems: number }

function toQuery(filters: WorkItemFilters): string {
  const params = new URLSearchParams()
  if (filters.status && filters.status !== 'all') params.set('status', filters.status)
  if (filters.module && filters.module !== 'all') params.set('module', filters.module)
  if (filters.query && filters.query.trim()) params.set('query', filters.query.trim())
  const s = params.toString()
  return s ? `?${s}` : ''
}

export type InitiativePlanning = { totalCandidates: number; materialized: number; remaining: number }
export type InitiativeDelivery = { total: number; byState: Record<string, number> }

export type InitiativeListItem = {
  id: string
  title: string
  status: string
  horizon: string | null
  priority: string | null
  planning: InitiativePlanning
  delivery: InitiativeDelivery
}

export type InitiativeCandidate = {
  id: string
  title: string
  type?: string
  suggestedKnowledgeLevel?: string
  expectedValue?: string
  notes?: string
  materializedAs: string | null
}

// Evidence-based Initiative completion (WI-079). `completion` on the detail is this shape.
export type InitiativeCompletionEvaluation = {
  id: string
  kind: 'initiative'
  status: string
  readiness: 'READY_TO_COMPLETE' | 'READY_WITH_EXCEPTIONS' | 'NEEDS_WORK' | 'BLOCKED'
  ready: boolean
  reasons: string[]
  blockers: string[]
  warnings: string[]
  outcome: OutcomeVerification
  delivery: { total: number; completed: number; incomplete: number }
  pendingCandidates: string[]
  provenanceIssues: string[]
  exceptions: { id: string; criterion?: string; status: string; reason?: string }[]
}

export type MaterializeCandidateResult = {
  workItemId: string
  fileName: string | null
  alreadyMaterialized: boolean
}

export type InitiativeExternalLink = {
  integration: string
  externalId: string
  externalType?: string
  url?: string
  externalStatus?: string
}

export type InitiativeFinding = {
  code: string
  severity: 'info' | 'warning' | 'blocking'
  message: string
  items?: string[]
}

export type InitiativeDetail = {
  id: string
  title: string
  status: string
  horizon: string | null
  priority: string | null
  knowledgeLevel: string | null
  domains: string[]
  relatedCapabilities: string[]
  source: string | null
  sourceId: string | null
  externalLinks: InitiativeExternalLink[]
  candidates: InitiativeCandidate[]
  progress: { initiative: string; status: string; planning: InitiativePlanning; delivery: InitiativeDelivery }
  workItems: { id: string; title: string; status: string }[]
  analysis: { findings: InitiativeFinding[]; suggestedCandidates: InitiativeCandidate[]; successCriteria: { text: string; checked: boolean | null }[] }
  completion: InitiativeCompletionEvaluation
  epic: string | null
  owners: string[]
  contributors: string[]
  body: string
  revision: string
}

// Project Resources (WI-039)
export type ResourceAccessInterface = {
  type: string; tool: string | null; provider: string | null; purpose: string | null
  operations: string[]; environments: string[]; constraints: string | null
}
export type ResourceScope = { type: string; module: string | null }
export type ResourceSummary = {
  id: string; title: string; resourceType: string | null; provider: string | null
  environments: string[]; scope: ResourceScope | null; modules: string[]; path: string
}
export type ResourceReference = { kind: string; id: string; role: string; path: string }
export type ResourceConnectionProfile = {
  environment: string | null; interface: string | null; coordinates: { key: string; value: string }[]
}
export type ResourceDetail = ResourceSummary & {
  purpose: string | null; interfaces: ResourceAccessInterface[]
  boundaries: Record<string, string[]>; authRefs: string[]; authMode: string | null
  connectionProfiles: ResourceConnectionProfile[]
  markdownBody: string; references: ResourceReference[]
}
export type ResourceConnectionProfileInput = {
  environment?: string; interface?: string; coordinates?: { key: string; value: string }[]
}
export type ResourceInput = {
  title?: string; resourceType?: string; provider?: string; environments?: string[]
  scope?: { type: string; module?: string | null }; modules?: string[]; purpose?: string
  accessInterfaces?: { type: string; tool?: string; provider?: string; purpose?: string; operations?: string[]; environments?: string[]; constraints?: string }[]
  connectionProfiles?: ResourceConnectionProfileInput[]
  authentication?: { mode?: string; refs?: string[] }
}

export type DeprecationTarget = {
  id: string; type: string; title: string | null; locator: string | null; lifecycle: string
  environments: Record<string, string>; dependsOnRemoval: string[]; module: string | null
  assessment: { unusedConfidence: string | null; blastRadius: string | null; reversibility: string | null }
  usageEvidence: Record<string, { status: string; quality: string; detail: string | null }>
  softDeprecation: { strategy: string | null; mechanism: string | null; startedAt: string | null; observationWindowDays: number | null; exitCriteria: { description: string; met: boolean }[] } | null
  environment: { perEnvironment: Record<string, string>; removedInDevTest: boolean; productionActive: boolean }
  observation: { declared: boolean; windowElapsed: boolean; windowEndsAt: string | null; criteriaTotal: number; criteriaMet: number; allCriteriaMet: boolean; eligibleForRemovalReview: boolean; reasons: string[] }
  wave: number | null; dependents: string[]; resource: { id: string; title: string } | null
  relatedWorkItems: { id: string; title: string; lifecycle: string }[]
  runbooks: { id: string; path: string; approval: { status: string } }[]
}
export type DeprecationPlan = {
  id: string; title: string; status: string | null; purpose: string | null; targetCount: number
  summary: { targets: number; softDeprecated: number; devTestRemoved: number; productionPending: number; completed: number }
  pipeline: Record<string, number>; board: { state: string; count: number; targets: string[] }[]
  dependency: { waves: string[][]; blocked: { target: string; reason: string }[] }
  targets: DeprecationTarget[]
}

export type AuditRunSummary = { id: string; createdAt: string; status: 'completed' | 'partial' | 'failed'; total: number; confirmed: number; inferences: number }
export type AuditScopeView = { kind: 'project' } | { kind: 'module'; modules: string[] } | { kind: 'paths'; paths: string[] }
export type AuditFindingReferences = { adrs?: string[]; capabilities?: string[]; workItems?: string[] }
export type AuditFindingCorrelation = {
  owners: { domain: string; owners: string[] }[]
  risks: string[]
  matchStrength: 'exact' | 'module' | 'domain' | 'none'
  notes: string[]
  confirmedWorkItems?: string[]
}
export type AuditPlanAction = {
  findingId: string; title: string; severity: string; confidence: string
  evidence: string; recommendation: string
  confirmedWorkItems: string[]; suggestedWorkItems: string[]
  action: 'already-linked' | 'review'
}
export type AuditPlanPreview = {
  auditId: string; status: 'completed' | 'partial' | 'failed'
  coverage: { complete: boolean; evaluated: string[]; notEvaluated: string[] }
  actions: AuditPlanAction[]
}
// WI-115 (AUD-AI-C9) — read-only consultative surfaces (C6/C7/C8) mirrored from CLI/MCP.
export type AuditConsultativeReport = { auditId: string; status: 'completed' | 'partial' | 'failed'; report: string }
export type RemediationRecommendation = {
  findingId: string; title: string; type: 'implementation' | 'investigation'
  priority: 'P1' | 'P2' | 'P3' | 'P4' | 'P5'; priorityRationale: string
  severity: string; confidence: string; category: string
  impact: string; riskOfNotActing: string; effort: string; effortEstimated: boolean
  recommendation: string; evidence: string; provenance: string
  confirmedWorkItems: string[]; suggestedWorkItems: string[]
}
export type RemediationRecommendations = {
  auditId: string; status: 'completed' | 'partial' | 'failed'
  coverage: { complete: boolean; evaluated: string[]; notEvaluated: string[] }
  recommendations: RemediationRecommendation[]
}
export type ProposedWorkItemCandidate = {
  title: string; type: string; suggestedKnowledgeLevel: string; expectedValue: string
  notes: string; sourceSignals: string[]; dependencies: string[]
}
export type PlanningProposalEntry = {
  findingId: string; disposition: 'already-linked' | 'link-existing' | 'new-candidate'
  title: string; type: 'implementation' | 'investigation'; priority: string
  severity: string; confidence: string; category: string; evidence: string; provenance: string
  confirmedWorkItems: string[]; suggestedWorkItems: string[]
  candidate?: ProposedWorkItemCandidate
  targetInitiative: string | null; targetEpic: string | null; handoff: string[]
}
export type PlanningProposal = {
  auditId: string; status: 'completed' | 'partial' | 'failed'
  coverage: { complete: boolean; evaluated: string[]; notEvaluated: string[] }
  targetInitiative: string | null; targetEpic: string | null; entries: PlanningProposalEntry[]
}
export type AuditLinkInput = { runId: string; findingId: string; workItemId: string; expectedRevision: string; confirmed: true }
export type AuditLinkResult = { revision: string; path: string; changed: boolean }
export type AuditComparisonClassification = 'new' | 'persistent' | 'resolved' | 'unverifiable'
export type AuditComparisonEntry = {
  id: string; classification: AuditComparisonClassification
  before?: AuditFindingView; after?: AuditFindingView; changes?: string[]; reason?: string
}
export type AuditComparison = { beforeId: string; afterId: string; warnings: string[]; entries: AuditComparisonEntry[] }
export type AuditFindingView = {
  id: string; category: string; title: string; severity: string; confidence: string
  location?: { file?: string; line?: number }; evidence: string; provenance: string; recommendation: string; status: string
  references?: AuditFindingReferences
  correlation?: AuditFindingCorrelation
}
export type AuditFindingFilters = {
  severity?: string; confidence?: string; category?: string; status?: string; module?: string; pathPrefix?: string
}
export type AuditRunView = {
  id: string; createdAt: string; commit?: string; scope: AuditScopeView; status: 'completed' | 'partial' | 'failed'
  coverage: { complete: boolean; evaluated: string[]; notEvaluated: string[] }
  tools: { name: string; version?: string; status: string }[]
  findings: AuditFindingView[]
}
export type AuditDetail = { run: AuditRunView; findings: AuditFindingView[] }

export const api = {
  initSession: () => fetchApi<{ status: string }>('/session'),
  listAudits: () => fetchApi<AuditRunSummary[]>('/audits'),
  getAudit: (id: string, filters?: AuditFindingFilters) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(filters ?? {})) if (v) params.set(k, v)
    const qs = params.toString()
    return fetchApi<AuditDetail>(`/audits/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`)
  },
  getAuditPlan: (id: string) => fetchApi<AuditPlanPreview>(`/audits/${encodeURIComponent(id)}/plan`),
  getAuditConsultative: (id: string) => fetchApi<AuditConsultativeReport>(`/audits/${encodeURIComponent(id)}/consultative`),
  getAuditRecommendations: (id: string) => fetchApi<RemediationRecommendations>(`/audits/${encodeURIComponent(id)}/recommendations`),
  getAuditProposal: (id: string, target?: { initiative?: string; epic?: string }) => {
    const params = new URLSearchParams()
    if (target?.initiative) params.set('initiative', target.initiative)
    if (target?.epic) params.set('epic', target.epic)
    const qs = params.toString()
    return fetchApi<PlanningProposal>(`/audits/${encodeURIComponent(id)}/proposal${qs ? `?${qs}` : ''}`)
  },
  getAuditComparison: (before: string, after: string) =>
    fetchApi<AuditComparison>(`/audit-comparison?before=${encodeURIComponent(before)}&after=${encodeURIComponent(after)}`),
  linkAuditFinding: (input: AuditLinkInput) => mutateApi<AuditLinkResult>('/audit-links', 'POST', input),
  getOverview: () => fetchApi<ProjectOverview>('/overview'),
  getProject: () => fetchApi<ProjectOverview['project']>('/project'),
  updateProjectMode: (mode: 'standard' | 'poc') => mutateApi<ProjectOverview['project']>('/project/mode', 'PUT', { mode }),
  getKnowledge: () => fetchApi<ProjectOverview['knowledge']>('/knowledge'),
  getModules: () => fetchApi<ProjectOverview['modules']>('/modules'),
  getModule: (id: string) => fetchApi<ModuleDetailView>(`/modules/${encodeURIComponent(id)}`),
  getReadiness: () => fetchApi<ProjectOverview['readiness']>('/readiness'),
  getRoute: () => fetchApi<ProjectOverview['route']>('/route'),
  getFindings: () => fetchApi<ProjectOverview['findings']>('/findings'),
  getReport: (kind: ReportKind, scope?: 'all' | 'active') =>
    fetchApi<ReportData>(`/reports/${kind}${scope ? `?scope=${scope}` : ''}`),
  getSystemMap: () => fetchApi<SystemMapProjection>('/system'),
  getTopologyHandoff: () => fetchApi<TopologyEnrichmentHandoff>('/system/topology-handoff'),
  getKnowledgeInventory: () => fetchApi<KnowledgeInventory>('/knowledge/inventory'),
  getKnowledgeArtifact: (artifactId: string) => fetchApi<KnowledgeArtifactDetail>(`/knowledge/artifact/${encodeURIComponent(artifactId)}`),
  getWorkItemsList: (filters: WorkItemFilters = {}) => fetchApi<WorkItemsList>(`/work-items${toQuery(filters)}`),
  getWorkItem: (workItemId: string) => fetchApi<WorkItemDetail>(`/work-items/${encodeURIComponent(workItemId)}`),
  getWorkItemCollaboration: (workItemId: string) => fetchApi<WorkItemCollaboration>(`/work-items/${encodeURIComponent(workItemId)}/collaboration`),
  getWorkItemsCollaborationIndex: () => fetchApi<WorkItemCollaboration[]>('/work-items/collaboration-index'),
  getInitiativeCollaboration: (id: string) => fetchApi<CollaborationAggregate>(`/initiatives/${encodeURIComponent(id)}/collaboration`),
  getEpicCollaboration: (id: string) => fetchApi<CollaborationAggregate>(`/planning/epics/${encodeURIComponent(id)}/collaboration`),
  getPlanCollaboration: (id: string) => fetchApi<CollaborationAggregate>(`/planning/plans/${encodeURIComponent(id)}/collaboration`),
  updateWorkItemAssignments: (workItemId: string, body: { owners: string[]; contributors: string[]; expectedRevision: string }) =>
    mutateApi<WorkItemWriteResult>(`/work-items/${encodeURIComponent(workItemId)}/assignments`, 'PUT', body),
  // Initiatives (WI-022)
  getInitiatives: () => fetchApi<{ initiatives: InitiativeListItem[] }>('/initiatives'),
  getInitiative: (initiativeId: string) => fetchApi<InitiativeDetail>(`/initiatives/${encodeURIComponent(initiativeId)}`),
  createInitiative: (body: { title: string; domains?: string[]; horizon?: string; priority?: string }) =>
    mutateApi<{ id: string }>('/initiatives', 'POST', body),
  updateInitiative: (initiativeId: string, body: { status?: string; title?: string; horizon?: string; priority?: string; domains?: string[]; owners?: string[]; contributors?: string[]; sections?: Record<string, string>; expectedRevision?: string }) =>
    mutateApi<{ id: string; status: string }>(`/initiatives/${encodeURIComponent(initiativeId)}`, 'PUT', body),
  // Initiative candidate management + evidence-based completion (WI-079)
  addInitiativeCandidate: (initiativeId: string, body: { title: string; type?: string; suggestedKnowledgeLevel?: string; expectedValue?: string; notes?: string }) =>
    mutateApi<{ candidates: InitiativeCandidate[] }>(`/initiatives/${encodeURIComponent(initiativeId)}/candidates`, 'POST', body),
  updateInitiativeCandidate: (initiativeId: string, candidateId: string, body: { title?: string; type?: string; suggestedKnowledgeLevel?: string; expectedValue?: string; notes?: string }) =>
    mutateApi<{ candidates: InitiativeCandidate[] }>(`/initiatives/${encodeURIComponent(initiativeId)}/candidates/${encodeURIComponent(candidateId)}`, 'PUT', body),
  removeInitiativeCandidate: (initiativeId: string, candidateId: string, reason: string) =>
    mutateApi<{ candidates: InitiativeCandidate[] }>(`/initiatives/${encodeURIComponent(initiativeId)}/candidates/${encodeURIComponent(candidateId)}`, 'DELETE', { reason }),
  materializeInitiativeCandidate: (initiativeId: string, candidateId: string) =>
    mutateApi<MaterializeCandidateResult>(`/initiatives/${encodeURIComponent(initiativeId)}/candidates/${encodeURIComponent(candidateId)}/materialize`, 'POST'),
  getInitiativeCompletion: (initiativeId: string) =>
    fetchApi<InitiativeCompletionEvaluation>(`/initiatives/${encodeURIComponent(initiativeId)}/completion`),
  recordInitiativeEvidence: (initiativeId: string, body: { criterion: string; status: EvidenceStatus; evidence?: string; reference?: string; method?: 'automated' | 'manual'; verifiedBy?: string }) =>
    mutateApi<{ completion: InitiativeCompletionEvaluation }>(`/initiatives/${encodeURIComponent(initiativeId)}/evidence`, 'POST', body),
  completeInitiative: (initiativeId: string, body: { decidedBy?: string; notes?: string }) =>
    mutateApi<{ id: string; status: string; completion: InitiativeCompletionEvaluation }>(`/initiatives/${encodeURIComponent(initiativeId)}/complete`, 'POST', body),
  // Project Resources (WI-039)
  getResources: () => fetchApi<{ resources: ResourceSummary[] }>('/resources'),
  getResource: (id: string) => fetchApi<ResourceDetail>(`/resources/${encodeURIComponent(id)}`),
  createResource: (body: ResourceInput) => mutateApi<{ id: string; path: string }>('/resources', 'POST', body),
  updateResource: (id: string, body: ResourceInput) => mutateApi<{ id: string; path: string }>(`/resources/${encodeURIComponent(id)}`, 'PUT', body),
  deleteResource: (id: string, confirm: boolean) => mutateApi<{ deleted: boolean; path?: string; preview?: { id: string; references: ResourceReference[] } }>(`/resources/${encodeURIComponent(id)}?confirm=${confirm}`, 'DELETE'),
  getDeprecations: () => fetchApi<{ plans: DeprecationPlan[] }>('/deprecations'),
  // Capture a single deprecation intent (WI-056): records a draft, never authorizes removal.
  createDeprecation: (body: { title: string; purpose?: string }) => mutateApi<DeprecationPlan>('/deprecations', 'POST', body),
  getDeprecation: (id: string) => fetchApi<DeprecationPlan>(`/deprecations/${encodeURIComponent(id)}`),
  getDeprecationTarget: (planId: string, targetId: string) => fetchApi<{ plan: { id: string; title: string }; target: DeprecationTarget }>(`/deprecations/${encodeURIComponent(planId)}/targets/${encodeURIComponent(targetId)}`),
  // Writes (VS-099)
  getCaptureDefinition: () => fetchApi<WorkItemCaptureDefinition>('/work-items-capture'),
  createWorkItem: (intent: string, type: string, answers?: Record<string, string>) => mutateApi<WorkItemWriteResult>('/work-items', 'POST', { intent, type, ...(answers ? { answers } : {}) }),
  getWorkItemEdit: (workItemId: string) => fetchApi<WorkItemEditModel>(`/work-items/${encodeURIComponent(workItemId)}/edit`),
  updateWorkItem: (workItemId: string, model: WorkItemInput, expectedRevision: string) =>
    mutateApi<WorkItemWriteResult>(`/work-items/${encodeURIComponent(workItemId)}`, 'PUT', { model, expectedRevision }),
  validateWorkItem: (workItemId: string) => mutateApi<ValidationResult>(`/work-items/${encodeURIComponent(workItemId)}/validate`, 'POST'),
  transitionReady: (workItemId: string, expectedRevision: string) =>
    mutateApi<WorkItemWriteResult>(`/work-items/${encodeURIComponent(workItemId)}/transitions/ready`, 'POST', { expectedRevision }),
  transitionDraft: (workItemId: string, expectedRevision: string) =>
    mutateApi<WorkItemWriteResult>(`/work-items/${encodeURIComponent(workItemId)}/transitions/draft`, 'POST', { expectedRevision }),
  // Refinement handoff (VS-099.1) — read-only; refinement happens externally.
  getRefinementHandoff: (workItemId: string) =>
    fetchApi<RefinementHandoff>(`/work-items/${encodeURIComponent(workItemId)}/refinement-handoff`),
  // Integrations (VS-102 + VS-103)
  getIntegrations: () => fetchApi<IntegrationSummary[]>('/integrations'),
  getIntegrationTypes: () => fetchApi<AdapterTypeInfo[]>('/integrations/types'),
  getIntegrationDetail: (id: string) => fetchApi<IntegrationSummary>(`/integrations/${encodeURIComponent(id)}`),
  getIntegrationSecretStatus: (id: string) => fetchApi<Record<string, boolean>>(`/integrations/${encodeURIComponent(id)}/secrets`),
  getIntegrationStatus: (id: string) => fetchApi<IntegrationStatusResult>(`/integrations/${encodeURIComponent(id)}/status`),
  createIntegration: (body: { id: string; adapter: string; enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> }) =>
    mutateApi<IntegrationSummary>('/integrations', 'POST', body),
  updateIntegration: (id: string, body: { enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> }) =>
    mutateApi<IntegrationSummary>(`/integrations/${encodeURIComponent(id)}`, 'PUT', body),
  deleteIntegration: (id: string) =>
    mutateApi<{ ok: boolean }>(`/integrations/${encodeURIComponent(id)}`, 'DELETE'),
  enableIntegration: (id: string) =>
    mutateApi<IntegrationSummary>(`/integrations/${encodeURIComponent(id)}/enable`, 'POST'),
  disableIntegration: (id: string) =>
    mutateApi<IntegrationSummary>(`/integrations/${encodeURIComponent(id)}/disable`, 'POST'),
  setIntegrationSecret: (id: string, name: string, value: string) =>
    mutateApi<{ ok: boolean }>(`/integrations/${encodeURIComponent(id)}/secrets/${encodeURIComponent(name)}`, 'POST', { value }),
  removeIntegrationSecret: (id: string, name: string) =>
    mutateApi<{ ok: boolean }>(`/integrations/${encodeURIComponent(id)}/secrets/${encodeURIComponent(name)}`, 'DELETE'),
  getExternalWorkItems: (id: string, opts: { cursor?: string; pageSize?: number; filters?: ExternalWorkItemFilters } = {}) => {
    const p = new URLSearchParams()
    if (opts.cursor) p.set('cursor', opts.cursor)
    if (opts.pageSize) p.set('pageSize', String(opts.pageSize))
    if (opts.filters?.projects?.length) p.set('projects', opts.filters.projects.join(','))
    if (opts.filters?.statuses?.length) p.set('statuses', opts.filters.statuses.join(','))
    if (opts.filters?.types?.length) p.set('types', opts.filters.types.join(','))
    if (opts.filters?.labels?.length) p.set('labels', opts.filters.labels.join(','))
    if (opts.filters?.assignees?.length) p.set('assignees', opts.filters.assignees.join(','))
    if (opts.filters?.search) p.set('search', opts.filters.search)
    const q = p.toString()
    return fetchApi<ExternalWorkItemPage>(`/integrations/${encodeURIComponent(id)}/work-items${q ? `?${q}` : ''}`)
  },
  getExternalWorkItem: (id: string, externalId: string) =>
    fetchApi<ExternalWorkItem>(`/integrations/${encodeURIComponent(id)}/work-items/${encodeURIComponent(externalId)}`),
  getImportPreview: (id: string, externalId: string, type?: string) =>
    fetchApi<ImportPreviewResult>(`/integrations/${encodeURIComponent(id)}/work-items/${encodeURIComponent(externalId)}/import-preview${type ? `?type=${encodeURIComponent(type)}` : ''}`),
  importExternalWorkItem: (id: string, externalId: string, type: string) =>
    mutateApi<ImportResult>(`/integrations/${encodeURIComponent(id)}/work-items/${encodeURIComponent(externalId)}/import`, 'POST', { type }),
  // VS-104: Discovery + filter management
  discoverExternalWorkItems: (opts: { filters?: ExternalWorkItemFilters; pageSize?: number; integrationIds?: string[]; cursors?: Record<string, string> } = {}) => {
    const p = new URLSearchParams()
    if (opts.filters?.projects?.length) p.set('projects', opts.filters.projects.join(','))
    if (opts.filters?.statuses?.length) p.set('statuses', opts.filters.statuses.join(','))
    if (opts.filters?.types?.length) p.set('types', opts.filters.types.join(','))
    if (opts.filters?.labels?.length) p.set('labels', opts.filters.labels.join(','))
    if (opts.filters?.assignees?.length) p.set('assignees', opts.filters.assignees.join(','))
    if (opts.filters?.search) p.set('search', opts.filters.search)
    if (opts.pageSize) p.set('pageSize', String(opts.pageSize))
    if (opts.integrationIds?.length) p.set('integrationIds', opts.integrationIds.join(','))
    if (opts.cursors && Object.keys(opts.cursors).length) p.set('cursors', JSON.stringify(opts.cursors))
    const q = p.toString()
    return fetchApi<DiscoveryResult>(`/integrations/discover${q ? `?${q}` : ''}`)
  },
  getIntegrationFilters: (id: string) =>
    fetchApi<ExternalWorkItemFilters>(`/integrations/${encodeURIComponent(id)}/filters`),
  updateIntegrationFilters: (id: string, filters: ExternalWorkItemFilters) =>
    mutateApi<IntegrationSummary>(`/integrations/${encodeURIComponent(id)}/filters`, 'PUT', filters),
}

// --- Knowledge Consolidation Explorer (WI-073) ---
export type ConsolidationCategory =
  | 'knowledge_redundancy'
  | 'unincorporated_learning'
  | 'knowledge_fragmentation'
  | 'relationship_opportunity'
  | 'potentially_outdated'
  | 'knowledge_organization'

export type ConsolidationClassification = 'observed' | 'derived' | 'suggested' | 'unknown'
export type ConsolidationConfidence = 'verified' | 'requires-review' | 'insufficient-evidence'

export type ConsolidationOpportunity = {
  id: string
  category: ConsolidationCategory
  classification: ConsolidationClassification
  confidence: ConsolidationConfidence
  title: string
  source_artifacts: string[]
  target_artifacts: string[]
  evidence: string[]
  rationale: string
  possible_impact: string
  suggested_action: string
  requires_semantic_review: boolean
}

export type ConsolidationPlan = {
  generated_at: string
  scope: string
  project_context: { state: string; mode: string; repository_structure: string }
  coverage: {
    scope: string
    layers_evaluated: string[]
    artifacts_evaluated: number
    work_items_evaluated: number
    excluded_sources: string[]
  }
  source_files: { path: string; hash: string }[]
  opportunities: ConsolidationOpportunity[]
  summary: {
    total: number
    by_category: Record<ConsolidationCategory, number>
    requires_semantic_review: number
  }
}

export type ConsolidationScope =
  | { kind: 'all' }
  | { kind: 'layer'; layer: 'Business' | 'Product' | 'Tech' | 'Delivery' }
  | { kind: 'module'; module: string }

export type ConsolidationAvailability = 'not-generated' | 'current' | 'stale' | 'unavailable'

export type ConsolidationPlanResponse = {
  availability: ConsolidationAvailability
  plan: ConsolidationPlan | null
  staleness: { stale: boolean; changed: string[]; removed: string[] } | null
  reason?: string
}

export const CONSOLIDATION_CATEGORY_ORDER: ConsolidationCategory[] = [
  'knowledge_redundancy',
  'unincorporated_learning',
  'knowledge_fragmentation',
  'relationship_opportunity',
  'potentially_outdated',
  'knowledge_organization',
]

export async function getConsolidationPlan(): Promise<ConsolidationPlanResponse> {
  return fetchApi<ConsolidationPlanResponse>('/consolidation/plan')
}

export async function generateConsolidationPlan(scope: ConsolidationScope): Promise<ConsolidationPlanResponse> {
  return mutateApi<ConsolidationPlanResponse>('/consolidation/generate', 'POST', { scope })
}

export async function downloadConsolidation(format: 'markdown' | 'json'): Promise<void> {
  const response = await fetch(`${BASE}/consolidation/export?format=${format}`, { credentials: 'include' })
  if (!response.ok) throw new ApiError('EXPORT_FAILED', 'Could not export the consolidation plan.', response.status)
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `consolidation-plan.${format === 'markdown' ? 'md' : 'json'}`
  link.click()
  URL.revokeObjectURL(url)
}

// --- Delivery Planning Explorer (WI-074) ---
export type PlanningDelivery = { total: number; byState: Record<string, number>; blocked: number; completed: number }
export type PlanningFinding = { level: 'error' | 'warning'; kind: string; subject: string; message: string }
export type PlanSummary = { id: string; title: string; status: string; milestones: number; epics: number; delivery: PlanningDelivery }
export type EpicSummary = { id: string; title: string; status: string; plan: string | null; milestone: string | null; delivery: PlanningDelivery }
export type InitiativeInPlanning = {
  id: string; title: string; status: string; epic: string | null
  owners: string[]; contributors: string[]
  planning: { totalCandidates: number; materialized: number; remaining: number }
  delivery: PlanningDelivery
  hasWorkItems: boolean
}
export type PlanningTotals = { plans: number; epics: number; initiatives: number; workItems: number; independentWorkItems: number; blockedWorkItems: number; independentBlockedWorkItems: number; epicsWithPendingDependencies: number; unassignedInitiatives: number }
export type PlanningOverview = { plans: PlanSummary[]; epics: EpicSummary[]; initiatives: InitiativeInPlanning[]; findings: PlanningFinding[]; totals: PlanningTotals }
export type Milestone = { id: string; title: string; exitCriteria: string[]; unreadableExitCriteria: number }
export type PlanningProgress = {
  planning: { initiatives: number; candidates: number; materialized: number; remaining: number }
  delivery: PlanningDelivery
  readiness: { successCriteria: number; blockingDependencies: string[]; committedWorkComplete: boolean; meetsCompletionPreconditions: boolean; humanApprovalRequired: boolean }
}
export type CompletionDecision = { readiness: string; decided_at: string; decided_by?: string; note?: string; reasons?: string[] }
export type PlanDetail = {
  id: string; title: string; status: string; objective: string | null
  milestones: Milestone[]; dependsOn: string[]; successCriteria: string[]; unreadableCriteria: number; risks: string[]; references: string[]; body: string
  revision: string
  completionDecision: CompletionDecision | null
  progress: PlanningProgress & { epics: { total: number; byStatus: Record<string, number> } }
  epics: { id: string; title: string; status: string; milestone: string | null; delivery: PlanningDelivery; blocked: string[] }[]
  findings: PlanningFinding[]
}
// WI-089 — deterministic Epic next-step recommendation (Initiative-first), shared by CLI/MCP/Admin.
export type EpicRecommendationAction = { id: string; label: string; command?: string; agent?: string; skill?: string; reason: string }
export type EpicRecommendation = {
  epicId: string
  scenario: 'completed' | 'active-work' | 'new-no-work' | 'direct-work-items' | 'initiative-no-candidates' | 'candidates-pending'
  recommendationId: string
  primary: { action: string; reason: string; target: string; command?: string; mcpAction?: string; agent?: string }
  alternatives: EpicRecommendationAction[]
  state: {
    status: string; successCriteria: number; initiatives: number; candidates: number
    materializedCandidates: number; pendingCandidates: number; workItems: number; inProgress: number; blocked: number; completed: number
  }
}
export type EpicDetail = {
  id: string; title: string; status: string; outcome: string | null; plan: string | null; milestone: string | null
  dependsOn: string[]; successCriteria: string[]; unreadableCriteria: number; relatedCapabilities: string[]; decisions: string[]; body: string
  revision: string
  completionDecision: CompletionDecision | null
  recommendation: EpicRecommendation
  progress: PlanningProgress
  initiatives: { id: string; title: string; status: string; owners: string[]; contributors: string[] }[]
  workItems: { id: string; title: string; status: string }[]
  findings: PlanningFinding[]
}

// --- Evidence-based lifecycle & completion (WI-078) -------------------------
export type EvidenceStatus = 'passed' | 'failed' | 'not-verified' | 'manual-review-required'
export type CriterionVerification = {
  criterion: string; status: EvidenceStatus; evidence?: string; reference?: string
  method?: 'automated' | 'manual'; verifiedAt?: string; verifiedBy?: string; waived?: boolean; ambiguous?: boolean
}
export type OutcomeVerification = {
  total: number; passed: number; failed: number; notVerified: number; manualReview: number; ambiguous: number
  criteria: CriterionVerification[]; stale: { criterion: string }[]
}
export type MilestoneVerification = { id: string; title: string; outcome: OutcomeVerification }
export type EntityEvaluation = {
  id: string; kind: 'plan' | 'epic'; status: string
  readiness: 'READY_TO_COMPLETE' | 'READY_WITH_EXCEPTIONS' | 'NEEDS_WORK' | 'BLOCKED'
  reasons: string[]; blockers: string[]; warnings: string[]
  outcome: OutcomeVerification
  delivery: { total: number; completed: number; blocked: number }
  blockingDependencies: string[]
  milestones?: MilestoneVerification[]
  epics?: { id: string; status: string }[]
  exceptions: { id: string; criterion?: string; status: string; reason?: string }[]
}
export type EvidenceInput = {
  criterion: string; status: EvidenceStatus; evidence?: string; reference?: string
  method?: 'automated' | 'manual'; verifiedBy?: string; milestone?: string; expectedRevision?: string
}

export async function getPlanningOverview(): Promise<PlanningOverview> {
  return fetchApi<PlanningOverview>('/planning')
}

// --- Planning Progress & Execution Insights (WI-081) — read-only projection ---
export type InsightArtifactKind = 'plan' | 'epic' | 'initiative' | 'work-item'
export type AttentionType = 'dependency' | 'incomplete-delivery' | 'pending-candidates' | 'unverified-outcome' | 'provenance' | 'declared-risk'
export type AttentionSeverity = 'blocking' | 'warning' | 'info'
export type AttentionItem = {
  type: AttentionType; severity: AttentionSeverity; artifactId: string; artifactKind: InsightArtifactKind
  title: string; reason: string; category?: string; impact?: string; nextStep?: string; link?: string
}
export type OutcomeRollup = { total: number; passed: number; failed: number; notVerified: number; manualReview: number; ambiguous: number; stale: number }
export type MilestoneInsight = { id: string; title: string; planId: string; planTitle: string; epics: number; outcome: OutcomeVerification; needsReview: boolean }
export type EntityInsight = {
  id: string; kind: InsightArtifactKind; title: string; status: string
  readiness: 'READY_TO_COMPLETE' | 'READY_WITH_EXCEPTIONS' | 'NEEDS_WORK' | 'BLOCKED'
  delivery: { total: number; completed: number; blocked: number }
  outcome: { total: number; passed: number; needsVerification: number }
  historicalEvidenceGap: boolean
  link: string
}
export type PlanningInsights = {
  counts: { plans: Record<string, number>; epics: Record<string, number>; initiatives: Record<string, number> }
  coverage: { totalCandidates: number; materialized: number; pending: number; validated: number; unresolved: number }
  delivery: { associated: PlanningDelivery; independent: PlanningDelivery }
  outcome: OutcomeRollup
  indicators: { blockingIssues: number; outcomeNeedsVerification: number; milestonesNeedingReview: number }
  attention: AttentionItem[]
  milestones: MilestoneInsight[]
  entities: EntityInsight[]
}
export async function getPlanningInsights(): Promise<PlanningInsights> {
  return fetchApi<PlanningInsights>('/planning/insights')
}
export async function getPlanDetail(id: string): Promise<PlanDetail> {
  return fetchApi<PlanDetail>(`/planning/plans/${encodeURIComponent(id)}`)
}
export async function getEpicDetail(id: string): Promise<EpicDetail> {
  return fetchApi<EpicDetail>(`/planning/epics/${encodeURIComponent(id)}`)
}

// --- Planning Management writes (WI-076) ------------------------------------
// Every write delegates to the server, which delegates to Core. Core generates ids; the client never
// sends ids it chose or file paths. Optional-null fields clear a value; omitted fields are unchanged.
export type PlanCreateInput = { title: string; objective?: string }
export type MilestoneInput = { id: string; title?: string; exitCriteria?: string[] }
export type PlanUpdateInput = {
  title?: string; objective?: string | null
  successCriteria?: string[]; risks?: string[]; dependsOn?: string[]; references?: string[]
  milestones?: MilestoneInput[]; expectedRevision?: string
}
export type EpicCreateInput = { title: string; outcome?: string; plan?: string; milestone?: string }
export type EpicUpdateInput = {
  title?: string; outcome?: string | null; plan?: string | null; milestone?: string | null
  successCriteria?: string[]; dependsOn?: string[]; relatedCapabilities?: string[]; decisions?: string[]
  expectedRevision?: string
}

export async function createPlan(input: PlanCreateInput): Promise<{ id: string }> {
  return mutateApi('/planning/plans', 'POST', input)
}
export async function updatePlan(id: string, patch: PlanUpdateInput): Promise<PlanDetail> {
  return mutateApi(`/planning/plans/${encodeURIComponent(id)}`, 'PATCH', patch)
}
export async function createEpic(input: EpicCreateInput): Promise<{ id: string }> {
  return mutateApi('/planning/epics', 'POST', input)
}
export async function updateEpic(id: string, patch: EpicUpdateInput): Promise<EpicDetail> {
  return mutateApi(`/planning/epics/${encodeURIComponent(id)}`, 'PATCH', patch)
}
export async function associateInitiative(epicId: string, initiativeId: string): Promise<{ id: string; epic: string }> {
  return mutateApi(`/planning/epics/${encodeURIComponent(epicId)}/initiatives`, 'POST', { initiativeId })
}
export async function disassociateInitiative(epicId: string, initiativeId: string): Promise<{ id: string }> {
  return mutateApi(`/planning/epics/${encodeURIComponent(epicId)}/initiatives/${encodeURIComponent(initiativeId)}`, 'DELETE')
}

// --- Lifecycle, verification and completion (WI-078) ------------------------
export async function verifyPlan(id: string): Promise<EntityEvaluation> {
  return fetchApi<EntityEvaluation>(`/planning/plans/${encodeURIComponent(id)}/verify`)
}
export async function verifyEpic(id: string): Promise<EntityEvaluation> {
  return fetchApi<EntityEvaluation>(`/planning/epics/${encodeURIComponent(id)}/verify`)
}
export async function transitionPlan(id: string, to: 'in-progress' | 'cancelled', expectedRevision?: string): Promise<PlanDetail> {
  return mutateApi(`/planning/plans/${encodeURIComponent(id)}/transition`, 'POST', { to, expectedRevision })
}
export async function transitionEpic(id: string, to: 'in-progress' | 'cancelled', expectedRevision?: string): Promise<EpicDetail> {
  return mutateApi(`/planning/epics/${encodeURIComponent(id)}/transition`, 'POST', { to, expectedRevision })
}
export async function recordPlanEvidence(id: string, input: EvidenceInput): Promise<PlanDetail> {
  return mutateApi(`/planning/plans/${encodeURIComponent(id)}/evidence`, 'POST', input)
}
export async function recordEpicEvidence(id: string, input: EvidenceInput): Promise<EpicDetail> {
  return mutateApi(`/planning/epics/${encodeURIComponent(id)}/evidence`, 'POST', input)
}
export async function completePlan(id: string, body: { decidedBy?: string; note?: string; expectedRevision?: string }): Promise<PlanDetail> {
  return mutateApi(`/planning/plans/${encodeURIComponent(id)}/complete`, 'POST', body)
}
export async function completeEpic(id: string, body: { decidedBy?: string; note?: string; expectedRevision?: string }): Promise<EpicDetail> {
  return mutateApi(`/planning/epics/${encodeURIComponent(id)}/complete`, 'POST', body)
}
