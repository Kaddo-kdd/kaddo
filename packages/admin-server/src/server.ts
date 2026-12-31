import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyCors from '@fastify/cors'
import fastifyStatic from '@fastify/static'
import path from 'node:path'
import { z } from 'zod'
import { listAuditsAdmin, getAuditAdmin, previewAuditAdmin, consultativeAuditAdmin, recommendAuditAdmin, proposeAuditAdmin, compareAuditsAdmin, linkAuditAdmin, runAuditAdmin, AuditExecutionError } from './audit-adapter.js'
import type { CommandRunner } from '@kaddo/cli/core'
import type { IsolatedDiscovery } from './audit-isolated-discovery.js'
import { SessionManager } from './session.js'
import {
  getProjectOverview,
  getProjectSummary,
  updateProjectMode,
  getKnowledgeSummary,
  getModules,
  getModuleDetail,
  getProjectReadiness,
  getProjectRoute,
  getFindings,
  getKnowledgeInventory,
  getKnowledgeArtifactDetail,
  getWorkItemsList,
  getWorkItemDetail,
  getWorkItemCollaborationAdmin,
  getWorkItemsCollaborationAdmin,
  getInitiativeCollaborationAdmin,
  getEpicCollaborationAdmin,
  getPlanCollaborationAdmin,
  createWorkItemAdmin,
  getWorkItemEdit,
  updateWorkItemAdmin,
  updateWorkItemAssignmentsAdmin,
  validateWorkItemAdmin,
  transitionWorkItemAdmin,
  getCaptureDefinition,
  getRefinementHandoff,
  getSystemMap,
  getTopologyHandoff,
  getIntegrations,
  getIntegrationDetail,
  getIntegrationSecretStatusAdmin,
  getAvailableIntegrationTypesAdmin,
  createIntegrationAdmin,
  updateIntegrationAdmin,
  deleteIntegrationAdmin,
  enableIntegrationAdmin,
  disableIntegrationAdmin,
  setIntegrationSecretAdmin,
  removeIntegrationSecretAdmin,
  getIntegrationStatus,
  getExternalWorkItems,
  getExternalWorkItemDetail,
  previewIntegrationImport,
  importIntegrationWorkItem,
  discoverExternalWorkItemsAdmin,
  getIntegrationFiltersAdmin,
  updateIntegrationFiltersAdmin,
  getInitiativesListAdmin,
  getInitiativeDetailAdmin,
  createInitiativeAdmin,
  updateInitiativeAdmin,
  addInitiativeCandidateAdmin,
  updateInitiativeCandidateAdmin,
  removeInitiativeCandidateAdmin,
  materializeInitiativeCandidateAdmin,
  getInitiativeCompletionAdmin,
  recordInitiativeEvidenceAdmin,
  completeInitiativeAdmin,
  getResourcesAdmin,
  getResourceDetailAdmin,
  createResourceAdmin,
  updateResourceAdmin,
  deleteResourceAdmin,
  getDeprecationsAdmin,
  getDeprecationPlanAdmin,
  getDeprecationTargetAdmin,
  getImpactReportAdmin,
  getDriftReportAdmin,
  getSavingsReportAdmin,
  exportReportAdmin,
  getConsolidationPlanAdmin,
  generateConsolidationPlanAdmin,
  exportConsolidationAdmin,
  getPlanningOverviewAdmin,
  getPlanningInsightsAdmin,
  getPlanDetailAdmin,
  getEpicDetailAdmin,
  createPlanAdmin,
  updatePlanAdmin,
  createEpicAdmin,
  updateEpicAdmin,
  associateInitiativeAdmin,
  disassociateInitiativeAdmin,
  verifyPlanAdmin,
  verifyEpicAdmin,
  transitionPlanAdmin,
  transitionEpicAdmin,
  recordPlanEvidenceAdmin,
  recordEpicEvidenceAdmin,
  completePlanAdmin,
  completeEpicAdmin,
  createDeprecationAdmin,
  CoreError,
} from './core-adapter.js'
import {
  WorkItemCreateWithAnswersSchema,
  WorkItemUpdateSchema,
  WorkItemAssignmentsSchema,
  WorkItemTransitionSchema,
  InitiativeCreateSchema,
  InitiativeUpdateSchema,
  InitiativeCandidateCreateSchema,
  InitiativeCandidateUpdateSchema,
  InitiativeCandidateRemoveSchema,
  InitiativeEvidenceSchema,
  InitiativeCompleteSchema,
  ResourceCreateSchema,
  ResourceUpdateSchema,
  DeprecationCreateSchema,
  ProjectModeUpdateSchema,
  ConsolidationGenerateSchema,
  PlanCreateSchema,
  PlanUpdateSchema,
  EpicCreateSchema,
  EpicUpdateSchema,
  InitiativeAssociateSchema,
  PlanTransitionSchema,
  EpicTransitionSchema,
  PlanEvidenceSchema,
  EpicEvidenceSchema,
  CompleteEntitySchema,
} from './contracts/schemas.js'
import type { AdminStorage } from './storage/admin-storage.js'

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function statusForCode(code: string): number {
  switch (code) {
    case 'WORK_ITEM_NOT_FOUND': return 404
    case 'WORK_ITEM_CONFLICT':
    case 'WORK_ITEM_NOT_EDITABLE':
    case 'PLANNING_CONFLICT':
    case 'PLANNING_NOT_READY':
    case 'INITIATIVE_CONFLICT':
    case 'INITIATIVE_NOT_READY': return 409
    case 'INVALID_INPUT':
    case 'INVALID_WORK_ITEM_ID':
    case 'INVALID_INTEGRATION_ID':
    case 'INVALID_SECRET_NAME':
    case 'INVALID_EXTERNAL_ID':
    case 'INVALID_INITIATIVE_ID':
    case 'INVALID_PLANNING_ID':
    case 'INITIATIVE_WRITE':
    case 'PLANNING_WRITE':
    case 'INVALID_TRANSITION':
    case 'VALIDATION_FAILED':
    case 'INVALID_DEPRECATION_ID': return 400
    case 'INITIATIVE_NOT_FOUND':
    case 'RESOURCE_NOT_FOUND':
    case 'DEPRECATION_NOT_FOUND':
    case 'DEPRECATION_TARGET_NOT_FOUND':
    case 'NOT_FOUND': return 404
    case 'DUPLICATE': return 409
    case 'CONSOLIDATION_NOT_GENERATED': return 404
    case 'PLAN_NOT_FOUND':
    case 'EPIC_NOT_FOUND': return 404
    case 'CONSOLIDATION_UNAVAILABLE': return 409
    default: return 500
  }
}

export type AdminServerOptions = {
  projectDir: string
  storage: AdminStorage
  staticDir?: string
  host?: string
  port?: number
  /** Test seam for allowlisted analyzers; never supplied by a browser request. */
  auditRunner?: CommandRunner
  /** Internal discovery seam for controlled tests. */
  auditDiscovery?: (dir: string) => Promise<IsolatedDiscovery>
}

export async function createAdminServer(opts: AdminServerOptions) {
  const { projectDir, storage, staticDir, host = '127.0.0.1', port = 4173 } = opts

  const app = Fastify({ logger: false })
  const sessionManager = new SessionManager(storage)

  await app.register(fastifyCookie)
  await app.register(fastifyCors, {
    origin: `http://${host}:${port}`,
    credentials: true,
  })

  // Create session on server start
  const sessionId = sessionManager.createSession()

  // Session validation hook for API routes (skip session + health endpoints)
  app.addHook('onRequest', async (request, reply) => {
    if (!request.url.startsWith('/api/')) return
    if (request.url.startsWith('/api/v1/admin/session')) return
    if (request.url.startsWith('/api/v1/admin/health')) return
    const cookieSession = request.cookies['kaddo-session']
    if (!sessionManager.validateSession(cookieSession)) {
      reply.code(401).send({ error: { code: 'SESSION_INVALID', message: 'Invalid or expired session.' } })
    }
  })

  // CSRF / origin protection for state-changing requests (VS-099).
  // Combined with the SameSite=strict session cookie, requiring a same-origin Origin header on
  // every write blocks cross-site request forgery. The browser sends Origin on POST/PUT/PATCH/DELETE.
  const allowedOrigin = `http://${host}:${port}`
  app.addHook('onRequest', async (request, reply) => {
    if (!request.url.startsWith('/api/')) return
    if (!WRITE_METHODS.has(request.method)) return
    const origin = request.headers.origin
    if (!origin || origin !== allowedOrigin) {
      reply.code(403).send({ error: { code: 'FORBIDDEN_ORIGIN', message: 'Cross-origin write requests are not allowed.' } })
    }
  })

  // Health check (not protected)
  app.get('/api/v1/admin/health', async () => ({ status: 'ok' }))

  // Session endpoint — sets the cookie
  app.get('/api/v1/admin/session', async (_request, reply) => {
    reply.setCookie('kaddo-session', sessionId, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 86400,
    })
    return { status: 'active' }
  })

  // Core domain endpoints
  const coreRoute = <T>(handler: (dir: string) => T) => {
    return async () => {
      try {
        return handler(projectDir)
      } catch (err) {
        if (err instanceof CoreError) {
          return { error: { code: err.code, message: err.message } }
        }
        throw err
      }
    }
  }

  app.get('/api/v1/admin/overview', coreRoute(getProjectOverview))
  app.get('/api/v1/admin/project', coreRoute(getProjectSummary))
  app.put<{ Body: { mode?: string } }>('/api/v1/admin/project/mode', async (request, reply) => {
    const parsed = ProjectModeUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'mode must be standard or poc.' } })
    return writeHandler(reply, () => updateProjectMode(projectDir, parsed.data.mode))
  })
  app.get('/api/v1/admin/knowledge', coreRoute(getKnowledgeSummary))
  // Audit queries are read-only and use the same Core projections as the CLI.
  const auditId = z.string().regex(/^AUD-\d+$/)
  // Map an audit read error to an HTTP response. A failure of the isolated discovery sandbox (used only by the
  // detail/consultative views, never the list) gets an actionable message distinct from the generic read error,
  // so the operator knows the sandbox (Docker) is the cause and that the list works without it.
  const auditReadError = (reply: import('fastify').FastifyReply, error: unknown) => {
    const message = error instanceof Error ? error.message : ''
    if (/^Audit "AUD-\d+" not found or unreadable\.$/.test(message)) {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Audit not found or unreadable.' } })
    }
    if (/isolated (audit )?discovery/i.test(message) || /audit sandbox/i.test(message)) {
      return reply.code(503).send({ error: { code: 'AUDIT_SANDBOX_UNAVAILABLE', message: 'Audit detail requires the isolated discovery sandbox, which is unavailable. Is Docker running? The audit list works without it; only the detail and consultative views need the sandbox.' } })
    }
    return reply.code(500).send({ error: { code: 'AUDIT_READ_FAILED', message: 'Could not read audit data.' } })
  }
  const auditRead = async (reply: import('fastify').FastifyReply, fn: () => unknown) => {
    try { return await fn() } catch (error) { return auditReadError(reply, error) }
  }
  app.get('/api/v1/admin/audits', async () => listAuditsAdmin(projectDir))
  app.get<{ Params: { id: string }; Querystring: { severity?: string; confidence?: string; category?: string; pathPrefix?: string; module?: string; status?: string } }>('/api/v1/admin/audits/:id', async (request, reply) => {
    if (!auditId.safeParse(request.params.id).success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit ID.' } })
    const schema = z.object({ severity: z.enum(['critical', 'high', 'medium', 'low', 'info']).optional(), confidence: z.enum(['confirmed', 'likely', 'inferred']).optional(), category: z.string().min(1).max(100).optional(), pathPrefix: z.string().min(1).max(500).optional(), module: z.string().min(1).max(200).optional(), status: z.enum(['open', 'acknowledged', 'accepted-risk', 'false-positive', 'resolved']).optional() }).strict().refine(f => !(f.module && f.pathPrefix))
    const parsed = schema.safeParse(request.query)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit filters.' } })
    const f = parsed.data
    if (f.pathPrefix && (path.posix.isAbsolute(f.pathPrefix) || path.win32.isAbsolute(f.pathPrefix) || /^[a-zA-Z]:/.test(f.pathPrefix) || f.pathPrefix.replaceAll('\\', '/').split('/').includes('..'))) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid path prefix.' } })
    try { return await getAuditAdmin(projectDir, request.params.id, { severity: f.severity ? [f.severity] : undefined, confidence: f.confidence ? [f.confidence] : undefined, category: f.category ? [f.category] : undefined, pathPrefix: f.pathPrefix ? [f.pathPrefix] : undefined }, { module: f.module, status: f.status }, opts.auditDiscovery) } catch (error) {
      const badModule = error instanceof Error && error.message === 'Invalid or ambiguous module.'
      if (badModule) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid or ambiguous module.' } })
      return auditReadError(reply, error)
    }
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/audits/:id/plan', async (request, reply) => {
    if (!auditId.safeParse(request.params.id).success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit ID.' } })
    return auditRead(reply, () => previewAuditAdmin(projectDir, request.params.id, opts.auditDiscovery))
  })
  // WI-115 (AUD-AI-C9) — read-only consultative surfaces for Admin: consultative report (C6),
  // recommendations (C7) and the Planning integration proposal (C8). GET-only; never mutate or link.
  app.get<{ Params: { id: string } }>('/api/v1/admin/audits/:id/consultative', async (request, reply) => {
    if (!auditId.safeParse(request.params.id).success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit ID.' } })
    return auditRead(reply, () => consultativeAuditAdmin(projectDir, request.params.id, opts.auditDiscovery))
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/audits/:id/recommendations', async (request, reply) => {
    if (!auditId.safeParse(request.params.id).success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit ID.' } })
    return auditRead(reply, () => recommendAuditAdmin(projectDir, request.params.id, opts.auditDiscovery))
  })
  app.get<{ Params: { id: string }; Querystring: { initiative?: string; epic?: string } }>('/api/v1/admin/audits/:id/proposal', async (request, reply) => {
    if (!auditId.safeParse(request.params.id).success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid audit ID.' } })
    const parsed = z.object({ initiative: z.string().regex(/^(INI|EP)-\d+$/).optional(), epic: z.string().regex(/^(INI|EP)-\d+$/).optional() }).strict().safeParse(request.query)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid initiative or epic id.' } })
    return auditRead(reply, () => proposeAuditAdmin(projectDir, request.params.id, parsed.data, opts.auditDiscovery))
  })
  app.get<{ Querystring: { before?: string; after?: string } }>('/api/v1/admin/audit-comparison', async (request, reply) => {
    const parsed = z.object({ before: auditId, after: auditId }).strict().safeParse(request.query)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Two valid audit IDs are required.' } })
    return auditRead(reply, () => compareAuditsAdmin(projectDir, parsed.data.before, parsed.data.after, opts.auditDiscovery))
  })
  app.post('/api/v1/admin/audit-links', async (request, reply) => {
    const parsed = z.object({ runId: auditId, findingId: z.string().regex(/^AF-[a-f0-9]{16}$/), workItemId: z.string().regex(/^WI-\d+$/), expectedRevision: z.string().regex(/^[a-f0-9]{64}$/), confirmed: z.literal(true) }).strict().safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Valid IDs, revision and explicit confirmation are required.' } })
    try { return linkAuditAdmin(projectDir, parsed.data) } catch (error) {
      const code = (error as { code?: string }).code
      let status = 500
      if (code === 'WORK_ITEM_CONFLICT' || code === 'WORK_ITEM_NOT_EDITABLE') status = 409
      else if (code === 'WORK_ITEM_NOT_FOUND') status = 404
      else if (code === 'INVALID_INPUT') status = 400
      let linkMessage = 'Invalid link.'
      if (status === 500) linkMessage = 'Could not link audit finding.'
      else if (error instanceof Error) linkMessage = error.message
      return reply.code(status).send({ error: { code: code ?? 'AUDIT_LINK_FAILED', message: linkMessage } })
    }
  })
  app.post('/api/v1/admin/audits/run', async (request, reply) => {
    const parsed = z.object({ requestId: z.string().uuid(), confirmed: z.literal(true), module: z.array(z.string().min(1).max(200)).min(1).max(20).optional(), paths: z.array(z.string().min(1).max(500)).min(1).max(20).optional() }).strict().refine(v => !(v.module && v.paths)).safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Explicit confirmation, request ID and a valid scope are required.' } })
    try { return await runAuditAdmin(projectDir, parsed.data, opts.auditRunner, opts.auditDiscovery) } catch (error) {
      if (error instanceof AuditExecutionError) {
        let auditCode = 400
        if (error.code === 'AUDIT_CONFLICT') auditCode = 409
        else if (error.code === 'AUDIT_ISOLATION_UNAVAILABLE') auditCode = 503
        return reply.code(auditCode).send({ error: { code: error.code, message: error.message } })
      }
      const message = error instanceof Error ? error.message : ''
      if (/^(Unknown module|Ambiguous audit scope|Audit paths must|Unsupported package manager|Invalid generated audit ID)/.test(message)) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message } })
      if (message === 'Audit execution is already running or requires recovery.' || message === 'Audit output already exists.') return reply.code(409).send({ error: { code: 'AUDIT_CONFLICT', message } })
      return reply.code(500).send({ error: { code: 'AUDIT_EXECUTION_FAILED', message: 'Audit execution failed; the request ID will not be retried automatically.' } })
    }
  })
  app.get<{ Querystring: { scope?: 'all' | 'active' } }>('/api/v1/admin/reports/impact', async (request, reply) => {
    const scope = request.query.scope
    if (scope && scope !== 'all' && scope !== 'active') return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'scope must be all or active.' } })
    return coreRoute((dir) => getImpactReportAdmin(dir, scope))()
  })
  app.get('/api/v1/admin/reports/drift', coreRoute(getDriftReportAdmin))
  app.get<{ Querystring: { scope?: 'all' | 'active' } }>('/api/v1/admin/reports/savings', async (request, reply) => {
    const scope = request.query.scope
    if (scope && scope !== 'all' && scope !== 'active') return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'scope must be all or active.' } })
    return coreRoute((dir) => getSavingsReportAdmin(dir, scope))()
  })
  app.get<{ Params: { report: 'impact' | 'drift' | 'savings' }; Querystring: { format?: 'markdown' | 'json'; scope?: 'all' | 'active' } }>('/api/v1/admin/reports/:report/export', async (request, reply) => {
    const { report } = request.params
    const format = request.query.format ?? 'markdown'
    const scope = request.query.scope
    if (!['impact', 'drift', 'savings'].includes(report) || !['markdown', 'json'].includes(format) || (scope && !['all', 'active'].includes(scope))) {
      return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid report export request.' } })
    }
    const content = exportReportAdmin(projectDir, report, format, scope)
    reply.header('content-type', format === 'json' ? 'application/json; charset=utf-8' : 'text/markdown; charset=utf-8')
    return reply.send(content)
  })

  // --- Delivery Planning Explorer (WI-074) + Management (WI-076) ---
  app.get('/api/v1/admin/planning', coreRoute(getPlanningOverviewAdmin))
  // Read-only Planning Insights (WI-081): execution overview, attention queue, milestone/outcome signals.
  app.get('/api/v1/admin/planning/insights', coreRoute(getPlanningInsightsAdmin))
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id', async (request, reply) =>
    writeHandler(reply, () => getPlanDetailAdmin(projectDir, request.params.id)))
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id', async (request, reply) =>
    writeHandler(reply, () => getEpicDetailAdmin(projectDir, request.params.id)))

  // Planning write operations (WI-076). Every mutation delegates to Core; Core generates ids and
  // writes atomically, so a rejected write never leaves a partial artifact or changes a lifecycle.
  app.post('/api/v1/admin/planning/plans', async (request, reply) => {
    const parsed = PlanCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A Plan title is required.' } })
    return writeHandler(reply, () => createPlanAdmin(projectDir, parsed.data))
  })
  app.patch<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id', async (request, reply) => {
    const parsed = PlanUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid Plan update.' } })
    return writeHandler(reply, () => updatePlanAdmin(projectDir, request.params.id, parsed.data))
  })
  app.post('/api/v1/admin/planning/epics', async (request, reply) => {
    const parsed = EpicCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'An Epic title is required.' } })
    return writeHandler(reply, () => createEpicAdmin(projectDir, parsed.data))
  })
  app.patch<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id', async (request, reply) => {
    const parsed = EpicUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid Epic update.' } })
    return writeHandler(reply, () => updateEpicAdmin(projectDir, request.params.id, parsed.data))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/initiatives', async (request, reply) => {
    const parsed = InitiativeAssociateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'An initiativeId is required.' } })
    return writeHandler(reply, () => associateInitiativeAdmin(projectDir, request.params.id, parsed.data.initiativeId))
  })
  app.delete<{ Params: { id: string; initiativeId: string } }>('/api/v1/admin/planning/epics/:id/initiatives/:initiativeId', async (request, reply) =>
    writeHandler(reply, () => disassociateInitiativeAdmin(projectDir, request.params.id, request.params.initiativeId)))

  // Lifecycle, evidence and evidence-based completion (WI-078). `verify` is read-only; completion is
  // human-gated and records the decision — endpoints delegate to Core and never write Markdown.
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id/verify', async (request, reply) =>
    writeHandler(reply, () => verifyPlanAdmin(projectDir, request.params.id)))
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/verify', async (request, reply) =>
    writeHandler(reply, () => verifyEpicAdmin(projectDir, request.params.id)))
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id/transition', async (request, reply) => {
    const parsed = PlanTransitionSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A valid target state (in-progress | cancelled) is required.' } })
    return writeHandler(reply, () => transitionPlanAdmin(projectDir, request.params.id, parsed.data.to, parsed.data.expectedRevision))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/transition', async (request, reply) => {
    const parsed = EpicTransitionSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A valid target state (in-progress | cancelled) is required.' } })
    return writeHandler(reply, () => transitionEpicAdmin(projectDir, request.params.id, parsed.data.to, parsed.data.expectedRevision))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id/evidence', async (request, reply) => {
    const parsed = PlanEvidenceSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A criterion and a valid status are required.' } })
    return writeHandler(reply, () => recordPlanEvidenceAdmin(projectDir, request.params.id, parsed.data))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/evidence', async (request, reply) => {
    const parsed = EpicEvidenceSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A criterion and a valid status are required.' } })
    return writeHandler(reply, () => recordEpicEvidenceAdmin(projectDir, request.params.id, parsed.data))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id/complete', async (request, reply) => {
    const parsed = CompleteEntitySchema.safeParse(request.body ?? {})
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid completion request.' } })
    return writeHandler(reply, () => completePlanAdmin(projectDir, request.params.id, parsed.data))
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/complete', async (request, reply) => {
    const parsed = CompleteEntitySchema.safeParse(request.body ?? {})
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid completion request.' } })
    return writeHandler(reply, () => completeEpicAdmin(projectDir, request.params.id, parsed.data))
  })

  // --- Knowledge Consolidation Explorer (WI-073) ---
  app.get('/api/v1/admin/consolidation/plan', coreRoute(getConsolidationPlanAdmin))
  app.post('/api/v1/admin/consolidation/generate', async (request, reply) => {
    const parsed = ConsolidationGenerateSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A valid consolidation scope is required (all | layer | module).' } })
    }
    return writeHandler(reply, () => generateConsolidationPlanAdmin(projectDir, parsed.data.scope))
  })
  app.get<{ Querystring: { format?: 'markdown' | 'json' } }>('/api/v1/admin/consolidation/export', async (request, reply) => {
    const format = request.query.format ?? 'markdown'
    if (!['markdown', 'json'].includes(format)) {
      return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'format must be markdown or json.' } })
    }
    try {
      const content = exportConsolidationAdmin(projectDir, format)
      reply.header('content-type', format === 'json' ? 'application/json; charset=utf-8' : 'text/markdown; charset=utf-8')
      return reply.send(content)
    } catch (err) {
      if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      throw err
    }
  })
  app.get<{ Querystring: { status?: string; module?: string; query?: string } }>(
    '/api/v1/admin/work-items',
    async (request) => {
      try {
        const { status, module, query } = request.query
        return getWorkItemsList(projectDir, { status, module, query })
      } catch (err) {
        if (err instanceof CoreError) {
          return { error: { code: err.code, message: err.message } }
        }
        throw err
      }
    },
  )
  // Write operations (VS-099). Each maps CoreError codes to the right HTTP status; a failed write
  // never returns a partial artifact (Core writes atomically).
  const writeHandler = <T>(reply: import('fastify').FastifyReply, fn: () => T) => {
    try {
      return fn()
    } catch (err) {
      if (err instanceof CoreError) {
        return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      }
      throw err
    }
  }

  app.get('/api/v1/admin/work-items-capture', coreRoute(() => getCaptureDefinition()))

  app.post('/api/v1/admin/work-items', async (request, reply) => {
    const parsed = WorkItemCreateWithAnswersSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Intent and type are required.' } })
    return writeHandler(reply, () => createWorkItemAdmin(projectDir, parsed.data))
  })

  app.get<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/edit', async (request, reply) => {
    return writeHandler(reply, () => getWorkItemEdit(projectDir, request.params.workItemId))
  })

  app.put<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId', async (request, reply) => {
    const parsed = WorkItemUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A Work Item model and expectedRevision are required.' } })
    return writeHandler(reply, () => updateWorkItemAdmin(projectDir, request.params.workItemId, parsed.data))
  })

  app.put<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/assignments', async (request, reply) => {
    const parsed = WorkItemAssignmentsSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Owners, contributors and expectedRevision are required.' } })
    return writeHandler(reply, () => updateWorkItemAssignmentsAdmin(projectDir, request.params.workItemId, parsed.data))
  })

  app.post<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/validate', async (request, reply) => {
    return writeHandler(reply, () => validateWorkItemAdmin(projectDir, request.params.workItemId))
  })

  app.post<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/transitions/ready', async (request, reply) => {
    const parsed = WorkItemTransitionSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'expectedRevision is required.' } })
    return writeHandler(reply, () => transitionWorkItemAdmin(projectDir, request.params.workItemId, 'ready', parsed.data.expectedRevision))
  })

  app.post<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/transitions/draft', async (request, reply) => {
    const parsed = WorkItemTransitionSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'expectedRevision is required.' } })
    return writeHandler(reply, () => transitionWorkItemAdmin(projectDir, request.params.workItemId, 'draft', parsed.data.expectedRevision))
  })

  // Refinement handoff (VS-099.1). Read-only: refinement happens externally, next to the
  // repository, in a Kaddo-enabled agent. Admin only produces the copyable instructions.
  app.get<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/refinement-handoff', async (request, reply) => {
    try {
      return getRefinementHandoff(projectDir, request.params.workItemId)
    } catch (err) {
      if (err instanceof CoreError) {
        return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      }
      throw err
    }
  })

  app.get<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId', async (request, reply) => {
    try {
      return getWorkItemDetail(projectDir, request.params.workItemId)
    } catch (err) {
      if (err instanceof CoreError) {
        let code = 500
        if (err.code === 'WORK_ITEM_NOT_FOUND') code = 404
        else if (err.code === 'INVALID_WORK_ITEM_ID') code = 400
        return reply.code(code).send({ error: { code: err.code, message: err.message } })
      }
      throw err
    }
  })
  app.get<{ Params: { workItemId: string } }>('/api/v1/admin/work-items/:workItemId/collaboration', async (request, reply) => {
    try {
      return await getWorkItemCollaborationAdmin(projectDir, request.params.workItemId)
    } catch (err) {
      if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      throw err
    }
  })
  app.get('/api/v1/admin/work-items/collaboration-index', async (_request, reply) => {
    try { return await getWorkItemsCollaborationAdmin(projectDir) } catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/initiatives/:id/collaboration', async (request, reply) => {
    try { return await getInitiativeCollaborationAdmin(projectDir, request.params.id) } catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/epics/:id/collaboration', async (request, reply) => {
    try { return await getEpicCollaborationAdmin(projectDir, request.params.id) } catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/planning/plans/:id/collaboration', async (request, reply) => {
    try { return await getPlanCollaborationAdmin(projectDir, request.params.id) } catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  // Initiatives (WI-022)
  app.get('/api/v1/admin/initiatives', coreRoute(getInitiativesListAdmin))
  app.post('/api/v1/admin/initiatives', async (request, reply) => {
    const parsed = InitiativeCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A title is required.' } })
    return writeHandler(reply, () => createInitiativeAdmin(projectDir, parsed.data))
  })
  app.get<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId', async (request, reply) => {
    return writeHandler(reply, () => getInitiativeDetailAdmin(projectDir, request.params.initiativeId))
  })
  app.put<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId', async (request, reply) => {
    const parsed = InitiativeUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid initiative update.' } })
    return writeHandler(reply, () => updateInitiativeAdmin(projectDir, request.params.initiativeId, parsed.data))
  })
  // Candidate management (WI-079): add / edit / remove (justified) / materialize.
  app.post<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId/candidates', async (request, reply) => {
    const parsed = InitiativeCandidateCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A candidate title is required.' } })
    return writeHandler(reply, () => addInitiativeCandidateAdmin(projectDir, request.params.initiativeId, parsed.data))
  })
  app.put<{ Params: { initiativeId: string; candidateId: string } }>('/api/v1/admin/initiatives/:initiativeId/candidates/:candidateId', async (request, reply) => {
    const parsed = InitiativeCandidateUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid candidate update.' } })
    return writeHandler(reply, () => updateInitiativeCandidateAdmin(projectDir, request.params.initiativeId, request.params.candidateId, parsed.data))
  })
  app.delete<{ Params: { initiativeId: string; candidateId: string } }>('/api/v1/admin/initiatives/:initiativeId/candidates/:candidateId', async (request, reply) => {
    const parsed = InitiativeCandidateRemoveSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A justification is required to remove a candidate.' } })
    return writeHandler(reply, () => removeInitiativeCandidateAdmin(projectDir, request.params.initiativeId, request.params.candidateId, parsed.data.reason))
  })
  app.post<{ Params: { initiativeId: string; candidateId: string } }>('/api/v1/admin/initiatives/:initiativeId/candidates/:candidateId/materialize', async (request, reply) => {
    return writeHandler(reply, () => materializeInitiativeCandidateAdmin(projectDir, request.params.initiativeId, request.params.candidateId))
  })
  // Evidence-based completion (WI-079): readiness, record outcome evidence, complete (gated).
  app.get<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId/completion', async (request, reply) => {
    return writeHandler(reply, () => getInitiativeCompletionAdmin(projectDir, request.params.initiativeId))
  })
  app.post<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId/evidence', async (request, reply) => {
    const parsed = InitiativeEvidenceSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A criterion and status are required.' } })
    return writeHandler(reply, () => recordInitiativeEvidenceAdmin(projectDir, request.params.initiativeId, parsed.data))
  })
  app.post<{ Params: { initiativeId: string } }>('/api/v1/admin/initiatives/:initiativeId/complete', async (request, reply) => {
    const parsed = InitiativeCompleteSchema.safeParse(request.body ?? {})
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid completion request.' } })
    return writeHandler(reply, () => completeInitiativeAdmin(projectDir, request.params.initiativeId, parsed.data))
  })

  // Project Resources (WI-039): list/detail + CRUD, all via the Core contract.
  app.get('/api/v1/admin/resources', coreRoute(getResourcesAdmin))
  app.post('/api/v1/admin/resources', async (request, reply) => {
    const parsed = ResourceCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A resource title and type are required.' } })
    return writeHandler(reply, () => createResourceAdmin(projectDir, parsed.data))
  })
  app.get<{ Params: { resourceId: string } }>('/api/v1/admin/resources/:resourceId', async (request, reply) => {
    return writeHandler(reply, () => getResourceDetailAdmin(projectDir, request.params.resourceId))
  })
  app.put<{ Params: { resourceId: string } }>('/api/v1/admin/resources/:resourceId', async (request, reply) => {
    const parsed = ResourceUpdateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'Invalid resource update.' } })
    return writeHandler(reply, () => updateResourceAdmin(projectDir, request.params.resourceId, parsed.data))
  })
  app.delete<{ Params: { resourceId: string }; Querystring: { confirm?: string } }>('/api/v1/admin/resources/:resourceId', async (request, reply) => {
    const confirm = request.query.confirm === 'true'
    return writeHandler(reply, () => deleteResourceAdmin(projectDir, request.params.resourceId, confirm))
  })

  app.get('/api/v1/admin/deprecations', coreRoute(getDeprecationsAdmin))
  // Capture a single deprecation INTENT (WI-056): title + purpose -> draft plan, zero targets.
  app.post('/api/v1/admin/deprecations', async (request, reply) => {
    const parsed = DeprecationCreateSchema.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A deprecation title is required.' } })
    return writeHandler(reply, () => createDeprecationAdmin(projectDir, parsed.data))
  })
  app.get<{ Params: { planId: string } }>('/api/v1/admin/deprecations/:planId', async (request, reply) =>
    writeHandler(reply, () => getDeprecationPlanAdmin(projectDir, request.params.planId)),
  )
  app.get<{ Params: { planId: string; targetId: string } }>('/api/v1/admin/deprecations/:planId/targets/:targetId', async (request, reply) =>
    writeHandler(reply, () => getDeprecationTargetAdmin(projectDir, request.params.planId, request.params.targetId)),
  )

  app.get('/api/v1/admin/modules', coreRoute(getModules))
  // WI-118 — module detail (context & architecture); 404 when the id is unknown.
  app.get<{ Params: { id: string } }>('/api/v1/admin/modules/:id', async (request, reply) => {
    const detail = getModuleDetail(projectDir, request.params.id)
    if (!detail) return reply.code(404).send({ error: { code: 'MODULE_NOT_FOUND', message: `Module "${request.params.id}" is not mapped in .kaddo/modules.yml.` } })
    return detail
  })
  app.get('/api/v1/admin/readiness', coreRoute(getProjectReadiness))
  app.get('/api/v1/admin/route', coreRoute(getProjectRoute))
  app.get('/api/v1/admin/findings', coreRoute(getFindings))
  app.get('/api/v1/admin/system', coreRoute(getSystemMap))
  app.get('/api/v1/admin/system/topology-handoff', coreRoute(getTopologyHandoff))

  // Integrations (VS-102 + VS-103). Reads are safe; writes are covered by the same-origin guard.
  // No secrets ever cross this boundary — only configured/not-configured status.
  const asyncCore = async <T>(reply: import('fastify').FastifyReply, fn: () => Promise<T>) => {
    try {
      return await fn()
    } catch (err) {
      if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      throw err
    }
  }
  app.get('/api/v1/admin/integrations', coreRoute(getIntegrations))
  app.get('/api/v1/admin/integrations/types', coreRoute(() => getAvailableIntegrationTypesAdmin()))
  app.get<{ Params: { id: string } }>('/api/v1/admin/integrations/:id', async (request, reply) => {
    try { return getIntegrationDetail(projectDir, request.params.id) }
    catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  app.get<{ Params: { id: string } }>('/api/v1/admin/integrations/:id/secrets', async (request, reply) =>
    asyncCore(reply, () => getIntegrationSecretStatusAdmin(projectDir, request.params.id)),
  )
  app.get<{ Params: { id: string } }>('/api/v1/admin/integrations/:id/status', async (request, reply) =>
    asyncCore(reply, () => getIntegrationStatus(projectDir, request.params.id)),
  )
  // VS-103 write operations
  app.post<{ Body: { id: string; adapter: string; enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> } }>(
    '/api/v1/admin/integrations',
    async (request, reply) => {
      const { id, adapter, enabled, config, secrets } = request.body ?? {} as Record<string, unknown>
      if (!id || !adapter) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'id and adapter are required.' } })
      return writeHandler(reply, () => createIntegrationAdmin(projectDir, { id, adapter, enabled, config, secrets }))
    },
  )
  app.put<{ Params: { id: string }; Body: { enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string> } }>(
    '/api/v1/admin/integrations/:id',
    async (request, reply) => writeHandler(reply, () => updateIntegrationAdmin(projectDir, request.params.id, request.body ?? {})),
  )
  app.delete<{ Params: { id: string } }>('/api/v1/admin/integrations/:id', async (request, reply) => {
    try {
      deleteIntegrationAdmin(projectDir, request.params.id)
      return { ok: true }
    } catch (err) {
      if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } })
      throw err
    }
  })
  app.post<{ Params: { id: string } }>('/api/v1/admin/integrations/:id/enable', async (request, reply) =>
    writeHandler(reply, () => enableIntegrationAdmin(projectDir, request.params.id)),
  )
  app.post<{ Params: { id: string } }>('/api/v1/admin/integrations/:id/disable', async (request, reply) =>
    writeHandler(reply, () => disableIntegrationAdmin(projectDir, request.params.id)),
  )
  app.post<{ Params: { id: string; name: string }; Body: { value: string } }>(
    '/api/v1/admin/integrations/:id/secrets/:name',
    async (request, reply) => {
      const { value } = request.body ?? {} as Record<string, unknown>
      if (!value || typeof value !== 'string') return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A secret value is required.' } })
      return asyncCore(reply, async () => {
        await setIntegrationSecretAdmin(projectDir, request.params.id, request.params.name, value)
        return { ok: true }
      })
    },
  )
  app.delete<{ Params: { id: string; name: string } }>('/api/v1/admin/integrations/:id/secrets/:name', async (request, reply) =>
    asyncCore(reply, async () => {
      await removeIntegrationSecretAdmin(projectDir, request.params.id, request.params.name)
      return { ok: true }
    }),
  )
  app.get<{ Params: { id: string }; Querystring: { cursor?: string; pageSize?: string; projects?: string; statuses?: string; types?: string; labels?: string; assignees?: string; search?: string } }>(
    '/api/v1/admin/integrations/:id/work-items',
    async (request, reply) => {
      const q = request.query
      const filters: Record<string, unknown> = {}
      if (q.projects) filters.projects = q.projects.split(',')
      if (q.statuses) filters.statuses = q.statuses.split(',')
      if (q.types) filters.types = q.types.split(',')
      if (q.labels) filters.labels = q.labels.split(',')
      if (q.assignees) filters.assignees = q.assignees.split(',')
      if (q.search) filters.search = q.search
      return asyncCore(reply, () => getExternalWorkItems(projectDir, request.params.id, {
        cursor: q.cursor,
        pageSize: q.pageSize ? Number.parseInt(q.pageSize, 10) : undefined,
        filters: Object.keys(filters).length ? filters as import('@kaddo/cli/core').ExternalWorkItemFilters : undefined,
      }))
    },
  )
  app.get<{ Params: { id: string; externalId: string }; Querystring: { type?: string } }>(
    '/api/v1/admin/integrations/:id/work-items/:externalId',
    async (request, reply) => asyncCore(reply, () => getExternalWorkItemDetail(projectDir, request.params.id, request.params.externalId)),
  )
  app.get<{ Params: { id: string; externalId: string }; Querystring: { type?: string } }>(
    '/api/v1/admin/integrations/:id/work-items/:externalId/import-preview',
    async (request, reply) => asyncCore(reply, () => previewIntegrationImport(projectDir, request.params.id, request.params.externalId, { type: request.query.type })),
  )
  app.post<{ Params: { id: string; externalId: string }; Body: { type?: string } }>(
    '/api/v1/admin/integrations/:id/work-items/:externalId/import',
    async (request, reply) => {
      const type = request.body?.type
      if (!type) return reply.code(400).send({ error: { code: 'INVALID_INPUT', message: 'A Kaddo Work Item type is required to import.' } })
      return asyncCore(reply, () => importIntegrationWorkItem(projectDir, request.params.id, request.params.externalId, { type }))
    },
  )
  // VS-104: Discovery — query all enabled integrations in parallel
  app.get<{ Querystring: { projects?: string; statuses?: string; types?: string; labels?: string; assignees?: string; search?: string; pageSize?: string; integrationIds?: string; cursors?: string } }>(
    '/api/v1/admin/integrations/discover',
    async (request, reply) => {
      const q = request.query
      const filters: Record<string, unknown> = {}
      if (q.projects) filters.projects = q.projects.split(',')
      if (q.statuses) filters.statuses = q.statuses.split(',')
      if (q.types) filters.types = q.types.split(',')
      if (q.labels) filters.labels = q.labels.split(',')
      if (q.assignees) filters.assignees = q.assignees.split(',')
      if (q.search) filters.search = q.search
      let cursors: Record<string, string> | undefined
      if (q.cursors) { try { cursors = JSON.parse(q.cursors) } catch {} }
      return asyncCore(reply, () => discoverExternalWorkItemsAdmin(projectDir, {
        filters: Object.keys(filters).length ? filters as import('@kaddo/cli/core').ExternalWorkItemFilters : undefined,
        pageSize: q.pageSize ? Number.parseInt(q.pageSize, 10) : undefined,
        integrationIds: q.integrationIds ? q.integrationIds.split(',') : undefined,
        cursors,
      }))
    },
  )
  // VS-104: Integration filter management
  app.get<{ Params: { id: string } }>('/api/v1/admin/integrations/:id/filters', async (request, reply) => {
    try { return getIntegrationFiltersAdmin(projectDir, request.params.id) }
    catch (err) { if (err instanceof CoreError) return reply.code(statusForCode(err.code)).send({ error: { code: err.code, message: err.message } }); throw err }
  })
  app.put<{ Params: { id: string }; Body: import('@kaddo/cli/core').ExternalWorkItemFilters }>(
    '/api/v1/admin/integrations/:id/filters',
    async (request, reply) => writeHandler(reply, () => updateIntegrationFiltersAdmin(projectDir, request.params.id, request.body ?? {})),
  )

  app.get('/api/v1/admin/knowledge/inventory', coreRoute(getKnowledgeInventory))
  app.get<{ Params: { artifactId: string } }>('/api/v1/admin/knowledge/artifact/:artifactId', async (request) => {
    try {
      return getKnowledgeArtifactDetail(projectDir, request.params.artifactId)
    } catch (err) {
      if (err instanceof CoreError) {
        return { error: { code: err.code, message: err.message } }
      }
      throw err
    }
  })

  // Register static routes after API routes. This prevents the SPA fallback from
  // treating nested API resources (such as /reports/:kind) as frontend paths.
  if (staticDir) {
    await app.register(fastifyStatic, {
      root: path.resolve(staticDir),
      prefix: '/',
      wildcard: false,
    })
  }

  // SPA fallback: serve index.html for non-API, non-static routes
  if (staticDir) {
    app.setNotFoundHandler(async (_request, reply) => {
      return reply.sendFile('index.html')
    })
  }

  return {
    app,
    sessionId,
    sessionManager,
    start: async () => {
      await app.listen({ host, port })
      return `http://${host}:${port}`
    },
    stop: async () => {
      sessionManager.invalidateAll()
      await app.close()
      await storage.close()
    },
  }
}
