// Knowledge Graph Export (VS-055).
//
// Kaddo already captures connected knowledge across Markdown, front matter, Work Items, ADRs,
// roadmap, ownership and Knowledge Capsules — but only implicitly. `buildGraph` makes those
// connections explicit as a lightweight, file-based knowledge graph (NOT a graph database).
//
// Deterministic: it reads only knowledge artifacts and the external registry — never `src/`, never
// source code content, never secrets — and never calls an LLM.

import { exists, readFile, join } from '../utils/fs.js'
import { discoverKnowledge, type KnowledgeArtifact } from '../services/knowledge-artifacts.js'
import { loadExternalRegistry } from './capsule.js'
import { isActiveState } from './lifecycle.js'
import { discoverInitiatives } from './initiative.js'
import { discoverDeliveryPlans, discoverEpics } from './delivery-planning.js'
import { getResources, parseWorkItemResources } from './resources.js'
import { getDeprecationPlan, getDeprecationPlans, parseWorkItemDeprecationTargets } from './deprecation.js'
import type { KaddoConfig } from './config.js'

const KNOWLEDGE = 'knowledge'

/** Work Item → Project Resource edge type, by the relationship role (WI-033). */
const RESOURCE_ROLE_EDGE: Record<string, GraphEdgeType> = {
  affected: 'affects',
  implementation: 'uses',
  validation: 'validates_with',
  delivery: 'delivers_through',
}

export type GraphScope = 'active' | 'all'

export type GraphNodeType =
  | 'business'
  | 'product'
  | 'tech'
  | 'delivery'
  | 'capability'
  | 'decision'
  | 'work-item'
  | 'code-glob'
  | 'module'
  | 'initiative'
  | 'roadmap-candidate'
  | 'knowledge-capsule'
  | 'external-item'
  | 'project'
  | 'project-resource'
  | 'deprecation-plan'
  | 'deprecation-target'
  | 'delivery-plan'
  | 'epic'
  | 'milestone'

export type GraphEdgeType =
  | 'informs'
  | 'belongs_to'
  | 'materialized_as'
  | 'owns'
  | 'implements'
  | 'depends_on'
  | 'governs'
  | 'provides_external_context'
  | 'uses_external_knowledge'
  | 'targets'
  | 'references_external'
  // Work Item ↔ Project Resource, by role (WI-033).
  | 'affects'
  | 'uses'
  | 'validates_with'
  | 'delivers_through'
  | 'depends_on_removal'

export type GraphNode = {
  id: string
  type: GraphNodeType
  label: string
  path?: string
  status?: string
  knowledge_level?: string
}

export type GraphEdge = { from: string; to: string; type: GraphEdgeType }

export type KnowledgeGraph = {
  generated_at: string
  project: { name: string; state: string; structure: string }
  /** Which Work Item statuses this graph includes (VS-060). */
  scope: GraphScope
  /** Human explanation of why this scope produced what it did. */
  scope_reason: string
  included_statuses: string[]
  excluded_statuses: string[]
  nodes: GraphNode[]
  edges: GraphEdge[]
}

/** Work Item statuses each scope includes/excludes (VS-060). Archived is excluded by default. */
export const ACTIVE_STATUSES = ['draft', 'ready', 'in-progress', 'blocked']
export const ALL_STATUSES = ['draft', 'ready', 'in-progress', 'blocked', 'completed']

export function scopeStatuses(scope: GraphScope): { included: string[]; excluded: string[] } {
  return scope === 'all'
    ? { included: ALL_STATUSES, excluded: ['archived'] }
    : { included: ACTIVE_STATUSES, excluded: ['completed', 'archived'] }
}

function toPosix(p: string): string {
  return p.replaceAll('\\', '/')
}

function slug(s: string): string {
  return s.trim().toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-+|-+$/g, '')
}

function isAdr(a: KnowledgeArtifact): boolean {
  return toPosix(a.filePath).includes('/tech/decisions/') && Boolean(a.type)
}

/**
 * Build the lightweight knowledge graph from existing artifacts. Pure: takes the project dir and
 * a loaded config; never mutates anything.
 */
export function buildGraph(
  dir: string,
  config: KaddoConfig,
  opts: { scope?: GraphScope } = {},
  now: Date = new Date()
): KnowledgeGraph {
  const scope: GraphScope = opts.scope ?? 'active'
  const nodes = new Map<string, GraphNode>()
  const edges: GraphEdge[] = []
  const edgeKeys = new Set<string>()

  const addNode = (node: GraphNode) => {
    if (!nodes.has(node.id)) nodes.set(node.id, node)
  }
  const addEdge = (from: string, to: string, type: GraphEdgeType) => {
    const key = `${from}|${to}|${type}`
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    edges.push({ from, to, type })
  }

  // --- Knowledge-layer nodes + informs chain (business → product → tech → delivery) ---
  const layerDocs: { id: string; type: GraphNodeType; label: string; files: string[] }[] = [
    { id: 'business:business', type: 'business', label: 'Business', files: ['business/business.md'] },
    { id: 'product:product', type: 'product', label: 'Product', files: ['product/product.md', 'product/capabilities.md'] },
    { id: 'tech:tech', type: 'tech', label: 'Tech', files: ['tech/current-state.md', 'tech/codebase.md'] },
    { id: 'delivery:delivery', type: 'delivery', label: 'Delivery', files: ['delivery/roadmap.md'] },
  ]
  const presentLayers: string[] = []
  for (const layer of layerDocs) {
    const path = layer.files.map((f) => `${KNOWLEDGE}/${f}`).find((rel) => exists(join(dir, rel)))
    if (path) {
      addNode({ id: layer.id, type: layer.type, label: layer.label, path })
      presentLayers.push(layer.id)
    }
  }
  for (let i = 0; i < presentLayers.length - 1; i++) {
    addEdge(presentLayers[i], presentLayers[i + 1], 'informs')
  }

  // --- Work Items (+ code, capabilities, decisions, initiative, candidate) ---
  const all = discoverKnowledge(dir)
  const workItems = all.filter((a) => a.isWorkItem)
  const { included, excluded } = scopeStatuses(scope)
  const includedSet = new Set(included)
  const activeWICount = workItems.filter((a) => a.lifecycle && isActiveState(a.lifecycle)).length
  // Active scope: only active statuses. All scope: every status except archived.
  const selectedWIs = workItems.filter((a) => a.lifecycle && includedSet.has(a.lifecycle))

  // --- Initiatives (first-class, WI-021) + capability / external-item / candidate edges ---
  // Added before the Work Item loop so the full Initiative node (path/status) wins over the
  // minimal node a Work Item's `initiative` reference would otherwise create. Node ids are keyed
  // by slug(ini.id) so an existing `belongs_to` edge from a materialized Work Item resolves here.
  for (const ini of discoverInitiatives(dir)) {
    const iniNodeId = `initiative:${slug(ini.id) || ini.id}`
    addNode({
      id: iniNodeId,
      type: 'initiative',
      label: `${ini.id} ${ini.title}`.trim(),
      path: ini.relPath,
      status: ini.status,
    })
    for (const cap of ini.relatedCapabilities) {
      if (!cap.trim()) continue
      const capId = `capability:${slug(cap) || cap}`
      addNode({ id: capId, type: 'capability', label: cap })
      addEdge(iniNodeId, capId, 'targets')
    }
    for (const link of ini.externalLinks) {
      const extId = `external-item:${slug(link.integration) || link.integration}:${slug(link.externalId) || link.externalId}`
      addNode({ id: extId, type: 'external-item', label: `${link.integration}:${link.externalId}`, path: link.url })
      addEdge(iniNodeId, extId, 'references_external')
    }
    for (const cand of ini.candidates) {
      const candId = `candidate:${cand.id}`
      addNode({ id: candId, type: 'roadmap-candidate', label: cand.id })
      addEdge(candId, iniNodeId, 'belongs_to')
      if (cand.materializedAs) addEdge(candId, `wi:${cand.materializedAs}`, 'materialized_as')
    }
  }

  // --- Project Resource nodes (WI-033): external systems as semantic knowledge nodes ---
  const resourceTitleById = new Map<string, string>()
  for (const r of getResources(dir)) {
    resourceTitleById.set(r.id, r.title)
    const resId = `resource:${r.id}`
    addNode({
      id: resId,
      type: 'project-resource',
      label: r.title ? `${r.id} ${r.title}`.trim() : r.id,
      path: r.path,
    })
    // Module → Resource dependency (WI-040), from the resource's declared scope/modules. This is a
    // dependency, distinct from the resource's ownership scope. Provenance: the resource declaration.
    const depModules = new Set<string>(r.modules)
    if (r.scope?.type === 'module' && r.scope.module) depModules.add(r.scope.module)
    for (const mod of depModules) {
      const modId = `module:${mod}`
      addNode({ id: modId, type: 'module', label: mod })
      addEdge(modId, resId, 'depends_on')
    }
  }

  // --- Controlled Deprecation (WI-054): plans and targets are graph-native knowledge. ---
  // Targets are connected only through declared module/resource/WI references; no code usage or
  // runtime relationship is inferred here.
  for (const summary of getDeprecationPlans(dir)) {
    const plan = getDeprecationPlan(dir, summary.id)
    if (!plan) continue
    const planId = `deprecation-plan:${plan.id}`
    addNode({ id: planId, type: 'deprecation-plan', label: `${plan.id} ${plan.title}`.trim(), path: plan.path, status: plan.status ?? undefined })
    for (const target of plan.targets) {
      const targetId = `deprecation-target:${target.id}`
      addNode({ id: targetId, type: 'deprecation-target', label: target.title ? `${target.id} ${target.title}` : target.id, path: plan.path, status: target.lifecycle })
      addEdge(planId, targetId, 'targets')
      if (target.module) {
        const moduleId = `module:${target.module}`
        addNode({ id: moduleId, type: 'module', label: target.module })
        addEdge(targetId, moduleId, 'targets')
      }
      if (target.resource) {
        const resourceId = `resource:${target.resource}`
        const title = resourceTitleById.get(target.resource)
        addNode({ id: resourceId, type: 'project-resource', label: title ? `${target.resource} ${title}` : target.resource })
        addEdge(targetId, resourceId, 'targets')
      }
      for (const dependency of target.dependsOnRemoval) {
        const dependencyId = `deprecation-target:${dependency}`
        addNode({ id: dependencyId, type: 'deprecation-target', label: dependency })
        addEdge(targetId, dependencyId, 'depends_on_removal')
      }
    }
  }

  // --- Delivery Plans, milestones and Epics (WI-074) — declared relations only ---
  for (const plan of discoverDeliveryPlans(dir)) {
    const planId = `delivery-plan:${slug(plan.id) || plan.id}`
    addNode({ id: planId, type: 'delivery-plan', label: `${plan.id} ${plan.title}`.trim(), path: plan.relPath, status: plan.status })
    for (const m of plan.milestones) {
      const milestoneId = `milestone:${slug(plan.id)}:${slug(m.id) || m.id}`
      addNode({ id: milestoneId, type: 'milestone', label: `${m.id} ${m.title}`.trim(), path: plan.relPath })
      addEdge(milestoneId, planId, 'belongs_to')
    }
  }
  for (const epic of discoverEpics(dir)) {
    const epicNodeId = `epic:${slug(epic.id) || epic.id}`
    addNode({ id: epicNodeId, type: 'epic', label: `${epic.id} ${epic.title}`.trim(), path: epic.relPath, status: epic.status })
    if (epic.plan) {
      addEdge(epicNodeId, `delivery-plan:${slug(epic.plan)}`, 'belongs_to')
      if (epic.milestone) addEdge(epicNodeId, `milestone:${slug(epic.plan)}:${slug(epic.milestone)}`, 'belongs_to')
    }
    for (const dep of epic.dependsOn) addEdge(epicNodeId, `epic:${slug(dep)}`, 'depends_on')
  }
  // Initiative → Epic (initiative nodes were already created above; add only declared edges).
  for (const ini of discoverInitiatives(dir)) {
    if (ini.epic) addEdge(`initiative:${slug(ini.id) || ini.id}`, `epic:${slug(ini.epic)}`, 'belongs_to')
  }

  for (const wi of selectedWIs) {
    const id = wi.id || wi.title
    if (!id || !id.trim()) continue
    const wiNodeId = `wi:${id}`
    addNode({
      id: wiNodeId,
      type: 'work-item',
      label: `${id} ${wi.title}`.trim(),
      path: wi.relPath,
      status: wi.lifecycle,
      knowledge_level: wi.knowledgeLevel || undefined,
    })

    for (const glob of wi.codeGlobs) {
      if (!glob || !glob.trim()) continue
      const codeId = `code:${glob}`
      addNode({ id: codeId, type: 'code-glob', label: glob })
      addEdge(wiNodeId, codeId, 'owns')
    }
    for (const cap of wi.capabilities) {
      if (!cap || !cap.trim()) continue
      const capId = `capability:${slug(cap) || cap}`
      addNode({ id: capId, type: 'capability', label: cap })
      addEdge(wiNodeId, capId, 'implements')
    }
    // Work Item → Project Resource, by relationship role (WI-033). Provenance is the WI itself.
    for (const rel of parseWorkItemResources(wi.rawFrontmatter)) {
      const resId = `resource:${rel.id}`
      const title = resourceTitleById.get(rel.id)
      addNode({ id: resId, type: 'project-resource', label: title ? `${rel.id} ${title}`.trim() : rel.id })
      addEdge(wiNodeId, resId, RESOURCE_ROLE_EDGE[rel.role] ?? 'uses')
    }
    for (const ref of parseWorkItemDeprecationTargets(wi.rawFrontmatter)) {
      const targetId = `deprecation-target:${ref.target}`
      addNode({ id: targetId, type: 'deprecation-target', label: ref.target })
      addEdge(wiNodeId, targetId, 'targets')
    }
    for (const dec of wi.decisions) {
      if (!dec || !dec.trim()) continue
      const adrId = `adr:${dec}`
      addNode({ id: adrId, type: 'decision', label: dec })
      addEdge(wiNodeId, adrId, 'depends_on')
    }
    if (wi.initiative) {
      const initId = `initiative:${slug(wi.initiative) || wi.initiative}`
      addNode({ id: initId, type: 'initiative', label: wi.initiative })
      addEdge(wiNodeId, initId, 'belongs_to')
    }
    if (wi.source === 'roadmap' && wi.sourceId) {
      const candId = `candidate:${wi.sourceId}`
      addNode({ id: candId, type: 'roadmap-candidate', label: wi.sourceId })
      addEdge(candId, wiNodeId, 'materialized_as')
    }
  }

  // --- ADR nodes + governs edges. In `all` scope, include every ADR (even unreferenced);
  //     in `active` scope, only ADRs already referenced by a selected Work Item. ---
  for (const adr of all.filter(isAdr)) {
    const adrLabel = adr.id || adr.title
    if (!adrLabel || !adrLabel.trim()) continue
    const adrId = `adr:${adrLabel}`
    const referenced = nodes.has(adrId)
    if (scope === 'all' || referenced) {
      nodes.set(adrId, {
        id: adrId,
        type: 'decision',
        label: `${adr.id} ${adr.title}`.trim() || adrLabel,
        path: adr.relPath,
      })
      for (const glob of adr.codeGlobs) {
        if (!glob || !glob.trim()) continue
        const codeId = `code:${glob}`
        addNode({ id: codeId, type: 'code-glob', label: glob })
        addEdge(adrId, codeId, 'governs')
      }
    }
  }

  // --- Knowledge Capsules → project anchor (provides_external_context) ---
  const capsules = loadExternalRegistry(dir)
  if (capsules.length > 0) {
    const projId = `project:${slug(config.project.name) || 'project'}`
    addNode({ id: projId, type: 'project', label: config.project.name })
    for (const cap of capsules) {
      const capId = `capsule:${cap.id}`
      addNode({ id: capId, type: 'knowledge-capsule', label: cap.id, path: cap.path })
      addEdge(capId, projId, 'provides_external_context')
      // Work Items that declare `capsules: [<id>]` use this external knowledge.
      for (const wi of selectedWIs) {
        if (wi.capsules.includes(cap.id)) {
          addEdge(`wi:${wi.id || wi.title}`, capId, 'uses_external_knowledge')
        }
      }
    }
  }

  let scopeReason = 'Active Work Items only; completed and archived are excluded.'
  if (scope === 'all') scopeReason = 'All supported Work Item statuses are included.'
  else if (activeWICount === 0) scopeReason = 'No active Work Items found. Completed Work Items are excluded from active scope.'

  return {
    generated_at: now.toISOString(),
    project: {
      name: config.project.name,
      state: config.project.state,
      structure: config.project.structure,
    },
    scope,
    scope_reason: scopeReason,
    included_statuses: included,
    excluded_statuses: excluded,
    nodes: [...nodes.values()],
    edges,
  }
}

/** Edge types that represent a real relationship (everything except the layer `informs` chain). */
const RELATIONSHIP_EDGES = new Set<GraphEdgeType>([
  'belongs_to',
  'materialized_as',
  'owns',
  'implements',
  'depends_on',
  'governs',
  'provides_external_context',
  'uses_external_knowledge',
  'targets',
  'references_external',
  'depends_on_removal',
])

/** True when the graph has nodes but no real relationship edges (only the layer chain / isolated). */
export function graphIsSparse(graph: KnowledgeGraph): boolean {
  return !graph.edges.some((e) => RELATIONSHIP_EDGES.has(e.type))
}

export function serializeGraphJson(graph: KnowledgeGraph): string {
  return JSON.stringify(graph, null, 2) + '\n'
}

/** Render the graph as a Mermaid `flowchart LR`. Node ids are sanitized + de-duplicated. */
export function renderGraphMermaid(graph: KnowledgeGraph): string {
  const safeIds = new Map<string, string>()
  const used = new Set<string>()
  const safe = (id: string): string => {
    const existing = safeIds.get(id)
    if (existing) return existing
    let base = id.replaceAll(/[^a-zA-Z0-9]/g, '_').replaceAll(/_+/g, '_').replaceAll(/^_+|_+$/g, '')
    if (!base) base = 'n'
    let candidate = base
    let i = 1
    while (used.has(candidate)) candidate = `${base}_${i++}`
    used.add(candidate)
    safeIds.set(id, candidate)
    return candidate
  }
  const escapeLabel = (s: string): string =>
    s.replaceAll('"', "'").replaceAll('[', '(').replaceAll(']', ')').replaceAll('\n', ' ')

  // Filter out nodes with empty id or label (VS-094).
  const validNodes = graph.nodes.filter(
    (n) => n.id && n.id.trim() !== '' && n.label && n.label.trim() !== ''
  )
  const validNodeIds = new Set(validNodes.map((n) => n.id))

  const lines = ['flowchart LR']
  for (const node of validNodes) {
    lines.push(`  ${safe(node.id)}["${escapeLabel(node.label)}"]`)
  }
  // Filter edges: both source and target must exist (VS-094).
  const validEdges = graph.edges.filter(
    (e) => validNodeIds.has(e.from) && validNodeIds.has(e.to)
  )
  if (validEdges.length > 0) lines.push('')
  for (const edge of validEdges) {
    lines.push(`  ${safe(edge.from)} -->|${edge.type}| ${safe(edge.to)}`)
  }
  return lines.join('\n') + '\n'
}

// ---------------------------------------------------------------------------
// Summary for explain / context (read the exported graph; never generate it).
// ---------------------------------------------------------------------------

export type GraphSummary = {
  generatedAt: string
  scope: GraphScope
  scopeReason: string
  includedStatuses: string[]
  excludedStatuses: string[]
  nodes: number
  edges: number
  /** Active Work Items that own at least one code glob. */
  activeWorkItemsConnectedToCode: number
}

const ACTIVE_WI_STATES = new Set(['draft', 'ready', 'in-progress', 'blocked'])

/** Read `.kaddo/graph.json` if it exists and summarize it. Returns null when not exported. */
export function loadGraphSummary(dir: string): GraphSummary | null {
  const p = join(dir, '.kaddo', 'graph.json')
  if (!exists(p)) return null
  try {
    const graph = JSON.parse(readFile(p)) as KnowledgeGraph
    const nodes = Array.isArray(graph.nodes) ? graph.nodes : []
    const edges = Array.isArray(graph.edges) ? graph.edges : []
    const activeWiIds = new Set(
      nodes
        .filter((n) => n.type === 'work-item' && (!n.status || ACTIVE_WI_STATES.has(n.status)))
        .map((n) => n.id)
    )
    const connected = new Set(
      edges.filter((e) => e.type === 'owns' && activeWiIds.has(e.from)).map((e) => e.from)
    )
    const scope: GraphScope = graph.scope === 'all' ? 'all' : 'active'
    return {
      generatedAt: String(graph.generated_at ?? ''),
      scope,
      scopeReason: String(graph.scope_reason ?? ''),
      includedStatuses: Array.isArray(graph.included_statuses) ? graph.included_statuses : [],
      excludedStatuses: Array.isArray(graph.excluded_statuses) ? graph.excluded_statuses : [],
      nodes: nodes.length,
      edges: edges.length,
      activeWorkItemsConnectedToCode: connected.size,
    }
  } catch {
    return null
  }
}
