import { z } from 'zod'

export const ProjectSummarySchema = z.object({
  name: z.string(),
  state: z.string(),
  mode: z.enum(['standard', 'poc']),
  structure: z.string(),
  language: z.string(),
  teamSize: z.string(),
})

export const ProjectModeUpdateSchema = z.object({
  mode: z.enum(['standard', 'poc']),
})

export const KnowledgeSummarySchema = z.object({
  layers: z.array(z.object({
    layer: z.string(),
    status: z.string(),
  })),
  missing: z.array(z.string()),
})

export const WorkItemSummarySchema = z.object({
  total: z.number(),
  byState: z.record(z.string(), z.number()),
  byType: z.record(z.string(), z.number()),
  items: z.array(z.object({
    id: z.string(),
    title: z.string(),
    type: z.string(),
    lifecycle: z.string(),
    initiative: z.string(),
  })),
})

export const ModuleSummarySchema = z.object({
  modules: z.array(z.object({
    id: z.string(),
    role: z.string(),
    path: z.string().optional(),
    available: z.boolean(),
  })),
})

// WI-118 — Module detail: structured fields plus the module's context/architecture docs.
// Only knowledge docs are exposed (never secondary-repo source code).
const ModuleDocSchema = z.object({
  path: z.string(),
  content: z.string().nullable(),
})

export const ModuleDetailSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  repoPath: z.string(),
  role: z.string(),
  available: z.boolean(),
  status: z.enum(['configured', 'not_configured', 'invalid']),
  mainTechnology: z.string().optional(),
  capabilities: z.array(z.string()),
  code: z.array(z.string()),
  artifacts: z.array(z.string()),
  context: z.object({
    moduleContext: ModuleDocSchema,
    currentState: ModuleDocSchema,
    codebase: ModuleDocSchema,
  }),
  warnings: z.array(z.string()),
})

export const ProjectReadinessSchema = z.object({
  overall: z.string(),
  recommendedNextStep: z.object({
    label: z.string(),
    command: z.string().optional(),
  }),
})

export const RouteStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.string(),
  evidence: z.array(z.string()).optional(),
  reason: z.string().optional(),
  command: z.string().optional(),
})

export const ProjectRouteSchema = z.object({
  type: z.string(),
  completed: z.number(),
  total: z.number(),
  progressPercent: z.number(),
  steps: z.array(RouteStepSchema),
})

export const FindingsSummarySchema = z.object({
  blocking: z.number(),
  warning: z.number(),
  fyi: z.number(),
  items: z.array(z.object({
    level: z.enum(['blocking', 'warning', 'fyi']),
    message: z.string(),
  })),
})

export const PocReportSummarySchema = z.object({
  eligible: z.boolean(),
  conclusion: z.enum(['pending', 'validated', 'rejected', 'inconclusive']),
  status: z.enum(['missing', 'current', 'stale']),
  latestReport: z.object({
    path: z.string(),
    version: z.number(),
  }).nullable(),
  nextPath: z.string(),
  sources: z.array(z.object({
    path: z.string(),
    kind: z.enum(['poc', 'work-item', 'resource', 'knowledge']),
  })),
  changesSinceLatest: z.array(z.string()),
  handoff: z.string(),
  reportContent: z.string().nullable(),
})

export const ProjectOverviewSchema = z.object({
  project: ProjectSummarySchema,
  knowledge: KnowledgeSummarySchema,
  workItems: WorkItemSummarySchema,
  modules: ModuleSummarySchema,
  readiness: ProjectReadinessSchema,
  route: ProjectRouteSchema,
  findings: FindingsSummarySchema,
  pocReport: PocReportSummarySchema.optional(),
})

export const KnowledgeArtifactSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  layer: z.string(),
  path: z.string(),
  status: z.string(),
  type: z.string().optional(),
})

export const KnowledgeInventoryLayerSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.string(),
  artifacts: z.array(KnowledgeArtifactSummarySchema),
})

export const KnowledgeInventorySchema = z.object({
  layers: z.array(KnowledgeInventoryLayerSchema),
})

export const KnowledgeArtifactDetailSchema = z.object({
  id: z.string(),
  title: z.string(),
  layer: z.string(),
  path: z.string(),
  status: z.string(),
  format: z.string(),
  content: z.string(),
  type: z.string().optional(),
})

// --- Work Items (VS-098) -----------------------------------------------------

export const WorkItemsSummaryStatsSchema = z.object({
  total: z.number(),
  active: z.number(),
  draft: z.number(),
  ready: z.number(),
  inProgress: z.number(),
  blocked: z.number(),
  completed: z.number(),
  archived: z.number(),
})

export const WorkItemListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  status: z.string(),
  implementationStatus: z.string().nullable(),
  validationStatus: z.string().nullable(),
  releaseStatus: z.string().nullable(),
  affectedModules: z.array(z.string()),
  scopeConfidenceLevel: z.string().nullable(),
  initiative: z.string().nullable(),
  owners: z.array(z.string()),
  contributors: z.array(z.string()),
})

export const WorkItemsListSchema = z.object({
  summary: WorkItemsSummaryStatsSchema,
  items: z.array(WorkItemListItemSchema),
  modules: z.array(z.string()),
})

const CoverageEntrySchema = z.object({ id: z.string(), status: z.string(), reason: z.string().optional() })
const ImpactEntrySchema = z.object({
  surface: z.string(),
  status: z.string(),
  reason: z.string().optional(),
  question: z.string().optional(),
})
const AcceptanceCriterionSchema = z.object({ text: z.string(), checked: z.boolean().nullable() })
const ReleaseGateEntrySchema = z.object({
  id: z.string(),
  status: z.string(),
  reason: z.string().optional(),
  requiredFor: z.string().optional(),
})
const CompletionExceptionEntrySchema = z.object({
  id: z.string(),
  status: z.string(),
  reason: z.string().optional(),
  category: z.string().optional(),
  impact: z.string().optional(),
})
const RepoValidationSchema = z.object({ command: z.string(), status: z.string(), reason: z.string().optional() })
const RepoMigrationSchema = z.object({
  id: z.string(),
  environment: z.string(),
  status: z.string(),
  reason: z.string().optional(),
})
const EvidenceRepoSchema = z.object({
  module: z.string(),
  role: z.string(),
  status: z.string(),
  changedPaths: z.array(z.string()),
  validations: z.array(RepoValidationSchema),
  migrations: z.array(RepoMigrationSchema),
})
const LinkedDecisionSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  knowledgeId: z.string().optional(),
  knowledgeLayer: z.string().optional(),
})
const LinkedKnowledgeSchema = z.object({ id: z.string(), title: z.string(), layer: z.string() })

// System impact on a Work Item (VS-101 / VS-101.1). Resolved against the semantic topology; read-only.
// Carries explainability (why reviewed, how the Graph surfaced it, repository evidence) — never
// chain-of-thought.
const SystemImpactGraphReasonSchema = z.object({
  relationship: z.string().nullable(),
  path: z.array(z.string()),
})
const SystemImpactEntitySchema = z.object({
  id: z.string(),
  nodeId: z.string(),
  label: z.string(),
  kind: z.string(),
  moduleId: z.string().nullable(),
  reason: z.string().nullable(),
  graphReason: SystemImpactGraphReasonSchema.nullable(),
  evidenceRefs: z.array(z.string()),
  evidenceSummary: z.string().nullable(),
})
const ReviewedSystemEntitySchema = SystemImpactEntitySchema.extend({
  status: z.string(),
})

export const WorkItemDetailSchema = WorkItemListItemSchema.extend({
  summary: z.string().nullable(),
  actor: z.string().nullable(),
  outcome: z.string().nullable(),
  currentBehavior: z.string().nullable(),
  targetBehavior: z.string().nullable(),
  entryPoints: z.string().nullable(),
  endToEndFlow: z.string().nullable(),
  scopeConfidence: z.object({ level: z.string(), reasons: z.array(z.string()) }).nullable(),
  scopeUnknowns: z.array(z.string()),
  moduleCoverage: z.array(CoverageEntrySchema),
  impactAnalysis: z.array(ImpactEntrySchema),
  acceptanceCriteria: z.array(AcceptanceCriterionSchema),
  implementationEvidence: z.array(EvidenceRepoSchema),
  releaseGates: z.array(ReleaseGateEntrySchema),
  completionExceptions: z.array(CompletionExceptionEntrySchema),
  decisions: z.array(LinkedDecisionSchema),
  relatedKnowledge: z.array(LinkedKnowledgeSchema),
  affectedSystemEntities: z.array(SystemImpactEntitySchema),
  reviewedSystemEntities: z.array(ReviewedSystemEntitySchema),
  graphRevision: z.string().nullable(),
  graphCoverage: z.enum(['unavailable', 'partial', 'available']),
  source: z.object({ type: z.string(), id: z.string().optional(), inferred: z.boolean() }).passthrough(),
  originalSnapshot: z.object({
    title: z.string(),
    description: z.string().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    labels: z.array(z.string()).optional(),
    assignee: z.string().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  }).nullable(),
  path: z.string(),
  // Canonical Markdown body (verbatim, not reconstructed) so Admin can show the full definition
  // including sections Core does not model (WI-025).
  markdownBody: z.string(),
  // Project Resources (external systems) this WI relates to, by role (WI-034).
  resources: z.array(z.object({ id: z.string(), role: z.string() })),
  refinement: z.object({
    status: z.enum(['needs-refinement', 'refined']),
    aspects: z.object({ outcome: z.boolean(), journey: z.boolean(), modules: z.boolean(), impact: z.boolean(), acceptance: z.boolean() }),
  }),
})

// --- Work Item writes (VS-099) -----------------------------------------------

export const WorkItemInputSchema = z.object({
  title: z.string(),
  type: z.string(),
  summary: z.string().optional(),
  actor: z.string().optional(),
  outcome: z.string().optional(),
  currentBehavior: z.string().optional(),
  targetBehavior: z.string().optional(),
  entryPoints: z.string().optional(),
  endToEndFlow: z.string().optional(),
  scopeConfidence: z.object({ level: z.string(), reasons: z.array(z.string()) }).nullable(),
  scopeUnknowns: z.array(z.string()),
  affectedModules: z.array(z.string()),
  moduleCoverage: z.array(z.object({ id: z.string(), status: z.string(), reason: z.string().optional() })),
  impactAnalysis: z.array(z.object({ surface: z.string(), status: z.string(), reason: z.string().optional(), question: z.string().optional() })),
  acceptanceCriteria: z.array(z.object({ text: z.string(), checked: z.boolean().nullable() })),
  decisions: z.array(z.string()),
  relatedKnowledge: z.array(z.string()),
  owners: z.array(z.string()).default([]),
  contributors: z.array(z.string()).default([]),
})

export const WorkItemCreateSchema = z.object({
  intent: z.string().min(1),
  type: z.string().min(1),
})

export const WorkItemUpdateSchema = z.object({
  model: WorkItemInputSchema,
  expectedRevision: z.string().min(1),
})

export const WorkItemAssignmentsSchema = z.object({
  owners: z.array(z.string()).default([]),
  contributors: z.array(z.string()).default([]),
  expectedRevision: z.string().min(1),
})

export const WorkItemTransitionSchema = z.object({
  expectedRevision: z.string().min(1),
})

// Initiatives (WI-022)
export const InitiativeCreateSchema = z.object({
  title: z.string().min(1),
  domains: z.array(z.string()).optional(),
  horizon: z.string().optional(),
  priority: z.string().optional(),
})

export const InitiativeUpdateSchema = z.object({
  status: z.enum(['planned', 'in-progress', 'completed', 'deferred', 'cancelled']).optional(),
  title: z.string().min(1).optional(),
  horizon: z.string().optional(),
  priority: z.string().optional(),
  domains: z.array(z.string()).optional(),
  owners: z.array(z.string()).optional(),
  contributors: z.array(z.string()).optional(),
  // WI-079: structured intention-section edits (heading → new body) + concurrency guard.
  sections: z.record(z.string()).optional(),
  expectedRevision: z.string().optional(),
})

// Initiative candidate management (WI-079)
export const InitiativeCandidateCreateSchema = z.object({
  title: z.string().min(1),
  type: z.string().optional(),
  suggestedKnowledgeLevel: z.string().optional(),
  expectedValue: z.string().optional(),
  notes: z.string().optional(),
})

export const InitiativeCandidateUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  type: z.string().optional(),
  suggestedKnowledgeLevel: z.string().optional(),
  expectedValue: z.string().optional(),
  notes: z.string().optional(),
})

export const InitiativeCandidateRemoveSchema = z.object({
  reason: z.string().min(1),
})

// Initiative outcome evidence + evidence-based completion (WI-079)
export const InitiativeEvidenceSchema = z.object({
  criterion: z.string().min(1),
  status: z.enum(['passed', 'failed', 'not-verified', 'manual-review-required']),
  evidence: z.string().optional(),
  reference: z.string().optional(),
  method: z.enum(['automated', 'manual']).optional(),
  verifiedBy: z.string().optional(),
})

export const InitiativeCompleteSchema = z.object({
  decidedBy: z.string().optional(),
  notes: z.string().optional(),
})

export const WorkItemEditModelSchema = WorkItemInputSchema.extend({
  id: z.string(),
  status: z.string(),
  revision: z.string(),
  path: z.string(),
  editable: z.boolean(),
  editableReason: z.string().optional(),
})

export const ValidationResultSchema = z.object({
  findings: z.array(z.object({ level: z.enum(['blocking', 'warning', 'fyi']), message: z.string() })),
  canMarkReady: z.boolean(),
})

export const WorkItemWriteResultSchema = z.object({
  id: z.string(),
  path: z.string(),
  revision: z.string(),
  status: z.string().optional(),
})

// --- Work Item refinement (VS-099.1) -----------------------------------------

export const WorkItemCreateWithAnswersSchema = z.object({
  intent: z.string().min(1),
  type: z.string().min(1),
  answers: z.record(z.string(), z.string()).optional(),
})

// --- System Map (VS-100) -----------------------------------------------------

export const SystemMapNodeSchema = z.object({
  id: z.string(),
  type: z.string(),
  label: z.string(),
  dimension: z.enum(['system', 'knowledge', 'delivery', 'implementation', 'unknown']),
  status: z.string().optional(),
  path: z.string().optional(),
  workItemRef: z.string().optional(),
  knowledgeRef: z.object({ id: z.string(), layer: z.string() }).optional(),
  moduleId: z.string().optional(),
  purpose: z.string().optional(),
  implementationRefs: z.array(z.string()).optional(),
  knowledgeRefs: z.array(z.object({ id: z.string(), layer: z.string() })).optional(),
  provenance: z.string().optional(),
  evidence: z.array(z.string()).optional(),
})

export const SystemMapRelationshipSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  type: z.string(),
  label: z.string(),
})

export const SystemMapGroupSchema = z.object({
  id: z.string(),
  label: z.string(),
  repositoryId: z.string(),
  available: z.boolean(),
})

export const SystemMapProjectionSchema = z.object({
  system: z.object({ name: z.string() }),
  nodes: z.array(SystemMapNodeSchema),
  relationships: z.array(SystemMapRelationshipSchema),
  groups: z.array(SystemMapGroupSchema),
  metadata: z.object({
    projectName: z.string(),
    structure: z.string(),
    nodeCount: z.number(),
    relationshipCount: z.number(),
    coverage: z.enum(['good', 'partial', 'sparse', 'empty']),
    available: z.boolean(),
    dimensions: z.object({ system: z.number(), knowledge: z.number(), delivery: z.number(), implementation: z.number(), unknown: z.number() }),
    topologyAvailable: z.boolean(),
    topologyStatus: z.enum(['unavailable', 'partial', 'available']),
    semanticEntityCount: z.number(),
    technicalRelationshipCount: z.number(),
    topologyFindings: z.array(z.object({ level: z.enum(['blocking', 'warning']), message: z.string() })),
  }),
})

export const TopologyEnrichmentHandoffSchema = z.object({
  projectName: z.string(),
  recommendedAgent: z.string(),
  recommendedSkill: z.string(),
  targetFile: z.string(),
  text: z.string(),
})

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})

// --- Deprecations (WI-053) ---------------------------------------------------

const DeprecationEnvironmentSchema = z.object({
  perEnvironment: z.record(z.string(), z.string()),
}).passthrough()

export const DeprecationTargetSchema = z.object({
  id: z.string(),
  type: z.string(),
  lifecycle: z.string(),
  environment: DeprecationEnvironmentSchema,
  dependsOnRemoval: z.array(z.string()),
  dependents: z.array(z.string()),
  wave: z.number().nullable(),
  relatedWorkItems: z.array(z.object({ id: z.string(), role: z.string() })),
  runbooks: z.array(z.object({ id: z.string(), approval: z.object({ status: z.string() }) }).passthrough()),
}).passthrough()

export const DeprecationPlanSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.object({
    targets: z.number(),
    softDeprecated: z.number(),
    devTestRemoved: z.number(),
    productionPending: z.number(),
    completed: z.number(),
  }),
  pipeline: z.record(z.string(), z.number()),
  board: z.array(z.object({ state: z.string(), count: z.number(), targets: z.array(z.string()) })),
  dependency: z.object({
    waves: z.array(z.array(z.string())),
    blocked: z.array(z.object({ target: z.string(), reason: z.string() })),
  }),
  targets: z.array(DeprecationTargetSchema),
}).passthrough()

export const DeprecationsListSchema = z.object({ plans: z.array(DeprecationPlanSchema) })
export const DeprecationPlanResponseSchema = z.object({ plan: DeprecationPlanSchema })
export const DeprecationTargetResponseSchema = z.object({ target: DeprecationTargetSchema })

export type ProjectOverview = z.infer<typeof ProjectOverviewSchema>
export type ProjectSummary = z.infer<typeof ProjectSummarySchema>
export type KnowledgeSummary = z.infer<typeof KnowledgeSummarySchema>
export type WorkItemSummary = z.infer<typeof WorkItemSummarySchema>
export type ModuleSummary = z.infer<typeof ModuleSummarySchema>
export type ModuleDetail = z.infer<typeof ModuleDetailSchema>
export type ProjectReadiness = z.infer<typeof ProjectReadinessSchema>
export type ProjectRouteResponse = z.infer<typeof ProjectRouteSchema>
export type FindingsSummary = z.infer<typeof FindingsSummarySchema>
export type PocReportSummary = z.infer<typeof PocReportSummarySchema>
export type KnowledgeInventory = z.infer<typeof KnowledgeInventorySchema>
export type KnowledgeArtifactDetail = z.infer<typeof KnowledgeArtifactDetailSchema>
export type WorkItemsList = z.infer<typeof WorkItemsListSchema>
export type WorkItemListItem = z.infer<typeof WorkItemListItemSchema>
export type WorkItemDetail = z.infer<typeof WorkItemDetailSchema>
export type WorkItemInput = z.infer<typeof WorkItemInputSchema>
export type WorkItemEditModel = z.infer<typeof WorkItemEditModelSchema>
export type ValidationResult = z.infer<typeof ValidationResultSchema>
export type WorkItemWriteResult = z.infer<typeof WorkItemWriteResultSchema>
export type SystemMapProjection = z.infer<typeof SystemMapProjectionSchema>
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>
export type DeprecationPlan = z.infer<typeof DeprecationPlanSchema>
export type DeprecationTarget = z.infer<typeof DeprecationTargetSchema>

// --- Project Resource mutations (WI-039). Body shape mirrors the Core ResourceInput. --------------
const ResourceScopeInputSchema = z.object({ type: z.string(), module: z.string().nullish() })
const AccessInterfaceInputSchema = z.object({
  type: z.string(),
  tool: z.string().optional(),
  provider: z.string().optional(),
  purpose: z.string().optional(),
  operations: z.array(z.string()).optional(),
  environments: z.array(z.string()).optional(),
  constraints: z.string().optional(),
})
// Non-secret connection profile: coordinates are config (host/port/db/user/region/url), never values.
const ConnectionProfileInputSchema = z.object({
  environment: z.string().optional(),
  interface: z.string().optional(),
  coordinates: z.array(z.object({ key: z.string(), value: z.string() })).optional(),
})
export const ResourceCreateSchema = z.object({
  title: z.string().min(1),
  resourceType: z.string().min(1),
  provider: z.string().optional(),
  environments: z.array(z.string()).optional(),
  scope: ResourceScopeInputSchema.optional(),
  modules: z.array(z.string()).optional(),
  purpose: z.string().optional(),
  accessInterfaces: z.array(AccessInterfaceInputSchema).optional(),
  connectionProfiles: z.array(ConnectionProfileInputSchema).optional(),
  authentication: z.object({ mode: z.string().optional(), refs: z.array(z.string()).optional() }).optional(),
})
export const ResourceUpdateSchema = ResourceCreateSchema.partial()

// Single Deprecation capture from Admin (WI-056): minimum sufficient knowledge — title + purpose.
export const DeprecationCreateSchema = z.object({
  title: z.string().min(1),
  purpose: z.string().optional(),
})

// Knowledge Consolidation Explorer (WI-073): the generate request's scope. Validated so no arbitrary
// path or layer can reach Core — all | layer <enum> | module <safe id>.
export const ConsolidationScopeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('layer'), layer: z.enum(['Business', 'Product', 'Tech', 'Delivery']) }),
  z.object({ kind: z.literal('module'), module: z.string().min(1).max(100).regex(/^[A-Za-z0-9._-]+$/) }),
])
export const ConsolidationGenerateSchema = z.object({ scope: ConsolidationScopeSchema })

// --- Planning Management write contracts (WI-076) ----------------------------
// Admin never sends file paths or ids it chose; Core generates ids. Optional-nullable fields mean
// "clear this value" when null and "leave unchanged" when omitted. `expectedRevision` enables
// optimistic concurrency against a stale form.
const StringListSchema = z.array(z.string().min(1).max(500)).max(100)
export const MilestoneSchema = z.object({
  id: z.string().min(1).max(60).regex(/^[A-Za-z0-9._-]+$/),
  title: z.string().min(1).max(200).optional(),
  exitCriteria: StringListSchema.optional(),
})
export const PlanCreateSchema = z.object({
  title: z.string().min(1).max(200),
  objective: z.string().max(2000).optional(),
})
export const PlanUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  objective: z.string().max(2000).nullable().optional(),
  successCriteria: StringListSchema.optional(),
  risks: StringListSchema.optional(),
  dependsOn: StringListSchema.optional(),
  references: StringListSchema.optional(),
  milestones: z.array(MilestoneSchema).max(100).optional(),
  expectedRevision: z.string().min(1).optional(),
})
export const EpicCreateSchema = z.object({
  title: z.string().min(1).max(200),
  outcome: z.string().max(2000).optional(),
  plan: z.string().min(1).max(60).optional(),
  milestone: z.string().min(1).max(60).optional(),
})
export const EpicUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  outcome: z.string().max(2000).nullable().optional(),
  plan: z.string().min(1).max(60).nullable().optional(),
  milestone: z.string().min(1).max(60).nullable().optional(),
  successCriteria: StringListSchema.optional(),
  dependsOn: StringListSchema.optional(),
  relatedCapabilities: StringListSchema.optional(),
  decisions: StringListSchema.optional(),
  expectedRevision: z.string().min(1).optional(),
})
export const InitiativeAssociateSchema = z.object({
  initiativeId: z.string().min(1).max(60),
})

// --- Planning lifecycle & evidence-based completion contracts (WI-078) --------
const EvidenceStatusSchema = z.enum(['passed', 'failed', 'not-verified', 'manual-review-required'])
const EvidenceMethodSchema = z.enum(['automated', 'manual'])
export const PlanTransitionSchema = z.object({
  to: z.enum(['in-progress', 'cancelled']), // completion uses the dedicated endpoint
  expectedRevision: z.string().min(1).optional(),
})
export const EpicTransitionSchema = PlanTransitionSchema
const EvidenceBaseSchema = {
  criterion: z.string().min(1).max(500),
  status: EvidenceStatusSchema,
  evidence: z.string().max(2000).optional(),
  reference: z.string().max(500).optional(),
  method: EvidenceMethodSchema.optional(),
  verifiedBy: z.string().max(120).optional(),
  expectedRevision: z.string().min(1).optional(),
}
export const EpicEvidenceSchema = z.object(EvidenceBaseSchema)
export const PlanEvidenceSchema = z.object({ ...EvidenceBaseSchema, milestone: z.string().min(1).max(60).optional() })
export const CompleteEntitySchema = z.object({
  decidedBy: z.string().max(120).optional(),
  note: z.string().max(2000).optional(),
  expectedRevision: z.string().min(1).optional(),
})
