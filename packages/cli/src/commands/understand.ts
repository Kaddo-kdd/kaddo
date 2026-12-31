import { writeFile, exists, join, cwd } from '../utils/fs.js'
import { intro, outro, log } from '../utils/ui.js'
import { loadConfig, ConfigError, languageLabel, projectLanguage } from '../core/config.js'
import { buildContextPack, serializeContextPackJson } from '../core/context-pack.js'
import { renderContextPack } from '../templates/context-pack-template.js'
import { buildUnderstandPlan, enrichUnderstandPlan, agentIsInstalled } from '../core/understand.js'
import type { UnderstandWorkItem } from '../core/understand.js'
import { renderUnderstand, renderUnderstandTerminal } from '../templates/understand-template.js'
import { activeWorkItems, renderDeliveryLifecycle } from '../core/delivery.js'
import { buildProjectExplanation } from '../core/project-explain.js'
import { assessPhase } from '../core/delivery-phase.js'
import { loadGraphHints } from '../core/graph-hints.js'
import { analyzeMetadataHealth } from '../core/metadata-health.js'
import { buildOpenQuestionsReport } from '../core/open-questions.js'
import { discoverInstalledSkills, skillsForAgents } from '../services/installed-skills.js'
import { discoverWorkItems } from '../services/knowledge-artifacts.js'
import { parseWorkItemSource } from '../core/work-item-source.js'
import { buildDeliveryState, resolveNextStep } from '../core/next-step.js'
import { agentInstallPath } from '../agents/groups.js'
import { skillInstallPath } from '../skills/skills.js'
import { buildProjectRoute } from '../core/project-route.js'
import { printCommandFooter } from '../core/command-help.js'

export function runUnderstand(): void {
  const dir = cwd()

  intro('kaddo understand')

  // 1. Require an initialized project.
  let config
  try {
    config = loadConfig(dir)
  } catch (err) {
    const message = err instanceof ConfigError ? err.message : String(err)
    console.error(message)
    process.exit(1)
  }

  if (!config) {
    console.error('Kaddo is not initialized in this project.')
    console.error('Run `kaddo init` first.')
    process.exit(1)
  }

  // 2. Check the scan baseline (non-blocking — continue with an incomplete pack).
  const scanAvailable = exists(join(dir, '.kaddo', 'scan.json'))
  if (!scanAvailable) {
    log.warn('No scan baseline found. Run `kaddo scan` first for a richer context pack.')
  }

  // 3. Generate / refresh the context pack (reuse the VS-004 builder).
  const pack = buildContextPack(dir, config)
  writeFile(join(dir, '.kaddo', 'context-pack.json'), serializeContextPackJson(pack))
  writeFile(join(dir, '.kaddo', 'context-pack.md'), renderContextPack(pack))
  log.success('Refreshed .kaddo/context-pack.md')

  // 4. Build the state-aware plan and check installed agents.
  const plan = buildUnderstandPlan(dir, config)
  // Early next-step resolution so the terminal output can suppress agent flow when bootstrap incomplete.
  const earlyRec = resolveNextStep(dir)
  if (earlyRec.id !== 'bootstrap' && plan.missingAgents.length > 0) {
    log.warn(
      `Agents are not installed (${plan.missingAgents.map((a) => a.replace(/\.md$/, '')).join(', ')}). Run \`kaddo add agents\`.`
    )
  }
  plan.nextStepRecommendation = earlyRec

  // 5. Print the concise handoff and write the reusable guide.
  console.log(renderUnderstandTerminal(plan))
  // Knowledge language for the handoff (VS-051) — the CLI stays in English.
  console.log(`Project language: ${pack.project.language} (knowledge artifacts are written in this language)`)

  // 5b. State-aware recommendation (VS-047): phase + reason + next step from the REAL knowledge
  // state (layers, roadmap, Work Items, ownership) — not only the configured project.state.
  const exp = buildProjectExplanation(dir)
  const assessment = assessPhase(exp)
  // Unified next step (VS-073.2): one recommendation, shared with context and explain.
  const rec = exp.nextStepRecommendation

  // VS-083.1: when bootstrap is the dominant recommendation, the terminal render already shows
  // the full bootstrap guidance. Skip the agent-specific phase output to avoid contradictions.
  if (earlyRec.id !== 'bootstrap') {
    printPhaseGuidance(dir, exp)
  }

  // 5b-graph. Graph hints (VS-056): only nudge during Active Delivery and only when hints affect
  // active Work Items, so the recommendation stays relevant to current work.
  const graphHints = loadGraphHints(dir)
  if (assessment.phase === 'Active Delivery' && graphHints && graphHints.activeWorkItemHints > 0) {
    console.log('')
    console.log(
      `Graph hints: ${graphHints.activeWorkItemHints} active Work Item(s) have limited graph relationships (quality: ${graphHints.quality}).`
    )
    console.log('  → Review graph hints before continuing with implementation.')
    console.log('  Suggested agent: graph-agent (see .kaddo/graph-hints.md)')
  }

  // 5b-questions. Readiness gate (VS-064): if blocking open questions exist, nudge to resolve them
  // before generating a roadmap. Non-blocking — never stops the flow.
  const oq = buildOpenQuestionsReport(dir)
  if (oq.summary.blocking_open > 0) {
    console.log('')
    console.log(`Open questions: ${oq.summary.blocking_open} blocking open decision(s) before the roadmap (roadmap readiness: ${oq.summary.roadmap_readiness}).`)
    console.log('  → Run `kaddo questions` to review them, then resolve, assume or defer before `kaddo create --from roadmap`.')
  }

  // 5c. If a Work Item is active, show the official delivery lifecycle.
  const active = activeWorkItems(dir)
  if (active.length > 0) {
    console.log('')
    for (const line of renderDeliveryLifecycle(active[0])) console.log(line)
    if (active.length > 1) {
      console.log('')
      console.log(`Other active work items: ${active.slice(1).map((w) => w.id).join(', ')}`)
    }
  }

  // Enrich the plan with state-aware delivery data for the markdown handoff (VS-079.1).
  const ds = buildDeliveryState(dir)
  ds.phase = assessment.phase
  const wis = discoverWorkItems(dir)
  const activeWis: UnderstandWorkItem[] = wis
    .filter((w) => w.lifecycle && ['draft', 'ready', 'in-progress', 'blocked'].includes(w.lifecycle))
    .map((w) => ({
      id: w.id,
      title: w.title,
      type: w.type,
      lifecycle: w.lifecycle ?? 'draft',
      knowledgeLevel: w.knowledgeLevel,
      hasOwnership: w.codeGlobs.length > 0,
      source: (() => {
        const s = parseWorkItemSource(w.rawFrontmatter)
        return { type: s.type, ...(s.id ? { id: s.id } : {}) }
      })(),
      affectedModules: Array.isArray(w.rawFrontmatter?.affected_modules) ? w.rawFrontmatter.affected_modules : undefined,
    }))

  const recommendedPaths: string[] = []
  if (rec.agent) {
    const agentFile = rec.agent.endsWith('.md') ? rec.agent : `${rec.agent}.md`
    if (agentIsInstalled(dir, agentFile)) {
      recommendedPaths.push(agentInstallPath(agentFile))
    }
  }
  const recommendedSkillPaths: string[] = []
  if (rec.skill) {
    const sp = skillInstallPath(rec.skill)
    if (exists(join(dir, sp))) {
      recommendedSkillPaths.push(sp)
    }
  }

  const enrichedPlan = enrichUnderstandPlan(plan, {
    phase: assessment.phase,
    nextStepRecommendation: rec,
    deliveryState: ds,
    activeWorkItems: activeWis,
    recommendedPaths,
    recommendedSkillPaths,
    language: languageLabel(projectLanguage(config)),
    projectRoute: buildProjectRoute(dir),
    metadataHealth: analyzeMetadataHealth(dir),
  })

  writeFile(join(dir, '.kaddo', 'understand.md'), renderUnderstand(enrichedPlan))
  log.success('Wrote .kaddo/understand.md')

  printCommandFooter('understand')
  outro('Handoff ready. CLI prepares context — your LLM creates the understanding.')
}

// State-aware phase guidance printed by `kaddo understand` when bootstrap is complete
// (VS-047). Extracted from runUnderstand to keep that orchestrator readable (MAINT-C4).
function printPhaseGuidance(dir: string, exp: ReturnType<typeof buildProjectExplanation>): void {
  const assessment = assessPhase(exp)
  const rec = exp.nextStepRecommendation
  console.log('')
  console.log(`Current phase: ${assessment.phase}`)
  if (assessment.reasons.length > 0) {
    console.log('Reason:')
    for (const r of assessment.reasons) console.log(`  - ${r}`)
  }
  if (rec.agent) console.log(`Recommended: ${rec.agent}`)
  if (rec.agent && rec.agentInstalled === false) {
    console.log(`  ⚠ Agent not installed. Run: ${rec.installCommand ?? 'kaddo add agents'}`)
  } else if (rec.agentPath) {
    console.log(`  Agent prompt: ${rec.agentPath}`)
  }
  if (exp.deliverySummary) {
    const ds = exp.deliverySummary
    console.log('')
    console.log('Previous delivery:')
    console.log(`  - Completed Work Items: ${ds.completedWorkItems}`)
    if (ds.implementationCompleted > 0) console.log(`  - Implementation completed: ${ds.implementationCompleted}`)
    if (ds.releaseBlocked > 0) console.log(`  - Release blocked: ${ds.releaseBlocked}`)
    if (ds.releaseReady > 0) console.log(`  - Release ready: ${ds.releaseReady}`)
    console.log(`  - Current active work: ${ds.activeWorkItems > 0 ? ds.activeWorkItems : 'none'}`)
  }

  // Scope coverage (VS-095): surface material unknowns.
  if (exp.scopeCoverage.length > 0) {
    const withUnknowns = exp.scopeCoverage.filter((sc) => sc.unknownModules.length > 0)
    if (withUnknowns.length > 0) {
      console.log('')
      console.log('Scope unknowns:')
      for (const sc of withUnknowns) {
        console.log(`  ${sc.id}: ${sc.unknownModules.join(', ')}`)
      }
    }
    const lowConfidence = exp.scopeCoverage.filter((sc) => sc.scopeConfidence?.level === 'low')
    if (lowConfidence.length > 0) {
      console.log('')
      console.log('Low scope confidence:')
      for (const sc of lowConfidence) {
        console.log(`  ${sc.id}`)
      }
    }
  }

  if (rec.skill) console.log(`Recommended skill: ${rec.skill}`)
  console.log(`Next step: ${rec.label}`)
  if (rec.reason) console.log(`Why: ${rec.reason}`)

  // Parallel (secondary) recommendations (VS-079): ownership, ADRs, remaining candidates.
  if (rec.secondary && rec.secondary.length > 0) {
    console.log('Also:')
    for (const s of rec.secondary) console.log(`  - ${s.label}`)
  }

  // Recommended reusable skills (VS-059) for the recommended agents, if any are installed.
  const installedSkills = discoverInstalledSkills(dir)
  if (installedSkills.length > 0 && assessment.recommendedAgents.length > 0) {
    const recSkills = skillsForAgents(installedSkills, assessment.recommendedAgents)
    if (recSkills.length > 0) {
      console.log('Recommended skills:')
      for (const s of recSkills) console.log(`  - ${s}`)
    }
  }

  // 5b-decisions (VS-075): unmaterialized technical decisions — recommend ADRs before implementing.
  const td = exp.techDecisions
  if (td.candidates > 0 && td.adrs === 0) {
    console.log('')
    console.log(`Tech decisions: ${td.candidates} decision candidate(s) not yet materialized as ADRs.`)
    console.log('  → Use the adr-writing skill to create ADR drafts from `knowledge/tech/decision-candidates.md`')
    console.log('    into `knowledge/tech/decisions/` before implementing affected technical Work Items (`kaddo adr`).')
  }

  // 5b-roadmap (VS-077): if the roadmap has candidates that aren't grounded, recommend refinement
  // before materializing Work Items.
  const rqi = exp.roadmapQuality.initiatives
  if (rqi.needs_refinement) {
    console.log('')
    console.log(`Roadmap quality: ${rqi.grounded}/${rqi.total} initiatives grounded.`)
    console.log('  → Use roadmap-agent to ground roadmap initiatives in capability domains, gaps and source signals')
    console.log('    before `kaddo create --from roadmap`.')
  } else if (rqi.total > 0 && rqi.grounded === rqi.total && exp.roadmap.materialized_work_items === 0) {
    console.log('')
    console.log('Roadmap initiatives are grounded. → Run `kaddo create --from roadmap` to materialize the first Work Item.')
  }

  // 5b-assets (VS-074.2): warn if a recommended agent is outdated vs the current package version.
  const ia = exp.installedAssets
  const outdatedRecommended = ia.agents.items.filter(
    (a) => (a.state === 'outdated' || a.state === 'unknown-version') && assessment.recommendedAgents.includes(a.name),
  )
  if (outdatedRecommended.length > 0) {
    console.log('')
    for (const a of outdatedRecommended) {
      console.log(`Recommended agent ${a.name} is ${a.state} (installed ${a.installed ?? 'unknown'}, available ${a.available}).`)
    }
    console.log('  → Run `kaddo agents update` or review `kaddo agents status`.')
  }

  // 5b-ext. External Knowledge Capsules (VS-054) — remind the agent of external dependencies.
  if (exp.externalCapsules.length > 0) {
    console.log('')
    console.log('External knowledge:')
    for (const cap of exp.externalCapsules) {
      console.log(`  - ${cap.system}${cap.owner ? (' (owner: ' + (cap.owner) + ')') : ''}`)
    }
    console.log('  → Review the relevant capsule before changing integration behavior with it.')
  }
}
