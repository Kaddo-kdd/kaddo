import type { ContextPack } from '../core/context-pack.js'
import { presentArtifacts } from '../services/mapped-modules.js'
import { renderLayersMarkdown } from '../core/layers.js'
import { renderRouteCompact } from '../core/project-route.js'
import { renderSignalsCompact, signalCount } from '../core/scan-signals.js'
import { renderSourceCompact } from '../core/work-item-source.js'

/**
 * Render an LLM-friendly markdown context pack.
 * Deterministic, concise — meant to be pasted into a chat alongside a Kaddo agent prompt.
 */
// renderContextPack is assembled from small, independent section renderers
// (S3776 refactor, issue #8 MAINT-C4). Each helper returns exactly the strings
// it pushed before, so the joined output is byte-for-byte identical.

function ctxProjectMetadataSection(pack: ContextPack): string[] {
  const { project } = pack
  const out: string[] = [
    '## Project Metadata\n',
    [
      `- Name: ${project.name}`,
      `- State: ${project.state}`,
      `- Mode: ${project.mode}`,
      `- Team size: ${project.teamSize}`,
      `- Structure: ${project.structure}`,
      `- Language: ${project.language}`,
    ].join('\n') + '\n',
  ]
  if (pack.poc) {
    out.push('## Proof of Concept\n')
    out.push([
      `- Hypothesis: ${pack.poc.hypothesisDefined ? 'defined' : 'missing'}`,
      `- Success criteria: ${pack.poc.successCriteriaCount}`,
      `- Constraints: ${pack.poc.constraintsDefined ? 'defined' : 'missing'}`,
      `- Non-goals: ${pack.poc.nonGoalsDefined ? 'defined' : 'missing'}`,
      `- Conclusion: ${pack.poc.conclusion}`,
      '- Canonical artifact: `knowledge/delivery/poc.md`',
    ].join('\n') + '\n')
  }
  return out
}

function ctxCurrentPhaseSection(pack: ContextPack): string[] {
  // 1a. Current phase + recommended next agent (VS-047) — state-aware, not just project.state.
  const out: string[] = ['## Current Phase\n', `Phase: ${pack.phase.phase}\n`]
  if (pack.phase.reasons.length > 0) {
    out.push('Reason:\n')
    out.push(pack.phase.reasons.map((r) => `- ${r}`).join('\n') + '\n')
  }
  if (pack.phase.recommendedAgents.length > 0) {
    out.push(`Recommended next: ${pack.phase.recommendedAgents.join(', ')}\n`)
  }
  if (pack.phase.nextStep) {
    out.push(`Next step: ${pack.phase.nextStep}\n`)
  }
  return out
}

function ctxDeliveryStateSection(pack: ContextPack): string[] {
  // 1a-delivery. State-aware delivery snapshot + next-step recommendation (VS-079).
  const ds = pack.deliveryState
  const rec = pack.nextStepRecommendation
  if (!(ds.total_work_items > 0 || rec.phase !== 'Setup')) return []
  const out: string[] = ['## Delivery State\n']
  out.push(
    [
      `- Phase: ${ds.phase}`,
      `- Draft Work Items: ${ds.draft_work_items}`,
      `- Ready Work Items: ${ds.ready_work_items}`,
      `- In-progress Work Items: ${ds.in_progress_work_items}`,
      `- Ownership coverage: ${ds.ownership_coverage}`,
      `- Remaining Work Item candidates: ${ds.remaining_work_item_candidates}`,
    ].join('\n') + '\n'
  )
  out.push('## Next Step Recommendation\n')
  const recLines = [`- ${rec.label}`, `  - id: ${rec.id}`, `  - reason: ${rec.reason}`]
  if (rec.agent) recLines.push(`  - agent: ${rec.agent}`)
  if (rec.skill) recLines.push(`  - skill: ${rec.skill}`)
  if (rec.command) recLines.push(`  - command: \`${rec.command}\``)
  out.push(recLines.join('\n') + '\n')
  if (rec.secondary && rec.secondary.length > 0) {
    out.push('Also (secondary):\n')
    out.push(rec.secondary.map((s) => `- ${s.label}`).join('\n') + '\n')
  }
  return out
}

function ctxKnowledgeLayersSection(pack: ContextPack): string[] {
  // 1b. Knowledge Layers + maturity (Business → Product → Tech → Delivery)
  const maturity = pack.layers.map((l) => `${l.layer}: ${l.status}`).join(' · ')
  return [
    '## Knowledge Layers\n',
    'Project knowledge is organized in four layers: **Business → Product → Tech → Delivery**.\n',
    `Knowledge maturity — ${maturity}\n`,
    renderLayersMarkdown(pack.layers) + '\n',
  ]
}

function ctxTechnicalInventorySection(pack: ContextPack): string[] {
  // 2. Technical Inventory
  const { scan } = pack
  const out: string[] = ['## Technical Inventory\n']
  if (scan.available) {
    const lines = [
      `- Language: ${scan.languages.join(', ') || 'unknown'}`,
      `- Framework: ${scan.frameworks.join(', ') || 'unknown'}`,
      `- Package manager: ${scan.packageManagers.join(', ') || 'unknown'}`,
    ]
    if (scan.sourceDirectories.length > 0) {
      lines.push('- Source directories:')
      scan.sourceDirectories.forEach((d) => lines.push(`  - ${d}`))
    }
    if (scan.migrationDirectories.length > 0) {
      lines.push('- Migration directories:')
      scan.migrationDirectories.forEach((d) => lines.push(`  - ${d}`))
    }
    if (scan.contractFiles.length > 0) {
      lines.push('- Contracts:')
      scan.contractFiles.forEach((f) => lines.push(`  - ${f}`))
    }
    if (scan.infrastructureFiles.length > 0) {
      lines.push('- Infrastructure:')
      scan.infrastructureFiles.forEach((f) => lines.push(`  - ${f}`))
    }
    out.push(lines.join('\n') + '\n')
  } else {
    out.push('Scan baseline missing. Run `kaddo scan` for better context.\n')
  }
  // 2b. Scan Signals (VS-081)
  if (pack.scanSignals && signalCount(pack.scanSignals) > 0) {
    out.push('## Scan Signals\n')
    out.push(renderSignalsCompact(pack.scanSignals))
  }
  return out
}

function ctxRoadmapSection(pack: ContextPack): string[] {
  const { project, knowledge } = pack
  const out: string[] = []
  // 3. Current Knowledge
  out.push('## Current Knowledge\n')
  out.push((knowledge.summary || 'No project knowledge summary found yet.') + '\n')

  // 4. Roadmap Status (VS-077.1) — a POC intentionally does not require a roadmap.
  if (project.mode !== 'poc') {
    out.push('## Roadmap Status\n')
    if (pack.roadmap.present) {
      out.push(
        [
          `- Initiatives: ${pack.roadmap.initiatives}`,
          `- Work Item candidates: ${pack.roadmap.work_item_candidates}`,
          `- Materialized Work Items: ${pack.roadmap.materialized_work_items}`,
          `- Remaining Work Item candidates: ${pack.roadmap.remaining_work_item_candidates}`,
        ].join('\n') + '\n'
      )
      if (pack.roadmap.remaining_work_item_candidates > 0) {
        out.push(
          'Work Item candidates are not yet Work Items. Materialize them with `kaddo create --from roadmap`.\n'
        )
      }
    }
    out.push((knowledge.roadmapSummary || 'No roadmap baseline found.') + '\n')
  }

  // 4b. Roadmap Quality (VS-077 / VS-077.1) — grade initiatives and Work Item candidates separately.
  const rq = pack.roadmapQuality
  const rqi = rq.initiatives
  const rqw = rq.work_item_candidates
  if (project.mode !== 'poc' && (rqi.total > 0 || rqw.total > 0)) {
    out.push('## Roadmap Quality\n')
    if (rqi.total > 0) {
      out.push(
        [
          'Initiatives:',
          `- Candidates evaluated: ${rqi.total}`,
          `- Grounded: ${rqi.grounded}/${rqi.total}`,
          `- With related domain: ${rqi.with_related_domain}/${rqi.total}`,
          `- With related capability: ${rqi.with_related_capability}/${rqi.total}`,
          `- With source signals: ${rqi.with_source_signals}/${rqi.total}`,
        ].join('\n') + '\n'
      )
    }
    if (rqw.total > 0) {
      out.push(
        [
          'Work Item Candidates:',
          `- Candidates: ${rqw.total}`,
          `- With source initiative: ${rqw.with_source_initiative}/${rqw.total}`,
          `- With related domain: ${rqw.with_related_domain}/${rqw.total}`,
          `- With related capability: ${rqw.with_related_capability}/${rqw.total}`,
        ].join('\n') + '\n'
      )
    }
    if (rqi.needs_refinement) {
      out.push(
        'Roadmap quality: needs refinement. Use the roadmap-agent to add domain / capability / source signals.\n'
      )
    }
  }
  return out
}

function ctxActiveWorkItemsSection(pack: ContextPack): string[] {
  // 5. Active Work Items
  const { knowledge } = pack
  const out: string[] = ['## Active Work Items\n']
  if (knowledge.workItems.length > 0) {
    const lines = knowledge.workItems.map((wi) => {
      const level = wi.knowledgeLevel ? ` [${wi.knowledgeLevel}]` : ''
      const status = wi.lifecycle ? ` (${wi.lifecycle})` : wi.status ? ` (${wi.status})` : ''
      const domains = wi.domains.length > 0 ? ` · domains: ${wi.domains.join(', ')}` : ''
      const line = `- ${wi.id || wi.title} [${wi.type}]${level}${status} — ${wi.title}${domains}`
      const src = wi.source && wi.source.type !== 'unknown' ? `\n  - Source: ${renderSourceCompact(wi.source)}` : ''
      return `${line}${src}`
    })
    out.push(lines.join('\n') + '\n')
  } else {
    out.push('No active work items found.\n')
  }

  // 5b. Delivery Mix — active Work Items by type (VS-045)
  const mixEntries = Object.entries(pack.deliveryMix).sort((a, b) => b[1] - a[1])
  if (mixEntries.length > 0) {
    out.push('## Delivery Mix\n')
    out.push('Active Work Items by type:\n')
    const label = (t: string) => {
      const c = t.charAt(0).toUpperCase() + t.slice(1)
      return c.endsWith('s') ? c : `${c}s`
    }
    out.push(mixEntries.map(([t, n]) => `- ${label(t)}: ${n}`).join('\n') + '\n')
  }
  return out
}

function ctxArtifactsAndModulesSection(pack: ContextPack): string[] {
  const { knowledge } = pack
  const out: string[] = []
  // 6. Artifacts and Ownership
  out.push('## Artifacts and Ownership\n')
  if (knowledge.artifacts.length > 0) {
    const lines = knowledge.artifacts.map(
      (a) => `- ${a.id || a.title} [${a.type}] owns: ${a.codeGlobs.join(', ')}`
    )
    out.push(lines.join('\n') + '\n')
  } else {
    out.push('No artifacts declare code ownership yet.\n')
  }

  // 6b. Mapped Modules (multirepo)
  if (pack.mappedModules.length > 0) {
    out.push('## Mapped Modules\n')
    out.push('This project has mapped modules registered in `.kaddo/modules.yml`.\n')
    const header = '| Module | Type | Repo path | Owner | Capabilities | Artifacts |'
    const sep = '|---|---|---|---|---|---|'
    const rows = pack.mappedModules.map((m) => {
      const caps = m.capabilities.length > 0 ? m.capabilities.join(', ') : '—'
      const arts = presentArtifacts(m.artifacts)
      return `| ${m.id} | ${m.type ?? '—'} | ${m.repoPath || '—'} | ${m.owner ?? '—'} | ${caps} | ${arts.length > 0 ? arts.join(', ') : 'none'} |`
    })
    out.push([header, sep, ...rows].join('\n') + '\n')
    out.push(
      'Note: Kaddo does not scan secondary repositories during `context`. Mapped modules ' +
        'come from `.kaddo/modules.yml` and module artifacts only.\n'
    )
    // VS-091: module configuration status warnings.
    const statuses = pack.moduleStatuses ?? {}
    const warnings = Object.entries(statuses).filter(([, s]) => s.warning)
    if (warnings.length > 0) {
      out.push('### Module Warnings\n')
      for (const [id, s] of warnings) {
        out.push(`- **${id}** (${s.status}): ${s.warning}\n`)
      }
    }
  }

  // VS-091: affected module contexts for active Work Items.
  const affectedCtx = pack.affectedModuleContexts ?? {}
  const affectedIds = Object.keys(affectedCtx)
  if (affectedIds.length > 0) {
    out.push('## Affected Module Contexts\n')
    out.push('The following module contexts are included because active Work Items reference them via `affected_modules`.\n')
    for (const id of affectedIds) {
      out.push(`### Module: ${id}\n`)
      out.push(affectedCtx[id] + '\n')
    }
  }
  return out
}

function ctxExternalAndGraphSection(pack: ContextPack): string[] {
  const out: string[] = []
  // 6c. External Knowledge — imported Knowledge Capsules (VS-054).
  if (pack.external.length > 0) {
    out.push('## External Knowledge\n')
    out.push(
      'Imported Knowledge Capsules — minimal context about external systems (not their source).\n'
    )
    for (const cap of pack.external) {
      const lines = [`### ${cap.system}`, '']
      if (cap.purpose) lines.push(`- Purpose: ${cap.purpose}`)
      if (cap.capabilities.length) lines.push(`- Capabilities: ${cap.capabilities.join(', ')}`)
      if (cap.contracts.length) lines.push(`- Contracts: ${cap.contracts.join(', ')}`)
      if (cap.owner) lines.push(`- Owner: ${cap.owner}`)
      if (cap.knownRisks.length) lines.push(`- Known risks: ${cap.knownRisks.join('; ')}`)
      out.push(lines.join('\n') + '\n')
    }
  }

  // 6d. Knowledge Graph — a summary only (the full graph lives in .kaddo/graph.json/.mmd). VS-055.
  if (pack.graph) {
    out.push('## Knowledge Graph\n')
    out.push(
      [
        '- Available: yes',
        `- Scope: ${pack.graph.scope}`,
        `- Nodes: ${pack.graph.nodes}`,
        `- Edges: ${pack.graph.edges}`,
        ...(pack.graphHints ? [`- Quality: ${pack.graphHints.quality}`] : []),
        `- Active Work Items connected to code: ${pack.graph.activeWorkItemsConnectedToCode}`,
        ...(pack.graph.scopeReason ? [`- Reason: ${pack.graph.scopeReason}`] : []),
      ].join('\n') + '\n'
    )
    out.push('Full graph: `.kaddo/graph.json` / `.kaddo/graph.mmd` (run `kaddo graph export` to refresh).\n')
  }

  // 6e. Graph Hints — relationship-quality summary (VS-056). Short by design: a few messages
  // only, not the whole graph-hints.md file.
  if (pack.graphHints && pack.graphHints.totalHints > 0) {
    out.push('## Graph Hints\n')
    out.push(
      [
        `Graph relationship quality: ${pack.graphHints.quality}`,
        `Active hints: ${pack.graphHints.activeWorkItemHints}`,
        'Suggested agent: graph-agent',
      ].join('\n') + '\n'
    )
    const shown = pack.graphHints.messages.slice(0, 3)
    out.push(shown.map((m) => `- ${m}`).join('\n') + '\n')
    if (pack.graphHints.totalHints > shown.length) {
      out.push(`(+${pack.graphHints.totalHints - shown.length} more in \`.kaddo/graph-hints.md\`)\n`)
    }
  }

  // 6f. Skills — reusable capabilities (VS-059). Summary only: list ids, not full content.
  if (pack.skills.length > 0) {
    out.push('## Skills\n')
    out.push('Available reusable skills (agents apply these; content is not inlined):\n')
    out.push(pack.skills.map((s) => `- ${s}`).join('\n') + '\n')
    out.push('Read full skill definitions in `knowledge/skills/` or via the Kaddo MCP server (`kaddo://skills`).\n')
  }
  return out
}

function ctxMissingContextSection(pack: ContextPack): string[] {
  // 7. Missing Context
  const { missing } = pack
  const rec = pack.nextStepRecommendation
  const isBootstrapIncomplete = rec.id === 'bootstrap'
  const out: string[] = ['## Missing Context\n']
  if (isBootstrapIncomplete) {
    const baselineMissing = [
      '- Bootstrap baseline is incomplete.',
      ...(!pack.knowledgeQuality.business || pack.knowledgeQuality.business.status === 'Missing' ? ['- Missing business knowledge.'] : []),
      ...(!pack.knowledgeQuality.product || pack.knowledgeQuality.product.status === 'Missing' ? ['- Missing product knowledge.'] : []),
    ]
    if (missing.length > 0) {
      baselineMissing.push(...missing.filter((m) => !baselineMissing.some((b) => b.includes(m))))
    }
    out.push(baselineMissing.join('\n') + '\n')
  } else if (missing.length > 0) {
    out.push(missing.map((m) => `- ${m}`).join('\n') + '\n')
  } else {
    out.push('_None — all expected context is present._\n')
  }

  // Metadata health warnings (VS-084): frontmatter drift is separate from content quality.
  if (pack.metadataHealth.findings.length > 0) {
    out.push('\n### Metadata Health\n')
    for (const f of pack.metadataHealth.findings) {
      out.push(`- \`${f.file}\`: ${f.detail}\n`)
    }
  }
  return out
}

function ctxAgentHandoffSection(pack: ContextPack): string[] {
  // 8. Recommended Agent Handoff — driven by the real phase (VS-052), so it agrees with the
  // Current Phase block above instead of recommending early-stage agents by project.state.
  const { handoff } = pack
  const rec = pack.nextStepRecommendation
  const isBootstrapIncomplete = rec.id === 'bootstrap'
  const out: string[] = ['## Recommended Agent Handoff\n']
  if (pack.isModuleRepo && handoff.recommendedAgents.length === 0) {
    out.push('No local agent action is required.\n')
    out.push('This module is ready for core orchestration.\n')
    out.push('Business, Product, Delivery, Agents and Skills are managed by the core repository.\n')
  } else if (isBootstrapIncomplete) {
    out.push('No agent handoff yet.\n')
    out.push('Run `kaddo bootstrap` first to create the baseline files.\n')
  } else if (rec.agent && rec.agentInstalled === false) {
    out.push(`Recommended agent: ${rec.agent.replace(/\.md$/, '')}\n`)
    out.push('**Agent is not installed.**\n')
    if (rec.installCommand) {
      out.push(`Run \`${rec.installCommand}\` to install it.\n`)
    }
    out.push('Then run `kaddo context` and `kaddo understand`.\n')
  } else {
    out.push(`Recommended next for the **${pack.phase.phase}** phase:\n`)
    if (rec.agentPath) {
      out.push(`Agent prompt: \`${rec.agentPath}\`\n`)
    }
    out.push(handoff.recommendedAgents.map((a, i) => `${i + 1}. ${a}`).join('\n') + '\n')
    if (handoff.nextSteps.length > 0) {
      out.push('Next step:\n')
      out.push(handoff.nextSteps.map((s) => `- ${s}`).join('\n') + '\n')
    }
  }

  // 9. Instructions for the LLM — phase-specific (VS-052).
  out.push('## Instructions for the LLM\n')
  out.push(handoff.instructions.map((i) => `- ${i}`).join('\n') + '\n')
  return out
}

export function renderContextPack(pack: ContextPack): string {
  const { handoff } = pack
  const parts: string[] = [
    '# Kaddo Context Pack\n',
    '> Generated by `kaddo context`. Deterministic CLI output — not an interpretation of the system.\n',
    // 0. Operating Rules — read first (prevents the agent from committing on its own).
    '## Operating Rules (read first)\n',
    handoff.operatingRules.map((r) => `- ${r}`).join('\n') + '\n',
    ...ctxProjectMetadataSection(pack),
    ...ctxCurrentPhaseSection(pack),
    ...ctxDeliveryStateSection(pack),
    // 1a-route. Project Route progress map (VS-080).
    '## Project Route\n',
    renderRouteCompact(pack.projectRoute),
    ...ctxKnowledgeLayersSection(pack),
    ...ctxTechnicalInventorySection(pack),
    ...ctxRoadmapSection(pack),
    ...ctxActiveWorkItemsSection(pack),
    ...ctxArtifactsAndModulesSection(pack),
    ...ctxExternalAndGraphSection(pack),
    ...ctxMissingContextSection(pack),
    ...ctxAgentHandoffSection(pack),
  ]
  return parts.join('\n')
}
