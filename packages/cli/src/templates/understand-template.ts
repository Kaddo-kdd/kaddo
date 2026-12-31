import type { UnderstandPlan } from '../core/understand.js'
import { agentInstallPath } from '../agents/groups.js'
import { renderRouteCompact } from '../core/project-route.js'

function stateLabel(state: string): string {
  return state === 'pre-ai' ? 'pre-AI' : state
}

function agentName(file: string): string {
  return file.replace(/\.md$/, '')
}

/**
 * Render the reusable `.kaddo/understand.md` handoff guide (VS-079.1).
 * State-aware: when phase/recommendation/deliveryState are available the markdown reflects
 * the same information as the console output. No empty sections.
 */
// renderUnderstand is assembled from small, independent section renderers
// (S3776 refactor, issue #8 MAINT-C3). Each helper returns exactly the strings
// it pushed before, so the joined output is byte-for-byte identical.

function understandProjectSection(plan: UnderstandPlan): string[] {
  const { project } = plan
  const projectLines = [
    `- Name: ${project.name}`,
    `- State: ${project.state}`,
    `- Team: ${project.teamSize}`,
    `- Structure: ${project.structure}`,
  ]
  if (project.language) projectLines.push(`- Language: ${project.language}`)
  return ['## Project\n', projectLines.join('\n') + '\n']
}

function understandPhaseSection(plan: UnderstandPlan): string[] {
  // Current Phase (VS-079.1)
  const rec = plan.nextStepRecommendation
  if (!(plan.phase && rec)) return []
  const phaseLines = [`- Phase: ${plan.phase}`]
  if (rec.agent) phaseLines.push(`- Recommended agent: ${agentName(rec.agent)}`)
  if (rec.skill) phaseLines.push(`- Recommended skill: ${rec.skill}`)
  phaseLines.push(`- Next step: ${rec.label}`)
  if (rec.reason) phaseLines.push(`- Reason: ${rec.reason}`)
  return ['## Current Phase\n', phaseLines.join('\n') + '\n']
}

function understandDeliveryStateSection(plan: UnderstandPlan): string[] {
  // Delivery State (VS-079.1)
  const ds = plan.deliveryState
  if (!(ds && ds.total_work_items > 0)) return []
  return [
    '## Delivery State\n',
    [
      `- Draft Work Items: ${ds.draft_work_items}`,
      `- Ready Work Items: ${ds.ready_work_items}`,
      `- In-progress Work Items: ${ds.in_progress_work_items}`,
      `- Blocked Work Items: ${ds.blocked_work_items}`,
      `- Ownership coverage: ${ds.ownership_coverage}`,
      `- Remaining Work Item candidates: ${ds.remaining_work_item_candidates}`,
      `- Technical decision candidates: ${ds.decision_candidates}`,
      `- Accepted ADRs: ${ds.accepted_adrs}`,
      `- Installed adapters: ${ds.adapters_installed}`,
    ].join('\n') + '\n',
  ]
}

function understandRouteSection(plan: UnderstandPlan): string[] {
  // Project Route (VS-080)
  if (!plan.projectRoute) return []
  return ['## Project Route\n', renderRouteCompact(plan.projectRoute)]
}

function understandAgentFlowSection(plan: UnderstandPlan): string[] {
  const { project, steps } = plan
  const rec = plan.nextStepRecommendation
  const isBootstrap = rec && rec.id === 'bootstrap'
  if (isBootstrap) {
    return ['## Agent Handoff\n', 'Agent handoff is not ready yet.\n', 'Run `kaddo bootstrap` first.\n']
  }
  if (steps.length > 0) {
    return [
      '## Recommended Agent Flow\n',
      `Recommended order for a ${stateLabel(project.state)} project:\n`,
      steps
        .map((s, i) => {
          const flag = s.installed ? '' : '  _(not installed — run `kaddo add agents`)_'
          return `${i + 1}. ${agentName(s.agent)} → \`${s.output}\`${flag}`
        })
        .join('\n') + '\n',
    ]
  }
  if (rec) {
    const out: string[] = ['## Recommended Agent Flow\n']
    const flowSteps: string[] = []
    if (rec.agent) flowSteps.push(agentName(rec.agent))
    if (rec.secondary) {
      for (const s of rec.secondary) {
        if (s.agent) flowSteps.push(agentName(s.agent))
        else if (s.skill) flowSteps.push(`${s.skill} skill`)
        else if (s.command) flowSteps.push(`\`${s.command}\``)
      }
    }
    if (flowSteps.length > 0) {
      out.push(flowSteps.map((f, i) => `${i + 1}. ${f}`).join('\n') + '\n')
    }
    return out
  }
  return []
}

function understandPrimaryRecSection(plan: UnderstandPlan): string[] {
  // Primary Recommendation (VS-079.1)
  const rec = plan.nextStepRecommendation
  if (!rec) return []
  const recLines = [`- id: ${rec.id}`]
  if (rec.agent) recLines.push(`- agent: ${agentName(rec.agent)}`)
  if (rec.skill) recLines.push(`- skill: ${rec.skill}`)
  if (rec.command) recLines.push(`- command: \`${rec.command}\``)
  recLines.push(`- reason: ${rec.reason}`)
  return ['## Primary Recommendation\n', recLines.join('\n') + '\n']
}

function understandSecondaryRecSection(plan: UnderstandPlan): string[] {
  // Secondary Recommendations (VS-079.1)
  const rec = plan.nextStepRecommendation
  if (!(rec?.secondary && rec.secondary.length > 0)) return []
  return ['## Secondary Recommendations\n', rec.secondary.map((s, i) => `${i + 1}. ${s.label}`).join('\n') + '\n']
}

function understandActiveWorkItemsSection(plan: UnderstandPlan): string[] {
  // Active Work Items (VS-079.1)
  if (!(plan.activeWorkItems && plan.activeWorkItems.length > 0)) return []
  return [
    '## Active Work Items\n',
    plan.activeWorkItems
      .map((w) => {
        const src = w.source && w.source.type !== 'unknown' ? `\n  - Source: ${w.source.type}${w.source.id ? ` · ${w.source.id}` : ''}` : ''
        return `- ${w.id} [${w.type}] ${w.lifecycle} — ${w.title}${src}`
      })
      .join('\n') + '\n',
  ]
}

function understandContextPackSection(plan: UnderstandPlan): string[] {
  const scanNote = plan.scanAvailable
    ? ''
    : ' (incomplete — run `kaddo scan` first for a richer baseline)'
  return ['## Context Pack\n', `Use \`${plan.contextPackPath}\` as the primary input${scanNote}.\n`]
}

// Agent Prompts, Expected Outputs, Copy/Paste — suppressed when bootstrap incomplete (VS-083.1).
// When agent is recommended but not installed, show install instructions instead (VS-083.2).
function understandAgentPromptsSection(plan: UnderstandPlan): string[] {
  const { steps } = plan
  const rec = plan.nextStepRecommendation
  const isBootstrap = rec && rec.id === 'bootstrap'
  if (isBootstrap) return []
  const parts: string[] = []
  const agentMissing = rec && rec.agent && rec.agentInstalled === false

  if (agentMissing) {
    parts.push('## Missing Agent\n')
    parts.push(`${agentName(rec.agent!)} is not installed.\n`)
    if (rec.installCommand) {
      parts.push(`Run \`${rec.installCommand}\` to install it.\n`)
    }
    parts.push('Then run:\n')
    parts.push('1. `kaddo context`\n2. `kaddo understand`\n')
  } else {
    const agentPaths: string[] = []
    if (plan.recommendedPaths && plan.recommendedPaths.length > 0) {
      agentPaths.push(...plan.recommendedPaths)
    } else if (steps.length > 0) {
      agentPaths.push(...steps.map((s) => agentInstallPath(s.agent)))
    }
    if (plan.recommendedSkillPaths && plan.recommendedSkillPaths.length > 0) {
      agentPaths.push(...plan.recommendedSkillPaths)
    }
    agentPaths.push(plan.contextPackPath)

    parts.push('## Agent Prompts\n')
    if (agentPaths.length > 1) {
      parts.push('Use:\n')
      parts.push(agentPaths.map((p) => `- \`${p}\``).join('\n') + '\n')
    } else {
      parts.push(`- \`${plan.contextPackPath}\`\n`)
    }

    // Expected Outputs — only render if there's content
    if (steps.length > 0) {
      parts.push('## Expected Outputs\n')
      parts.push(steps.map((s) => `- \`${s.output}\``).join('\n') + '\n')
    } else if (rec) {
      parts.push('## Expected Outputs\n')
      const outputs: string[] = []
      if (rec.target) outputs.push(`- \`${rec.target}\``)
      if (rec.id === 'refine-work-item' || rec.id === 'resolve-blocker')
        outputs.push('- Refined Work Item content.')
      if (rec.id === 'create-work-item')
        outputs.push('- A new Work Item under `knowledge/delivery/work-items/`.')
      if (rec.id === 'implement' || rec.id === 'implement-work-item')
        outputs.push('- Implementation plan or code changes guided by the Work Item.')
      if (rec.id === 'refine-module-context')
        outputs.push('- A refined `knowledge/module/module-context.md` with real, project-specific content.')
      if (rec.id === 'guard')
        outputs.push('- Updated knowledge artifacts reflecting recent code changes.')
      if (rec.id === 'install-adapter' || rec.id === 'prepare-implementation')
        outputs.push('- An adapter configured and injected (`kaddo adapters list`).')
      if (outputs.length > 0) {
        parts.push('The LLM should produce:\n')
        parts.push(outputs.join('\n') + '\n')
      } else {
        parts.push('_See the primary recommendation above._\n')
      }
    }

    // Copy/Paste Instructions
    parts.push('## Copy/Paste Instructions\n')
    if (steps.length > 0) {
      const first = steps[0]
      parts.push(
        [
          `Start with **${agentName(first.agent)}**:`,
          '',
          '1. Open your preferred LLM chat (Claude, ChatGPT, Cursor, Copilot, Windsurf…).',
          `2. Paste the context pack: \`${plan.contextPackPath}\``,
          `3. Paste the agent prompt: \`${agentInstallPath(first.agent)}\``,
          `4. Ask the LLM to produce: \`${first.output}\``,
          `5. Save the result in: \`${first.output}\``,
        ].join('\n') + '\n'
      )
    } else if (agentPaths.length > 1) {
      parts.push('Paste the following into your LLM chat:\n')
      parts.push(agentPaths.map((p, i) => `${i + 1}. \`${p}\``).join('\n') + '\n')
      if (rec?.agent) {
        parts.push(`Ask the LLM to follow the ${agentName(rec.agent)} instructions.\n`)
      }
    } else {
      parts.push(`Paste \`${plan.contextPackPath}\` into your LLM chat.\n`)
    }
  }
  return parts
}

function understandNextStepsSection(plan: UnderstandPlan): string[] {
  const { steps } = plan
  const rec = plan.nextStepRecommendation
  const isBootstrap = rec && rec.id === 'bootstrap'
  const parts: string[] = ['## Next Steps\n']
  if (isBootstrap) {
    parts.push(
      [
        '1. Run `kaddo bootstrap`.',
        '2. Run `kaddo add agents`.',
        '3. Run `kaddo add skills`.',
        '4. Run `kaddo context`.',
        '5. Run `kaddo understand`.',
      ].join('\n') + '\n'
    )
  } else if (rec) {
    const nextLines: string[] = []
    nextLines.push(`1. ${rec.label}`)
    let n = 2
    if (rec.secondary) {
      for (const s of rec.secondary) {
        nextLines.push(`${n}. ${s.label}`)
        n++
      }
    }
    nextLines.push(`${n}. Re-run \`kaddo explain\`.`)
    parts.push(nextLines.join('\n') + '\n')
  } else if (steps.length > 1) {
    parts.push(
      `After saving \`${steps[0].output}\`, continue with **${agentName(steps[1].agent)}** ` +
        `(feed it the context pack plus the artifacts you already produced). Re-run ` +
        '`kaddo understand` any time to see this plan again.\n'
    )
  } else {
    parts.push('Re-run `kaddo understand` any time to see this plan again.\n')
  }
  return parts
}

function understandBranchStrategySection(plan: UnderstandPlan): string[] {
  // Branch Strategy (VS-091): when active WIs reference affected_modules, suggest per-repo branches.
  const moduledWIs = (plan.activeWorkItems ?? []).filter((w) => w.affectedModules && w.affectedModules.length > 0)
  if (moduledWIs.length === 0) return []
  const parts: string[] = ['## Branch Strategy\n']
  for (const w of moduledWIs) {
    const branch = `${w.id.toLowerCase()}/${w.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`
    parts.push(`**${w.id}** affects: ${w.affectedModules!.join(', ')}\n`)
    for (const mod of w.affectedModules!) {
      parts.push(`- \`${mod}\`: branch \`${branch}\``)
    }
    parts.push('')
  }
  return parts
}

function understandMetadataHealthSection(plan: UnderstandPlan): string[] {
  // Metadata health warnings (VS-084).
  if (!(plan.metadataHealth && plan.metadataHealth.findings.length > 0)) return []
  const parts: string[] = ['## Metadata Health\n']
  for (const f of plan.metadataHealth.findings) {
    parts.push(`- \`${f.file}\`: ${f.detail}\n`)
  }
  return parts
}

export function renderUnderstand(plan: UnderstandPlan): string {
  const parts: string[] = [
    '# Kaddo Understand Handoff\n',
    '> Generated by `kaddo understand`. Kaddo does not call an LLM — you stay in control of the interpretation.\n',
    ...understandProjectSection(plan),
    ...understandPhaseSection(plan),
    ...understandDeliveryStateSection(plan),
    ...understandRouteSection(plan),
    ...understandAgentFlowSection(plan),
    ...understandPrimaryRecSection(plan),
    ...understandSecondaryRecSection(plan),
    ...understandActiveWorkItemsSection(plan),
    ...understandContextPackSection(plan),
    ...understandAgentPromptsSection(plan),
    ...understandNextStepsSection(plan),
    ...understandBranchStrategySection(plan),
    ...understandMetadataHealthSection(plan),
  ]
  return parts.join('\n')
}

/** Render the concise terminal summary (printed by the command). */
export function renderUnderstandTerminal(plan: UnderstandPlan): string {
  const { project, steps } = plan
  const lines: string[] = []

  lines.push('')
  lines.push('Kaddo Understand')
  lines.push('')
  lines.push(`Project: ${project.name}`)
  lines.push(`State: ${project.state}`)
  lines.push(`Team: ${project.teamSize}`)
  lines.push(`Structure: ${project.structure}`)
  lines.push('')

  const rec = plan.nextStepRecommendation
  const isBootstrapIncomplete = rec && rec.id === 'bootstrap'

  if (isBootstrapIncomplete) {
    lines.push('Current phase: Setup')
    lines.push('Next step: Run `kaddo bootstrap` to create the project knowledge baseline.')
    lines.push('Reason: The knowledge baseline is incomplete.')
    lines.push('')
    lines.push('Agent handoff is not ready yet.')
    lines.push('')
    lines.push('Run `kaddo bootstrap` first. Then run:')
    lines.push('  1. kaddo add agents')
    lines.push('  2. kaddo add skills')
    lines.push('  3. kaddo context')
    lines.push('  4. kaddo understand')
  } else {
    const agentMissing = rec && rec.agent && rec.agentInstalled === false

    if (agentMissing) {
      lines.push(`Missing agent: ${agentName(rec.agent!)}`)
      if (rec.installCommand) {
        lines.push(`Run: ${rec.installCommand}`)
      }
      lines.push('Then run:')
      lines.push('  1. kaddo context')
      lines.push('  2. kaddo understand')
    } else {
      const first = steps[0]
      if (first) {
        lines.push('Foundational knowledge still needed:')
        steps.forEach((s, i) => {
          const flag = s.installed ? '' : '  (not installed)'
          lines.push(`  ${i + 1}. ${agentName(s.agent)} → ${s.output}${flag}`)
        })
        lines.push('')
        lines.push(`First step: use ${agentName(first.agent)}.`)
        lines.push('')
        lines.push(`  Context:         ${plan.contextPackPath}`)
        lines.push(`  Agent prompt:    ${agentInstallPath(first.agent)}`)
        lines.push(`  Expected output: ${first.output}`)
        lines.push('')
        lines.push('Instructions:')
        lines.push('  Open your preferred LLM chat, paste the context pack, then paste the agent')
        lines.push('  prompt. Ask the LLM to generate the expected output and save it in the target file.')
      } else {
        lines.push('Foundational knowledge looks complete — see the phase recommendation below.')
      }
    }
  }
  // Metadata health warnings (VS-084).
  if (plan.metadataHealth && plan.metadataHealth.findings.length > 0) {
    lines.push('Metadata health:')
    for (const f of plan.metadataHealth.findings) {
      lines.push(`  ⚠ ${f.file}: ${f.detail}`)
    }
    lines.push('')
  }

  lines.push('Kaddo does not call an LLM. You stay in control of the interpretation.')
  lines.push('')

  return lines.join('\n')
}
