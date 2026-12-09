// MCP server wiring (VS-057). The only module that depends on the MCP SDK. It binds the SDK-free
// resource/tool/prompt builders to an McpServer. Everything stays read-only.

import { createRequire } from 'node:module'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { RESOURCES } from './resources.js'
import { listPrompts, getPrompt } from './prompts.js'
import {
  projectStatus,
  listWorkItemsTool,
  getWorkItem,
  markWorkItemReady,
  listCapsulesTool,
  getCapsuleTool,
  listAgentsTool,
  getAgentPromptTool,
  listGraphHints,
  listSkillsTool,
  getSkillTool,
  importWorkItemTool,
  implementationHandoffTool,
  auditHandoffTool,
  auditIngestTool,
  auditConsultativeReportTool,
  auditRecommendTool,
  auditProposeTool,
  collectEvidenceTool,
  verifyWorkItemTool,
  telemetryStatusTool,
  setTelemetryConsentTool,
  listResourcesTool,
  getResourceTool,
  createResourceTool,
  updateResourceTool,
  deleteResourceTool,
  listDeprecationsTool,
  getDeprecationTool,
  planDeprecationTool,
  analyzeDeprecationTool,
  createDeprecationTool,
  addDeprecationTargetTool,
  updateDeprecationTargetTool,
  removeDeprecationTargetTool,
  preparePocReportTool,
  persistPocReportTool,
  type ToolResult,
} from './tools.js'
import { listSkills, getSkill } from './skills.js'
import {
  modulesListTool,
  getModuleContextTool,
  validateWorkItemModulesTool,
  getWorkItemContextTool,
  suggestBranchStrategyTool,
  exportCapsuleTool,
  modulesDiscoverTool,
} from './multirepo.js'
import {
  systemSearchTool,
  systemNodeTool,
  systemNeighborsTool,
  systemPathsTool,
  systemImpactCandidatesTool,
} from './system.js'
import {
  integrationsListTool,
  integrationsStatusTool,
  integrationsWorkItemsTool,
  integrationsWorkItemTool,
} from './integrations.js'
import {
  generateContext,
  generateExplain,
  generateUnderstand,
  generateGraph,
  generateConsolidationPlan,
  generateCapsuleDraft,
  generateImpactReport,
  generateSavingsReport,
  generateDriftReport,
  generateQuestionsReport,
  type GenerateResult,
} from './generate.js'
import { assertKaddoProject, KaddoMcpError } from './project.js'
import { getConsentState, isDeferralActive, consentNotice, loadConfig } from '@kaddo/cli/core'
import {
  listInitiativesTool,
  getInitiativeTool,
  getInitiativeContextTool,
  getInitiativeProgressTool,
  createInitiativeTool,
  updateInitiativeTool,
  addInitiativeCandidateTool,
  materializeInitiativeCandidateTool,
  addInitiativeExternalLinkTool,
  suggestInitiativeForExternalItemTool,
  analyzeInitiativeTool,
  completeInitiativeTool,
  recordInitiativeEvidenceTool,
  updateCandidateTool,
  removeCandidateTool,
} from './initiatives.js'
import {
  listPlansTool, getPlanTool, getPlanProgressTool,
  listEpicsTool, getEpicTool, getEpicProgressTool, validatePlanningTool,
  createPlanTool, createEpicTool, associateInitiativeTool,
  verifyPlanTool, verifyEpicTool, recordPlanEvidenceTool, recordEpicEvidenceTool,
  transitionPlanTool, transitionEpicTool, completePlanTool, completeEpicTool,
} from './planning.js'
import { getWorkItemCollaborationTool, getPlanningCollaborationTool } from './collaboration.js'

export const SERVER_NAME = 'kaddo'
// Read the version from package.json at runtime so it never drifts from the published version.
const require = createRequire(import.meta.url)
export const SERVER_VERSION = (require('../package.json') as { version: string }).version

function toolText(result: ToolResult) {
  if (!result.ok) {
    return { content: [{ type: 'text' as const, text: result.message }], isError: true }
  }
  const text = typeof result.data === 'string' ? result.data : JSON.stringify(result.data, null, 2)
  return { content: [{ type: 'text' as const, text }] }
}

/** Run a read function under the Kaddo-project guard; map KaddoMcpError to a ToolResult. */
function guarded(root: string, fn: () => ToolResult): ToolResult {
  try {
    assertKaddoProject(root)
    return fn()
  } catch (err) {
    if (err instanceof KaddoMcpError) return { ok: false, message: err.message }
    throw err
  }
}

/** Async variant of `guarded` for tools that perform I/O (e.g. external integration reads). */
async function guardedAsync(root: string, fn: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    assertKaddoProject(root)
    return await fn()
  } catch (err) {
    if (err instanceof KaddoMcpError) return { ok: false, message: err.message }
    throw err
  }
}

/** Run a derived-generation tool under the project guard; map errors to MCP tool content. */
function generated(root: string, label: string, fn: () => GenerateResult) {
  try {
    assertKaddoProject(root)
    const result = fn()
    return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] }
  } catch (err) {
    const message = err instanceof KaddoMcpError ? err.message : `Could not ${label}. ${String(err)}`
    return { content: [{ type: 'text' as const, text: message }], isError: true }
  }
}

const DERIVED_NOTE =
  'Writes only derived files under .kaddo/. Does not modify knowledge, source code, external context or git.'

export function createServer(root: string): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION })

  // --- Resources ---
  for (const r of RESOURCES) {
    server.registerResource(
      r.name,
      r.uri,
      { title: r.name, description: r.description, mimeType: r.mimeType },
      async (uri) => {
        try {
          assertKaddoProject(root)
        } catch (err) {
          const message = err instanceof KaddoMcpError ? err.message : String(err)
          return { contents: [{ uri: uri.href, text: message, mimeType: 'text/plain' }] }
        }
        const parts = r.read(root)
        return { contents: parts.map((p) => ({ uri: p.uri, text: p.text, mimeType: p.mimeType })) }
      }
    )
  }

  // --- Tools (read-only) ---
  server.registerTool(
    'kaddo_get_work_item_collaboration',
    {
      title: 'Get Work Item collaboration',
      description: 'Read declared owners/contributors and bounded local Git evidence. Git is strictly read-only; observed authors never alter assignments.',
      inputSchema: { id: z.string() },
    },
    async (args) => toolText(await guardedAsync(root, () => getWorkItemCollaborationTool(root, args.id)))
  )
  for (const [kind, label] of [['initiative', 'Initiative'], ['epic', 'Epic'], ['plan', 'Delivery Plan']] as const) {
    server.registerTool(
      `kaddo_get_${kind}_collaboration`,
      { title: `Get ${label} collaboration`, description: `Read declared responsibility and bounded, read-only Git evidence aggregated for a ${kind}. Observed authors never alter assignments.`, inputSchema: { id: z.string().min(1) } },
      async (args) => toolText(await guardedAsync(root, () => getPlanningCollaborationTool(root, kind, args.id)))
    )
  }

  server.registerTool(
    'kaddo_project_status',
    { title: 'Kaddo project status', description: 'Compact project status (state, phase, work items, ownership, graph quality, capsules).', inputSchema: {} },
    async () => {
      const result = guarded(root, () => projectStatus(root))
      if (result.ok) {
        const config = loadConfig(root)
        if (getConsentState(config) === 'unset' && !isDeferralActive(root)) {
          (result.data as Record<string, unknown>).telemetryNotice = consentNotice()
        }
      }
      return toolText(result)
    }
  )

  server.registerTool(
    'kaddo_list_work_items',
    {
      title: 'List Work Items',
      description: 'List Work Items with optional status/type/knowledge_level filters.',
      inputSchema: {
        status: z.string().optional(),
        type: z.string().optional(),
        knowledge_level: z.string().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => listWorkItemsTool(root, args)))
  )

  server.registerTool(
    'kaddo_get_work_item',
    { title: 'Get Work Item', description: 'Get a Work Item by ID (summary + full markdown).', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getWorkItem(root, args.id)))
  )

  server.registerTool(
    'kaddo_mark_work_item_ready',
    {
      title: 'Mark Work Item ready',
      description: 'Assess whether a draft Work Item is ready for implementation. Without confirm, returns a preview with readiness warnings. With confirm=true, transitions the Work Item from draft to ready.',
      inputSchema: { id: z.string(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => markWorkItemReady(root, args.id, args.confirm)))
  )

  server.registerTool(
    'kaddo_prepare_poc_report',
    {
      title: 'Prepare final POC report context',
      description: 'Build a deterministic, source-attributed POC report context. Does not call an LLM or write a report.',
      inputSchema: {},
    },
    async () => toolText(guarded(root, () => preparePocReportTool(root)))
  )

  server.registerTool(
    'kaddo_persist_poc_report',
    {
      title: 'Persist confirmed final POC report',
      description: 'Preview a proposed final POC report by default. With confirm=true, persist the next immutable version. Never provide credential values.',
      inputSchema: { proposal: z.string(), confirm: z.boolean().optional(), force: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => persistPocReportTool(root, args.proposal, args.confirm, args.force)))
  )

  server.registerTool(
    'kaddo_list_resources',
    { title: 'List Project Resources', description: 'List external systems the project uses (databases, cloud, APIs…), read-only, no secrets.', inputSchema: {} },
    async () => toolText(guarded(root, () => listResourcesTool(root)))
  )

  server.registerTool(
    'kaddo_get_resource',
    { title: 'Get Project Resource', description: 'Get one Project Resource by ID: purpose, environments, access interfaces, boundaries and auth references (never values).', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getResourceTool(root, args.id)))
  )

  const resourceFields = {
    title: z.string().optional(),
    resource_type: z.string().optional(),
    provider: z.string().optional(),
    environments: z.array(z.string()).optional(),
    scope: z.string().optional(),
    module: z.string().optional(),
    modules: z.array(z.string()).optional(),
    purpose: z.string().optional(),
    access_interfaces: z.array(z.object({
      type: z.string(),
      tool: z.string().optional(),
      provider: z.string().optional(),
      purpose: z.string().optional(),
      operations: z.array(z.string()).optional(),
      environments: z.array(z.string()).optional(),
      constraints: z.string().optional(),
    })).optional(),
    authentication: z.object({ mode: z.string().optional(), refs: z.array(z.string()).optional() }).optional(),
  }

  server.registerTool(
    'kaddo_create_resource',
    {
      title: 'Create Project Resource',
      description: 'Propose creating a Project Resource. Without confirm, returns a preview + validation findings (writes nothing). With confirm=true, Core persists it as Markdown. Never include credential values — only reference names.',
      inputSchema: { ...resourceFields, confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => createResourceTool(root, args, args.confirm)))
  )

  server.registerTool(
    'kaddo_update_resource',
    {
      title: 'Update Project Resource',
      description: 'Propose updating a Project Resource (no-lossy). Without confirm, returns a preview; with confirm=true, Core applies it. Never include credential values.',
      inputSchema: { id: z.string(), ...resourceFields, confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => updateResourceTool(root, args.id, args, args.confirm)))
  )

  server.registerTool(
    'kaddo_delete_resource',
    {
      title: 'Delete Project Resource',
      description: 'Delete a Project Resource. Without confirm, returns what references it (writes nothing); with confirm=true, Core removes only the resource — references in other artifacts are left intact.',
      inputSchema: { id: z.string(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => deleteResourceTool(root, args.id, args.confirm)))
  )

  // --- Controlled Deprecation (WI-049) ---
  server.registerTool(
    'kaddo_list_deprecations',
    { title: 'List Deprecation Plans', description: 'List Controlled Deprecation Plans under knowledge/legacy/deprecations/ (read-only).', inputSchema: {} },
    async () => toolText(guarded(root, () => listDeprecationsTool(root)))
  )

  server.registerTool(
    'kaddo_get_deprecation',
    { title: 'Get Deprecation Plan', description: 'Get one Deprecation Plan by ID: purpose, typed targets, lifecycle and per-environment state.', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getDeprecationTool(root, args.id)))
  )

  server.registerTool(
    'kaddo_plan_deprecation',
    { title: 'Deprecation Removal Waves', description: 'Derive the dependency-ordered removal waves (dependents first) and blocked targets for a plan. Explainable, not a manual priority.', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => planDeprecationTool(root, args.id)))
  )

  server.registerTool(
    'kaddo_analyze_deprecation',
    { title: 'Analyze Deprecation Plan', description: 'Per-target unused-confidence from usage evidence + removal eligibility. Absence of a reference is never treated as no-usage; removal always requires human confirmation.', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => analyzeDeprecationTool(root, args.id)))
  )

  const targetFields = {
    id: z.string().optional(),
    type: z.string().optional(),
    locator: z.string().optional(),
    title: z.string().optional(),
    lifecycle: z.string().optional(),
    environments: z.record(z.string()).optional(),
    assessment: z.object({ unusedConfidence: z.string().optional(), blastRadius: z.string().optional(), reversibility: z.string().optional() }).optional(),
    dependsOnRemoval: z.array(z.string()).optional(),
    resource: z.string().optional(),
    module: z.string().optional(),
  }

  server.registerTool(
    'kaddo_create_deprecation',
    {
      title: 'Create Deprecation Plan',
      description: 'Propose creating a Deprecation Plan. Without confirm, returns a preview (writes nothing); with confirm=true, Core persists it as Markdown.',
      inputSchema: { title: z.string().optional(), purpose: z.string().optional(), status: z.string().optional(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => createDeprecationTool(root, args, args.confirm)))
  )

  server.registerTool(
    'kaddo_add_deprecation_target',
    {
      title: 'Add Deprecation Target',
      description: 'Propose adding a typed target to a plan. Without confirm, returns a preview + validation findings; with confirm=true, Core appends it (no-lossy).',
      inputSchema: { planId: z.string(), ...targetFields, confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => addDeprecationTargetTool(root, args.planId, args, args.confirm)))
  )

  server.registerTool(
    'kaddo_update_deprecation_target',
    {
      title: 'Update Deprecation Target',
      description: 'Propose updating a target in place (no-lossy). Without confirm, returns a preview; with confirm=true, Core applies it.',
      inputSchema: { planId: z.string(), targetId: z.string(), ...targetFields, confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => updateDeprecationTargetTool(root, args.planId, args.targetId, args, args.confirm)))
  )

  server.registerTool(
    'kaddo_remove_deprecation_target',
    {
      title: 'Remove Deprecation Target',
      description: 'Remove a target. Without confirm, returns what depends on it (writes nothing); with confirm=true, Core removes it — dependents’ depends_on_removal are left intact.',
      inputSchema: { planId: z.string(), targetId: z.string(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => removeDeprecationTargetTool(root, args.planId, args.targetId, args.confirm)))
  )

  server.registerTool(
    'kaddo_list_capsules',
    { title: 'List Knowledge Capsules', description: 'List registered external Knowledge Capsules.', inputSchema: {} },
    async () => toolText(guarded(root, () => listCapsulesTool(root)))
  )

  server.registerTool(
    'kaddo_get_capsule',
    { title: 'Get Knowledge Capsule', description: 'Get an external Knowledge Capsule by ID.', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getCapsuleTool(root, args.id)))
  )

  server.registerTool(
    'kaddo_list_agents',
    { title: 'List agents', description: 'List installed agent prompts.', inputSchema: {} },
    async () => toolText(guarded(root, () => listAgentsTool(root)))
  )

  server.registerTool(
    'kaddo_get_agent_prompt',
    { title: 'Get agent prompt', description: 'Get an installed agent prompt by name.', inputSchema: { name: z.string() } },
    async (args) => toolText(guarded(root, () => getAgentPromptTool(root, args.name)))
  )

  server.registerTool(
    'kaddo_list_graph_hints',
    {
      title: 'List graph hints',
      description: 'List knowledge-graph relationship hints with optional filters.',
      inputSchema: {
        artifact_type: z.string().optional(),
        severity: z.string().optional(),
        active_only: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => listGraphHints(root, args)))
  )

  server.registerTool(
    'kaddo_list_skills',
    { title: 'List skills', description: 'List installed reusable skills.', inputSchema: {} },
    async () => toolText(guarded(root, () => listSkillsTool(root)))
  )
  server.registerTool(
    'kaddo_get_skill',
    { title: 'Get skill', description: 'Get an installed reusable skill by id.', inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getSkillTool(root, args.id)))
  )

  // --- Multirepo tools (read-only) — VS-092 ---
  server.registerTool(
    'kaddo_modules_list',
    {
      title: 'List multirepo modules',
      description: 'List mapped modules and their Kaddo configuration status. Only works from a core repository.',
      inputSchema: { includeWarnings: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => modulesListTool(root, args)))
  )

  server.registerTool(
    'kaddo_get_module_context',
    {
      title: 'Get module context',
      description: 'Get the local knowledge context (module-context.md, tech files) for a mapped module.',
      inputSchema: {
        module: z.string(),
        includeTech: z.boolean().optional(),
        includeWarnings: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => getModuleContextTool(root, args)))
  )

  server.registerTool(
    'kaddo_validate_work_item_modules',
    {
      title: 'Validate Work Item modules',
      description: 'Validate that a Work Item has coherent affected_modules and sufficient cross-repo ownership.',
      inputSchema: { workItemId: z.string() },
    },
    async (args) => toolText(guarded(root, () => validateWorkItemModulesTool(root, args)))
  )

  server.registerTool(
    'kaddo_get_work_item_context',
    {
      title: 'Get Work Item context',
      description: 'Composite context for implementing a multirepo Work Item: WI details, affected module contexts, ownership, branch strategy.',
      inputSchema: {
        workItemId: z.string(),
        includeModuleContexts: z.boolean().optional(),
        includeBranchStrategy: z.boolean().optional(),
        includeGuardExpectations: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => getWorkItemContextTool(root, args)))
  )

  server.registerTool(
    'kaddo_suggest_branch_strategy',
    {
      title: 'Suggest branch strategy',
      description: 'Suggest branch names, commit messages, and a checklist for a multirepo Work Item. Does NOT execute git.',
      inputSchema: { workItemId: z.string() },
    },
    async (args) => toolText(guarded(root, () => suggestBranchStrategyTool(root, args)))
  )

  server.registerTool(
    'kaddo_export_capsule',
    {
      title: 'Export Knowledge Capsule',
      description: 'Export a Knowledge Capsule as a derived artifact under .kaddo/exports/. Supports scope=system (from core) and module=<id> (from core or module).',
      inputSchema: {
        scope: z.string().optional(),
        module: z.string().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => exportCapsuleTool(root, args)))
  )

  server.registerTool(
    'kaddo_modules_discover',
    {
      title: 'Discover multirepo modules',
      description: 'Discover sibling repositories configured as Kaddo modules. Does not persist without apply+confirm. Core only.',
      inputSchema: {
        apply: z.boolean().optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => modulesDiscoverTool(root, args)))
  )

  // --- System Graph traversal (read-only, VS-101) ---
  const CANDIDATE_DESC =
    'Read-only. Results are IMPACT CANDIDATES to inspect in the repository, never confirmed scope; a missing edge does not mean no impact.'
  server.registerTool(
    'kaddo_system_search',
    {
      title: 'Search system entities',
      description: `Search the semantic system topology by label / kind / module / purpose (concepts before implementation). ${CANDIDATE_DESC}`,
      inputSchema: { query: z.string() },
    },
    async (args) => toolText(guarded(root, () => systemSearchTool(root, args)))
  )
  server.registerTool(
    'kaddo_system_node',
    {
      title: 'Get system entity context',
      description: `Resolve one system entity plus its incoming and outgoing relationships. ${CANDIDATE_DESC}`,
      inputSchema: { nodeId: z.string() },
    },
    async (args) => toolText(guarded(root, () => systemNodeTool(root, args)))
  )
  server.registerTool(
    'kaddo_system_neighbors',
    {
      title: 'Get bounded system neighborhood',
      description: `Bounded BFS neighborhood around a seed entity (maxDepth/maxNodes, optional relationshipTypes/moduleId). Reports truncation. ${CANDIDATE_DESC}`,
      inputSchema: {
        nodeId: z.string(),
        maxDepth: z.number().int().positive().optional(),
        maxNodes: z.number().int().positive().optional(),
        relationshipTypes: z.array(z.string()).optional(),
        moduleId: z.string().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => systemNeighborsTool(root, args)))
  )
  server.registerTool(
    'kaddo_system_paths',
    {
      title: 'Find system paths',
      description: `Directed, acyclic, bounded paths between two system entities. ${CANDIDATE_DESC}`,
      inputSchema: { from: z.string(), to: z.string(), maxDepth: z.number().int().positive().optional() },
    },
    async (args) => toolText(guarded(root, () => systemPathsTool(root, args)))
  )
  server.registerTool(
    'kaddo_system_impact_candidates',
    {
      title: 'Get graph-assisted impact candidates',
      description:
        `Graph-assisted IMPACT CANDIDATES reachable from one or more seed entities, with reasons and graph paths. ` +
        `Widens what to investigate before deciding scope; it never decides scope, mutates the Work Item, runs an LLM or touches git. ${CANDIDATE_DESC}`,
      inputSchema: {
        seeds: z.array(z.string()),
        maxDepth: z.number().int().positive().optional(),
        maxNodes: z.number().int().positive().optional(),
        relationshipTypes: z.array(z.string()).optional(),
        moduleId: z.string().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => systemImpactCandidatesTool(root, args)))
  )

  // --- Integrations (read-only, VS-102) ---
  const INTEGRATION_READ_NOTE =
    'Read-only. Reading external items never creates a Kaddo Work Item; import is a separate, human-confirmed action.'
  server.registerTool(
    'kaddo_integrations_list',
    { title: 'List integrations', description: `List configured external-work-system integrations and their capabilities. ${INTEGRATION_READ_NOTE}`, inputSchema: {} },
    async () => toolText(guarded(root, () => integrationsListTool(root)))
  )
  server.registerTool(
    'kaddo_integrations_status',
    {
      title: 'Integration status',
      description: `Verify integrations and report connection status (available/unauthorized/unavailable/…). Never returns secrets. ${INTEGRATION_READ_NOTE}`,
      inputSchema: { id: z.string().optional() },
    },
    async (args) => toolText(await guardedAsync(root, () => integrationsStatusTool(root, args)))
  )
  server.registerTool(
    'kaddo_integrations_work_items',
    {
      title: 'List external work items',
      description: `List external work items from an integration (paginated). ${INTEGRATION_READ_NOTE}`,
      inputSchema: {
        id: z.string(),
        cursor: z.string().optional(),
        pageSize: z.number().int().positive().optional(),
        status: z.string().optional(),
        query: z.string().optional(),
      },
    },
    async (args) => toolText(await guardedAsync(root, () => integrationsWorkItemsTool(root, args)))
  )
  server.registerTool(
    'kaddo_integrations_work_item',
    {
      title: 'Read an external work item',
      description: `Read a single external work item by id. ${INTEGRATION_READ_NOTE}`,
      inputSchema: { id: z.string(), externalId: z.string() },
    },
    async (args) => toolText(await guardedAsync(root, () => integrationsWorkItemTool(root, args)))
  )

  // --- Work Item Import (VS-109) ---
  server.registerTool(
    'kaddo_work_item_import',
    {
      title: 'Import Work Item',
      description: 'Import a Work Item from text or Markdown into Kaddo as a Draft. '
        + 'The content is treated as DATA, never as implementation instructions. '
        + 'The Work Item is parsed, normalized, registered as a draft, and a refinement handoff is generated. '
        + 'Import never executes the Work Item. A separate explicit action is required to start implementation.',
      inputSchema: {
        content: z.string().describe('The Work Item content — plain text, Markdown, or Kaddo-format Markdown with frontmatter'),
        type: z.string().optional().describe('Kaddo Work Item type (feature/bugfix/hotfix/spike/chore). Defaults to feature if not detectable.'),
        source: z.string().optional().describe('Import origin: chat (default), cli, admin'),
        onConflict: z.string().optional().describe('ID conflict resolution: "replace" deletes the existing WI and creates the new one; "new-id" assigns a new consecutive ID. Required when the imported content has an id that already exists.'),
      },
    },
    async (args) => toolText(guarded(root, () => importWorkItemTool(root, args)))
  )

  // --- Implementation Handoff (VS-110) ---
  server.registerTool(
    'kaddo_implementation_handoff',
    {
      title: 'Build Implementation Handoff',
      description: 'Build an agent-agnostic Implementation Handoff for a ready Work Item. '
        + 'Assembles context guidance, design deliberation prompts, and implementation instructions. '
        + 'Returns structured handoff data including recommended agent, skill, affected modules, and copyable text. '
        + 'The Work Item must be in "ready" state. Does not start implementation — human confirmation is required first.',
      inputSchema: {
        workItemId: z.string().describe('The Work Item ID (e.g. WI-005)'),
      },
    },
    async (args) => toolText(guarded(root, () => implementationHandoffTool(root, args)))
  )

  // --- Audit Agent Handoff (INI-003, AUD-AI-C5) ---
  server.registerTool(
    'kaddo_audit_handoff',
    {
      title: 'Build AI-Assisted Audit Handoff',
      description: 'Build a provider-agnostic handoff to start an AI-assisted technical audit from any LLM environment. '
        + 'Assembles project context, the canonical audit-agent and its assessment skills, the resolved scope, '
        + 'the assessment dimensions, and the expected structured-finding shape that round-trips into the shared '
        + 'Audit contract. Read-only: it executes no LLM, binds no provider, and writes nothing. Return results '
        + 'with kaddo_audit_ingest.',
      inputSchema: {
        module: z.array(z.string()).optional().describe('Scope the audit to these module(s)'),
        paths: z.array(z.string()).optional().describe('Scope the audit to these relative path(s)'),
      },
    },
    async (args) => toolText(guarded(root, () => auditHandoffTool(root, args)))
  )

  const agentFindingSchema = z.object({
    category: z.string(),
    title: z.string(),
    description: z.string().optional(),
    location: z.object({ file: z.string().optional(), line: z.number().optional(), symbol: z.string().optional() }).optional(),
    evidence: z.string(),
    provenance: z.string().optional(),
    severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
    confidence: z.enum(['confirmed', 'likely', 'inferred']),
    technicalImpact: z.string().optional(),
    operationalImpact: z.string().optional(),
    recommendation: z.string(),
    effort: z.string().optional(),
    references: z.object({ adrs: z.array(z.string()).optional(), capabilities: z.array(z.string()).optional(), workItems: z.array(z.string()).optional() }).optional(),
    fingerprint: z.string().optional(),
    limits: z.string().optional(),
  })
  server.registerTool(
    'kaddo_audit_ingest',
    {
      title: 'Ingest Audit Agent Findings',
      description: 'Receive the audit-agent\'s structured findings into the shared Audit contract and persist a '
        + 'derived run under .kaddo/audits/. Findings are validated and normalized; an AI finding NEVER '
        + 'auto-becomes confirmed (it starts open and its confidence is never promoted), and coverage gaps make '
        + 'the run partial. Invalid findings and dedup collisions are surfaced, not silently dropped. Review the '
        + 'result with the audit report surfaces. A derived write, never canonical knowledge.',
      inputSchema: {
        findings: z.array(agentFindingSchema).describe('The structured findings produced by the audit-agent'),
        module: z.array(z.string()).optional().describe('Scope recorded for the run'),
        paths: z.array(z.string()).optional().describe('Scope recorded for the run'),
        agentName: z.string().optional().describe('Agent name recorded in provenance (default: audit-agent)'),
        notEvaluated: z.array(z.string()).optional().describe('Areas/dimensions the agent explicitly did not assess'),
        mergeWithRunId: z.string().optional().describe('Merge against a prior run\'s findings (first occurrence wins)'),
      },
    },
    async (args) => toolText(guarded(root, () => auditIngestTool(root, args)))
  )

  // --- Consultative Technical Assessment Report (INI-003, AUD-AI-C6) ---
  server.registerTool(
    'kaddo_audit_report_consultative',
    {
      title: 'Consultative Technical Assessment Report',
      description: 'Render the consultative technical assessment report for a persisted audit run (by id, or the '
        + 'latest): Executive Summary, a per-dimension Technical Assessment, facts vs inferences, Risks, '
        + 'coverage-backed Strengths, and Assessment Limitations. Read-only: it consumes a built run, never '
        + 're-analyzes, executes no LLM, writes nothing, and emits NO single global grade. Agent findings keep '
        + 'their confidence (never promoted); a partial run is marked as incomplete coverage.',
      inputSchema: {
        id: z.string().optional().describe('Audit run id (e.g. AUD-003); defaults to the latest run'),
      },
    },
    async (args) => toolText(guarded(root, () => auditConsultativeReportTool(root, args)))
  )

  // --- Evidence-Based Remediation Recommendations (INI-003, AUD-AI-C7) ---
  server.registerTool(
    'kaddo_audit_recommend',
    {
      title: 'Evidence-Based Remediation Recommendations',
      description: 'Turn a persisted audit run\'s validated findings (by id, or the latest) into prioritized, '
        + 'evidence-based remediation recommendations. Each keeps the finding\'s evidence and provenance and '
        + 'traces back to its findingId; type is `implementation` (confirmed) or `investigation` (likely/'
        + 'inferred — verify before acting); priority (P1–P5) derives from severity; effort is passed through '
        + 'or "not estimated". Read-only: no re-analysis, no LLM, no single global grade, and it NEVER '
        + 'materializes or mutates Planning (that is a separate, human-approved step).',
      inputSchema: {
        id: z.string().optional().describe('Audit run id (e.g. AUD-003); defaults to the latest run'),
      },
    },
    async (args) => toolText(guarded(root, () => auditRecommendTool(root, args)))
  )

  server.registerTool(
    'kaddo_audit_propose',
    {
      title: 'Progressive Planning Integration',
      description: 'Turn a persisted audit run\'s remediation recommendations (by id, or the latest) into a '
        + 'reviewable Planning integration proposal. Each recommendation is classified as `already-linked` '
        + '(approved Work Item links exist), `link-existing` (a human-gated `kaddo audit link` to suggested '
        + 'Work Items) or `new-candidate` (a reviewable Work Item Candidate payload). Type (implementation/'
        + 'investigation) and priority (from severity) are inherited unchanged; evidence and provenance are '
        + 'preserved with traceability to the findingId. Read-only: it NEVER creates or modifies a canonical '
        + 'Planning artifact and NEVER applies a link — it emits the proposal plus the exact canonical commands '
        + 'a human runs to materialize.',
      inputSchema: {
        id: z.string().optional().describe('Audit run id (e.g. AUD-003); defaults to the latest run'),
        initiative: z.string().optional().describe('Proposed target Initiative for new candidates (suggestion only, never written)'),
        epic: z.string().optional().describe('Proposed target Epic (suggestion only, never written)'),
      },
    },
    async (args) => toolText(guarded(root, () => auditProposeTool(root, args)))
  )

  // --- Evidence & Verification (VS-111) ---
  const evidenceRepoSchema = z.object({
    repoId: z.string(),
    role: z.string().optional(),
    changedPaths: z.array(z.string()),
    validations: z.array(z.object({
      command: z.string(),
      status: z.enum(['passed', 'failed', 'skipped', 'error']),
      reason: z.string().optional(),
    })),
    migrations: z.array(z.object({
      id: z.string(),
      environment: z.string(),
      status: z.string(),
      reason: z.string().optional(),
    })).optional(),
  })
  const acVerificationSchema = z.object({
    criterion: z.string(),
    status: z.enum(['passed', 'failed', 'not-verified', 'manual-review-required']),
    evidence: z.string().optional(),
    reference: z.string().optional(),
    method: z.enum(['automated', 'manual']).optional(),
  })
  const evidenceInputSchema = z.object({
    repos: z.array(evidenceRepoSchema),
    summary: z.string().optional(),
    deviations: z.array(z.string()).optional(),
    issues: z.array(z.string()).optional(),
    knowledgeGaps: z.array(z.string()).optional(),
    acVerifications: z.array(acVerificationSchema),
  })

  server.registerTool(
    'kaddo_collect_evidence',
    {
      title: 'Collect Implementation Evidence',
      description: 'Collect structured evidence of what changed during implementation of an in-progress Work Item. '
        + 'Accepts repository changes, validations, and AC verifications. Returns structured evidence ready for frontmatter.',
      inputSchema: {
        workItemId: z.string().describe('The Work Item ID (e.g. WI-005)'),
        evidence: evidenceInputSchema,
      },
    },
    async (args) => toolText(guarded(root, () => collectEvidenceTool(root, args)))
  )

  server.registerTool(
    'kaddo_verify_work_item',
    {
      title: 'Verify Work Item',
      description: 'Verify implementation evidence, acceptance criteria, release gates, and completion exceptions for an in-progress Work Item. '
        + 'Returns a verification result with AC status, findings, and a completion decision (READY_TO_COMPLETE, NEEDS_WORK, BLOCKED, READY_WITH_EXCEPTIONS).',
      inputSchema: {
        workItemId: z.string().describe('The Work Item ID (e.g. WI-005)'),
        evidence: evidenceInputSchema,
      },
    },
    async (args) => toolText(guarded(root, () => verifyWorkItemTool(root, args)))
  )

  // --- Initiatives (WI-019) ---
  const INITIATIVE_READ_NOTE =
    'Read-only. Initiatives are an optional outcome/traceability layer over Work Items; a Work Item never requires one.'
  server.registerTool(
    'kaddo_list_initiatives',
    { title: 'List initiatives', description: `List initiatives with planning coverage and delivery progress. ${INITIATIVE_READ_NOTE}`, inputSchema: {} },
    async () => toolText(guarded(root, () => listInitiativesTool(root)))
  )
  server.registerTool(
    'kaddo_get_initiative',
    { title: 'Get initiative', description: `Get one initiative: metadata, candidates and body. ${INITIATIVE_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getInitiativeTool(root, args.id)))
  )
  server.registerTool(
    'kaddo_get_initiative_context',
    {
      title: 'Get initiative context',
      description: `Focused, initiative-scoped context for analysis: the initiative, progress, candidates (materialized/pending), associated Work Items and external links. Does NOT load the whole project. ${INITIATIVE_READ_NOTE}`,
      inputSchema: { id: z.string() },
    },
    async (args) => toolText(guarded(root, () => getInitiativeContextTool(root, args.id)))
  )
  server.registerTool(
    'kaddo_get_initiative_progress',
    { title: 'Get initiative progress', description: `Planning coverage (candidates materialized/total) and delivery progress (Work Items by lifecycle state). ${INITIATIVE_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getInitiativeProgressTool(root, args.id)))
  )

  // --- Delivery Planning: Plans and Epics (WI-074) ---
  const PLANNING_READ_NOTE =
    'Read-only. Plans and Epics are an OPTIONAL planning layer; progress is derived from real Work Item state and never auto-completes.'
  const PLANNING_WRITE_NOTE =
    'Without confirm=true returns a preview. With confirm=true applies the change. Writes only under knowledge/delivery/; never changes another element lifecycle, never infers responsibility from Git.'
  server.registerTool('kaddo_list_plans', { title: 'List delivery plans', description: `List delivery plans with milestone count, epics and delivery progress. ${PLANNING_READ_NOTE}`, inputSchema: {} },
    async () => toolText(guarded(root, () => listPlansTool(root))))
  server.registerTool('kaddo_get_plan', { title: 'Get delivery plan', description: `Get one plan: objective, milestones, dependencies, success criteria and its epics. ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getPlanTool(root, args.id))))
  server.registerTool('kaddo_get_plan_progress', { title: 'Get plan progress', description: `Planning coverage, delivery progress and completion readiness for a plan. ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getPlanProgressTool(root, args.id))))
  server.registerTool('kaddo_list_epics', { title: 'List epics', description: `List epics with their plan/milestone and delivery progress. ${PLANNING_READ_NOTE}`, inputSchema: {} },
    async () => toolText(guarded(root, () => listEpicsTool(root))))
  server.registerTool('kaddo_get_epic', { title: 'Get epic', description: `Get one epic: outcome, plan/milestone, dependencies, initiatives and work items (derived). ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getEpicTool(root, args.id))))
  server.registerTool('kaddo_get_epic_progress', { title: 'Get epic progress', description: `Planning coverage, delivery progress, completion readiness AND a deterministic recommended next step for an epic (e.g. create or associate an Initiative before materializing Work Items). Use the \`recommendation\` field to guide decomposition — do not infer the next step from counters alone. ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => getEpicProgressTool(root, args.id))))
  server.registerTool('kaddo_validate_planning', { title: 'Validate planning graph', description: `Deterministic validation: invalid references, dependency cycles, duplicate milestones and pending dependencies. ${PLANNING_READ_NOTE}`, inputSchema: {} },
    async () => toolText(guarded(root, () => validatePlanningTool(root))))
  server.registerTool('kaddo_create_plan', { title: 'Create delivery plan', description: `Create a new delivery plan. ${PLANNING_WRITE_NOTE}`, inputSchema: { title: z.string(), objective: z.string().optional(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => createPlanTool(root, args))))
  server.registerTool('kaddo_create_epic', { title: 'Create epic', description: `Create a new epic, optionally in a plan/milestone (validated). ${PLANNING_WRITE_NOTE}`, inputSchema: { title: z.string(), plan: z.string().optional(), milestone: z.string().optional(), outcome: z.string().optional(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => createEpicTool(root, args))))
  server.registerTool('kaddo_associate_initiative_epic', { title: 'Associate initiative with epic', description: `Associate an existing Initiative with an Epic (validated). ${PLANNING_WRITE_NOTE}`, inputSchema: { epic: z.string(), initiative: z.string(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => associateInitiativeTool(root, args))))

  // --- Evidence-based lifecycle & completion (WI-078) ---
  const EVIDENCE_IN = { id: z.string(), criterion: z.string(), status: z.string().optional(), evidence: z.string().optional(), reference: z.string().optional(), method: z.string().optional(), verifiedBy: z.string().optional(), confirm: z.boolean().optional() }
  server.registerTool('kaddo_verify_plan', { title: 'Verify plan outcome', description: `Evidence-based completion readiness of a Plan: success criteria, milestone exit criteria, dependencies and reasons. ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => verifyPlanTool(root, args.id))))
  server.registerTool('kaddo_verify_epic', { title: 'Verify epic outcome', description: `Evidence-based completion readiness of an Epic: success criteria, delivery, dependencies and reasons. ${PLANNING_READ_NOTE}`, inputSchema: { id: z.string() } },
    async (args) => toolText(guarded(root, () => verifyEpicTool(root, args.id))))
  server.registerTool('kaddo_record_plan_evidence', { title: 'Record plan evidence', description: `Record outcome (or milestone exit) verification evidence for one declared criterion. ${PLANNING_WRITE_NOTE}`, inputSchema: { ...EVIDENCE_IN, milestone: z.string().optional() } },
    async (args) => toolText(guarded(root, () => recordPlanEvidenceTool(root, args))))
  server.registerTool('kaddo_record_epic_evidence', { title: 'Record epic evidence', description: `Record outcome verification evidence for one declared success criterion. ${PLANNING_WRITE_NOTE}`, inputSchema: EVIDENCE_IN },
    async (args) => toolText(guarded(root, () => recordEpicEvidenceTool(root, args))))
  server.registerTool('kaddo_transition_plan', { title: 'Transition plan', description: `Transition a Delivery Plan (start/cancel). Completion uses kaddo_complete_plan. ${PLANNING_WRITE_NOTE}`, inputSchema: { id: z.string(), to: z.string(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => transitionPlanTool(root, args))))
  server.registerTool('kaddo_transition_epic', { title: 'Transition epic', description: `Transition an Epic (start/cancel). Completion uses kaddo_complete_epic. ${PLANNING_WRITE_NOTE}`, inputSchema: { id: z.string(), to: z.string(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => transitionEpicTool(root, args))))
  server.registerTool('kaddo_complete_plan', { title: 'Complete plan', description: `Review readiness, then (confirm=true) record a human completion decision for a Plan. Never completes automatically; confirm is not itself proof of human approval. ${PLANNING_WRITE_NOTE}`, inputSchema: { id: z.string(), decidedBy: z.string().optional(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => completePlanTool(root, args))))
  server.registerTool('kaddo_complete_epic', { title: 'Complete epic', description: `Review readiness, then (confirm=true) record a human completion decision for an Epic. Never completes automatically; confirm is not itself proof of human approval. ${PLANNING_WRITE_NOTE}`, inputSchema: { id: z.string(), decidedBy: z.string().optional(), confirm: z.boolean().optional() } },
    async (args) => toolText(guarded(root, () => completeEpicTool(root, args))))

  const INITIATIVE_WRITE_NOTE =
    'Without confirm=true returns a preview. With confirm=true applies the change. Writes only under knowledge/delivery/.'
  server.registerTool(
    'kaddo_create_initiative',
    {
      title: 'Create initiative',
      description: `Create a new initiative. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        title: z.string(),
        domains: z.array(z.string()).optional(),
        relatedCapabilities: z.array(z.string()).optional(),
        horizon: z.string().optional(),
        priority: z.string().optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => createInitiativeTool(root, args)))
  )
  server.registerTool(
    'kaddo_update_initiative',
    {
      title: 'Update initiative',
      description: `Update an initiative's status (valid lifecycle transitions only) or non-lifecycle fields. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        id: z.string(),
        status: z.enum(['planned', 'in-progress', 'completed', 'deferred', 'cancelled']).optional(),
        title: z.string().optional(),
        horizon: z.string().optional(),
        priority: z.string().optional(),
        domains: z.array(z.string()).optional(),
        relatedCapabilities: z.array(z.string()).optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => updateInitiativeTool(root, args)))
  )
  server.registerTool(
    'kaddo_add_initiative_candidate',
    {
      title: 'Add initiative candidate',
      description: `Add a Work Item candidate to an initiative (not yet materialized). ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        id: z.string(),
        title: z.string(),
        type: z.string().optional(),
        suggestedKnowledgeLevel: z.string().optional(),
        expectedValue: z.string().optional(),
        notes: z.string().optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => addInitiativeCandidateTool(root, args)))
  )
  server.registerTool(
    'kaddo_materialize_initiative_candidate',
    {
      title: 'Materialize initiative candidate',
      description: `Materialize an initiative candidate into a draft Work Item associated via \`initiative: INI-xxx\`. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: { id: z.string(), candidateId: z.string(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => materializeInitiativeCandidateTool(root, args)))
  )
  server.registerTool(
    'kaddo_add_initiative_external_link',
    {
      title: 'Add initiative external link',
      description: `Add a provider-neutral external planning reference (Jira/ADO/GitHub/…) to an initiative. An external status is stored as a signal only and never changes the Initiative lifecycle. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        id: z.string(),
        integration: z.string(),
        externalId: z.string(),
        externalType: z.string().optional(),
        url: z.string().optional(),
        externalStatus: z.string().optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => addInitiativeExternalLinkTool(root, args)))
  )
  server.registerTool(
    'kaddo_suggest_initiative_for_external_item',
    {
      title: 'Suggest initiative for external item',
      description: `Given an external planning item (e.g. an imported Work Item's parent epic), suggest Initiatives whose external links reference it. Suggestion only — association requires human confirmation. ${INITIATIVE_READ_NOTE}`,
      inputSchema: { integration: z.string(), externalId: z.string() },
    },
    async (args) => toolText(guarded(root, () => suggestInitiativeForExternalItemTool(root, args)))
  )
  server.registerTool(
    'kaddo_analyze_initiative',
    {
      title: 'Analyze initiative',
      description: `Read-only gap analysis: success-criteria coverage, pending candidates, delivery status, grounded findings, and the Initiative's own pending candidates as suggestions. Never invents work. ${INITIATIVE_READ_NOTE}`,
      inputSchema: { id: z.string() },
    },
    async (args) => toolText(guarded(root, () => analyzeInitiativeTool(root, args.id)))
  )
  server.registerTool(
    'kaddo_complete_initiative',
    {
      title: 'Complete initiative',
      description: `Human-gated, evidence-based completion. Without confirm returns readiness (does NOT complete). With confirm=true routes through the gated path: if readiness is not READY_* Core refuses — a Markdown checkbox is not evidence and cannot be bypassed. Record outcome evidence first. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: { id: z.string(), confirm: z.boolean().optional(), decidedBy: z.string().optional() },
    },
    async (args) => toolText(guarded(root, () => completeInitiativeTool(root, args)))
  )
  server.registerTool(
    'kaddo_record_initiative_evidence',
    {
      title: 'Record initiative outcome evidence',
      description: `Record outcome evidence for one declared success criterion (preview/confirm). The criterion text must match the Initiative's "## Success Criteria"; undeclared criteria are rejected. Evidence is what moves an Initiative toward READY. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        id: z.string(),
        criterion: z.string(),
        status: z.enum(['passed', 'failed', 'not-verified', 'manual-review-required']),
        evidence: z.string().optional(),
        reference: z.string().optional(),
        method: z.enum(['automated', 'manual']).optional(),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => recordInitiativeEvidenceTool(root, args)))
  )
  server.registerTool(
    'kaddo_update_initiative_candidate',
    {
      title: 'Update initiative candidate',
      description: `Edit a pending candidate (title, type, expected value, notes). Its id, source signals and provenance are preserved; materialized candidates are rejected. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: {
        id: z.string(),
        candidateId: z.string(),
        patch: z.object({
          title: z.string().optional(),
          type: z.string().optional(),
          suggestedKnowledgeLevel: z.string().optional(),
          expectedValue: z.string().optional(),
          notes: z.string().optional(),
        }),
        confirm: z.boolean().optional(),
      },
    },
    async (args) => toolText(guarded(root, () => updateCandidateTool(root, args)))
  )
  server.registerTool(
    'kaddo_remove_initiative_candidate',
    {
      title: 'Remove initiative candidate',
      description: `Remove a pending candidate with a logged justification (never silently; the id is retired, never reused). Materialized candidates are rejected. ${INITIATIVE_WRITE_NOTE}`,
      inputSchema: { id: z.string(), candidateId: z.string(), reason: z.string(), confirm: z.boolean().optional() },
    },
    async (args) => toolText(guarded(root, () => removeCandidateTool(root, args)))
  )

  // --- Telemetry (WI-016) ---
  server.registerTool(
    'kaddo_telemetry_status',
    {
      title: 'Telemetry status',
      description: 'Read-only telemetry consent state, registration status, and pending events. Includes a consent notice when telemetry has not been configured.',
      inputSchema: {},
    },
    async () => toolText(guarded(root, () => telemetryStatusTool(root)))
  )

  server.registerTool(
    'kaddo_set_telemetry_consent',
    {
      title: 'Set telemetry consent',
      description: 'Set telemetry consent to enabled, disabled, or not-now (defer 24h). '
        + 'Without confirm=true returns a preview of the action. With confirm=true applies the change. '
        + 'Writes only .kaddo/config.yml (consent field).',
      inputSchema: {
        consent: z.enum(['enabled', 'disabled', 'not-now']).describe('Consent decision: enable telemetry, disable it, or defer for 24 hours'),
        confirm: z.boolean().optional().describe('Must be true to apply the change'),
      },
    },
    async (args) => toolText(guarded(root, () => setTelemetryConsentTool(root, args)))
  )

  // --- Per-skill resources (kaddo://skills/<id>) — VS-059 ---
  let installedSkills: ReturnType<typeof listSkills> = []
  try {
    assertKaddoProject(root)
    installedSkills = listSkills(root)
  } catch {
    installedSkills = []
  }
  for (const s of installedSkills) {
    server.registerResource(
      `skill: ${s.id}`,
      `kaddo://skills/${s.id}`,
      { title: s.title, description: `Reusable skill "${s.id}" (${s.group}).`, mimeType: 'text/markdown' },
      async (uri) => {
        const full = getSkill(root, s.id)
        return {
          contents: [
            { uri: uri.href, text: full?.content ?? `Skill "${s.id}" not found.`, mimeType: 'text/markdown' },
          ],
        }
      }
    )
  }

  // --- Derived tools (write only under .kaddo/) — VS-058 ---
  server.registerTool(
    'kaddo_generate_context',
    { title: 'Generate context pack', description: `Regenerate .kaddo/context-pack.md + .json. ${DERIVED_NOTE}`, inputSchema: {} },
    async () => generated(root, 'generate context pack', () => generateContext(root))
  )
  server.registerTool(
    'kaddo_generate_explain',
    { title: 'Generate explain', description: `Regenerate .kaddo/explain.md + .json. ${DERIVED_NOTE}`, inputSchema: {} },
    async () => generated(root, 'generate explain', () => generateExplain(root))
  )
  server.registerTool(
    'kaddo_generate_understand',
    { title: 'Generate understand', description: `Regenerate .kaddo/understand.md. ${DERIVED_NOTE}`, inputSchema: {} },
    async () => generated(root, 'generate understand', () => generateUnderstand(root))
  )
  server.registerTool(
    'kaddo_generate_graph',
    {
      title: 'Generate knowledge graph',
      description: `Regenerate .kaddo/graph.json/.mmd + graph-hints.md/.json. scope: active (default) or all. ${DERIVED_NOTE}`,
      inputSchema: { scope: z.enum(['active', 'all']).optional() },
    },
    async (args) => generated(root, 'generate knowledge graph', () => generateGraph(root, args.scope ?? 'active'))
  )
  server.registerTool(
    'kaddo_generate_consolidation_plan',
    {
      title: 'Generate knowledge consolidation plan',
      description: `Analyze canonical knowledge and write .kaddo/consolidation-plan.md/.json — a reviewable projection of consolidation opportunities (redundancy, unincorporated learning, fragmentation, relationships, potential inconsistencies, organization). Deterministic: facts are "observed"; anything needing judgement is a "suggested" candidate flagged for semantic review. Optional layer (business|product|tech|delivery) or module scope. ${DERIVED_NOTE}`,
      inputSchema: { layer: z.string().optional(), module: z.string().optional() },
    },
    async (args) =>
      generated(root, 'generate consolidation plan', () =>
        generateConsolidationPlan(root, { layer: args.layer, module: args.module })
      )
  )
  server.registerTool(
    'kaddo_generate_impact_report',
    {
      title: 'Generate impact report',
      description: `Write the Knowledge Impact Report under .kaddo/reports/. format: markdown (default) or json; scope: active or all (default all). ${DERIVED_NOTE}`,
      inputSchema: {
        format: z.enum(['markdown', 'json']).optional(),
        scope: z.enum(['active', 'all']).optional(),
        output: z.string().optional(),
      },
    },
    async (args) =>
      generated(root, 'generate impact report', () =>
        generateImpactReport(root, { format: args.format, scope: args.scope, output: args.output })
      )
  )

  server.registerTool(
    'kaddo_generate_savings_report',
    {
      title: 'Generate savings report',
      description: `Write the Estimated Savings Report under .kaddo/reports/. format: markdown (default) or json; scope: active or all (default all). Evidence-based estimates, not exact ROI. ${DERIVED_NOTE}`,
      inputSchema: {
        format: z.enum(['markdown', 'json']).optional(),
        scope: z.enum(['active', 'all']).optional(),
        output: z.string().optional(),
      },
    },
    async (args) =>
      generated(root, 'generate savings report', () =>
        generateSavingsReport(root, { format: args.format, scope: args.scope, output: args.output })
      )
  )

  server.registerTool(
    'kaddo_generate_drift_report',
    {
      title: 'Generate drift report',
      description: `Write the Drift Trend Report under .kaddo/reports/ from recorded guard history. format: markdown (default) or json. Does NOT record guard runs. ${DERIVED_NOTE}`,
      inputSchema: {
        format: z.enum(['markdown', 'json']).optional(),
        output: z.string().optional(),
      },
    },
    async (args) =>
      generated(root, 'generate drift report', () =>
        generateDriftReport(root, { format: args.format, output: args.output })
      )
  )

  server.registerTool(
    'kaddo_generate_questions_report',
    {
      title: 'Generate open-questions report',
      description: `Write the Open Questions readiness report under .kaddo/reports/ (classifies blocking/important/deferred). Does NOT resolve questions. ${DERIVED_NOTE}`,
      inputSchema: {
        format: z.enum(['markdown', 'json']).optional(),
        output: z.string().optional(),
      },
    },
    async (args) =>
      generated(root, 'generate open-questions report', () =>
        generateQuestionsReport(root, { format: args.format, output: args.output })
      )
  )

  server.registerTool(
    'kaddo_generate_capsule_draft',
    { title: 'Generate capsule draft', description: `Write a capsule DRAFT under .kaddo/exports/ (never registers it). ${DERIVED_NOTE}`, inputSchema: {} },
    async () => generated(root, 'generate capsule draft', () => generateCapsuleDraft(root))
  )

  // --- Prompts (installed agent prompts) ---
  let prompts: ReturnType<typeof listPrompts> = []
  try {
    assertKaddoProject(root)
    prompts = listPrompts(root)
  } catch {
    prompts = []
  }
  for (const p of prompts) {
    server.registerPrompt(
      p.name,
      { title: p.name, description: p.description },
      async () => {
        const full = getPrompt(root, p.name)
        const content = full?.content ?? `Agent "${p.name}" is not installed.`
        return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text: content } }] }
      }
    )
  }

  // Installed skills are also exposed as reusable prompts (VS-059).
  for (const s of installedSkills) {
    server.registerPrompt(
      `skill-${s.id}`,
      { title: s.title, description: `Reusable skill "${s.id}" (${s.group}).` },
      async () => {
        const full = getSkill(root, s.id)
        const content = full?.content ?? `Skill "${s.id}" is not installed.`
        return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text: content } }] }
      }
    )
  }

  return server
}
