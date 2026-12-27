import { createRequire } from 'node:module'
import { Command } from 'commander'
import { cwd } from './utils/fs.js'
import { runInit } from './commands/init.js'
import { runProjectMode } from './commands/project.js'
import { runScan } from './commands/scan.js'
import { runCreate } from './commands/create.js'
import { runGuard } from './commands/guard.js'
import { runIgnore, runIgnoreList, runIgnoreRemove } from './commands/ignore.js'
import { runExplain } from './commands/explain.js'
import { runContext } from './commands/context.js'
import { runUnderstand } from './commands/understand.js'
import { runClassify } from './commands/classify.js'
import { runStatus } from './commands/status.js'
import { runLearn } from './commands/learn.js'
import { runHistory } from './commands/history.js'
import { runAdd } from './commands/add.js'
import { runOwners, runOwnersSuggest } from './commands/owners.js'
import { runModulesMap, runModulesList } from './commands/modules-map.js'
import { runModulesDiscover, runModulesValidate } from './commands/modules-discover.js'
import { runBootstrap } from './commands/bootstrap.js'
import { runCapsuleExport, runCapsuleAdd } from './commands/capsule.js'
import { runGraphExport } from './commands/graph.js'
import { runTopologyValidate, runTopologyApply } from './commands/topology.js'
import { runResourcesList, runResourcesGet, runResourcesCreate, runResourcesUpdate, runResourcesDelete } from './commands/resources.js'
import {
  runDeprecationList,
  runDeprecationShow,
  runDeprecationStatus,
  runDeprecationPlan,
  runDeprecationAnalyze,
  runDeprecationCandidates,
  runDeprecationCreate,
  runDeprecationAddTarget,
  runDeprecationUpdateTarget,
  runDeprecationRemoveTarget,
  runDeprecationRunbookContext,
  runDeprecationRunbookCreate,
  runDeprecationRunbookValidate,
} from './commands/deprecation.js'
import { runOkfExport, runOkfValidate } from './commands/okf.js'
import {
  runIntegrationsList,
  runIntegrationsStatus,
  runIntegrationsVerify,
  runIntegrationsWorkItems,
  runIntegrationsWorkItem,
  runIntegrationsImport,
} from './commands/integrations.js'
import { runReportImpact } from './commands/report.js'
import { runSavings, runSavingsInit } from './commands/savings.js'
import { runDrift } from './commands/drift.js'
import { runDoctor } from './commands/doctor.js'
import { runQuestions } from './commands/questions.js'
import { runAdaptersInstall, runAdaptersList, runAdaptersStatus } from './commands/adapters.js'
import { runAdr } from './commands/adr.js'
import { runTechOrganize } from './commands/tech.js'
import { runAssetsStatus, runAssetsUpdate } from './commands/assets.js'
import { runReady } from './commands/ready.js'
import { runStart } from './commands/start.js'
import { runAdmin } from './commands/admin.js'
import { runWorkItemImport } from './commands/work-item.js'
import { runPocReport } from './commands/poc.js'
import { runAuditRunCommand, runAuditReportCommand, runAuditLinkCommand, runAuditPlanCommand, runAuditRecommendCommand, runAuditProposeCommand, runAuditCompareCommand, runAuditHandoffCommand, runAuditIngestCommand } from './commands/audit.js'
import { runVerify } from './commands/verify.js'
import { runKnowledgeConsolidate } from './commands/knowledge.js'
import {
  runPlanList, runPlanShow, runPlanProgress, runPlanCreate,
  runPlanStart, runPlanVerify, runPlanComplete, runPlanEvidence,
  runEpicList, runEpicShow, runEpicProgress, runEpicCreate, runEpicAssociate,
  runEpicStart, runEpicVerify, runEpicComplete, runEpicEvidence,
} from './commands/plan.js'
import { runTelemetryStatus, runTelemetryEnable, runTelemetryDisable } from './commands/telemetry.js'
import { runCollaborationShow } from './commands/collaboration.js'
import {
  runInitiativeList,
  runInitiativeShow,
  runInitiativeProgress,
  runInitiativeCandidates,
  runInitiativeCreate,
  runInitiativeUpdate,
  runInitiativeMaterialize,
  runInitiativeAnalyze,
  runInitiativeComplete,
} from './commands/initiative.js'
import { emit, flush } from './core/telemetry.js'
import type { TelemetryInterface, KnownTelemetryEvent } from './core/telemetry-events.js'
import { ensureTelemetryConsent } from './core/telemetry-consent.js'
import { loadConfig } from './core/config.js'
import { scan as scanProject } from './services/scanner.js'

// Single source of truth for the version: read it from package.json at runtime so the CLI
// `--version` can never drift from the published package version. `../package.json` resolves
// relative to dist/index.js (npm always ships package.json). createRequire keeps esbuild from
// trying to inline it at build time.
const require = createRequire(import.meta.url)
const { version } = require('../package.json') as { version: string }

const program = new Command()

program
  .name('kaddo')
  .description('Knowledge Driven Development toolkit')
  .version(version)

program
  .command('init')
  .description('Initialize Kaddo in the current project')
  .option('--mode <mode>', 'Project mode: standard or poc')
  .action(async (opts: { mode?: 'standard' | 'poc' }) => {
    await runInit(opts)
  })

const projectCmd = program
  .command('project')
  .description('Inspect and configure project metadata')

projectCmd
  .command('mode [mode]')
  .description('Show or set the project mode: standard or poc')
  .action((mode: string | undefined) => { runProjectMode(mode) })

program
  .command('scan')
  .description('Detect project stack and suggest domains')
  .action(async () => {
    await runScan()
  })

program
  .command('bootstrap')
  .description('Build the initial knowledge base for a new project (Business → Product → Tech → Delivery)')
  .action(async () => {
    await runBootstrap()
  })

program
  .command('create [type]')
  .description('Create a work item (feature, bugfix, hotfix, spike, chore). Use --from roadmap to create from a roadmap candidate.')
  .option('--from <source>', 'Create from a source artifact (currently: roadmap)')
  .action(async (type: string | undefined, opts: { from?: string }) => {
    await runCreate(type ?? '', opts)
  })

program
  .command('ready <id>')
  .description('Mark a draft Work Item as ready for implementation after human review')
  .option('--yes', 'Skip confirmation prompt')
  .action(async (id: string, opts: { yes?: boolean }) => {
    await runReady(id, opts)
  })

program
  .command('start <id>')
  .description('Start a ready Work Item and move it to in-progress')
  .option('--yes', 'Skip confirmation prompt')
  .action(async (id: string, opts: { yes?: boolean }) => {
    await runStart(id, opts)
  })

const pocCmd = program
  .command('poc')
  .description('Proof of Concept lifecycle helpers')

pocCmd
  .command('report')
  .description('Prepare a deterministic final POC report handoff (no LLM call, no write)')
  .option('--json', 'Output the report context as JSON')
  .action((opts: { json?: boolean }) => { runPocReport(opts) })

const auditCmd = program
  .command('audit')
  .description('Evidence-based technical audit of the project')

auditCmd
  .command('link <runId> <findingId> <workItemId>')
  .description('Associate an audit finding with an existing Work Item after explicit approval')
  .option('--yes', 'Confirm the association')
  .action(runAuditLinkCommand)

auditCmd
  .command('plan [id]')
  .description('Preview remediation actions for a stored audit without modifying Planning')
  .option('--json', 'Emit the preview as JSON')
  .action(runAuditPlanCommand)

auditCmd
  .command('recommend [id]')
  .description('Build prioritized, evidence-based remediation recommendations for a stored audit (read-only)')
  .option('--json', 'Emit the recommendations as JSON')
  .action((id: string | undefined, opts: { json?: boolean }) => {
    runAuditRecommendCommand(id, opts)
  })

auditCmd
  .command('propose [id]')
  .description('Propose Planning integration (reviewable candidates + canonical handoff) for a stored audit (read-only)')
  .option('--json', 'Emit the proposal as JSON')
  .option('--initiative <id>', 'Proposed target Initiative for new candidates (suggestion only, never written)')
  .option('--epic <id>', 'Proposed target Epic (suggestion only, never written)')
  .action((id: string | undefined, opts: { json?: boolean; initiative?: string; epic?: string }) => {
    runAuditProposeCommand(id, opts)
  })

auditCmd
  .command('compare <beforeId> <afterId>')
  .description('Compare two stored audits without modifying them')
  .option('--json', 'Emit comparison as JSON')
  .action(runAuditCompareCommand)

auditCmd
  .command('run')
  .description('Run an audit (Discover → analyze → correlate → report) and write derived artifacts')
  .option('--module <id...>', 'Audit only these module(s)')
  .option('--paths <glob...>', 'Audit only these path(s)')
  .option('--json', 'Emit the AuditRun JSON to stdout instead of a summary')
  .option('--publish', 'Also write the canonical report under knowledge/tech/audits/ (asks to confirm)')
  .option('--yes', 'Skip the --publish confirmation prompt')
  .action(async (opts: { module?: string[]; paths?: string[]; json?: boolean; publish?: boolean; yes?: boolean }) => {
    await runAuditRunCommand(opts)
  })

auditCmd
  .command('report [id]')
  .description('List past audits or show one (read-only); filter its findings')
  .option('--list', 'List the persisted audits instead of showing one')
  .option('--consultative', 'Render the consultative technical assessment report for the run (read-only)')
  .option('--severity <list>', 'Filter findings by severity (comma-separated: critical,high,medium,low,info)')
  .option('--category <list>', 'Filter findings by category (comma-separated)')
  .option('--confidence <list>', 'Filter findings by confidence (comma-separated: confirmed,likely,inferred)')
  .option('--module <id...>', 'Filter findings by module')
  .option('--json', 'Emit JSON instead of a human summary')
  .action((id: string | undefined, opts: { list?: boolean; consultative?: boolean; severity?: string; category?: string; confidence?: string; module?: string[]; json?: boolean }) => {
    runAuditReportCommand(id, opts)
  })

auditCmd
  .command('handoff')
  .description('Build a provider-agnostic AI-assisted audit handoff for any LLM environment (read-only)')
  .option('--module <id...>', 'Scope the audit to these module(s)')
  .option('--paths <glob...>', 'Scope the audit to these path(s)')
  .option('--json', 'Emit the handoff as JSON instead of copyable text')
  .action((opts: { module?: string[]; paths?: string[]; json?: boolean }) => {
    runAuditHandoffCommand(opts)
  })

auditCmd
  .command('ingest <file>')
  .description('Receive agent findings (JSON) into the Audit contract and persist a derived run')
  .option('--module <id...>', 'Scope recorded for the run')
  .option('--paths <glob...>', 'Scope recorded for the run')
  .option('--agent <name>', 'Agent name recorded in provenance (default: audit-agent)')
  .option('--merge-with <runId>', 'Merge against a prior run\'s findings (first occurrence wins)')
  .option('--json', 'Emit the run and diagnostics as JSON')
  .action((file: string, opts: { module?: string[]; paths?: string[]; agent?: string; mergeWith?: string; json?: boolean }) => {
    runAuditIngestCommand(file, opts)
  })

const capsuleCmd = program
  .command('capsule')
  .description('Export this project as a Knowledge Capsule, or import an external one as context')

capsuleCmd
  .command('export')
  .description('Write a Knowledge Capsule about this project to .kaddo/exports/')
  .option('--scope <scope>', 'Export scope: "system" includes all mapped modules')
  .option('--module <id>', 'Export a capsule for a specific mapped module')
  .action((opts: { scope?: string; module?: string }) => {
    runCapsuleExport(opts)
  })

capsuleCmd
  .command('add <path>')
  .description('Register an external Knowledge Capsule as project context (.kaddo/external.yml)')
  .action((path: string) => {
    runCapsuleAdd(path)
  })

const graphCmd = program
  .command('graph')
  .description('Export the lightweight, file-based knowledge graph of the project')

graphCmd
  .command('export')
  .description('Write the knowledge graph to .kaddo/graph.json and .kaddo/graph.mmd')
  .option('--scope <scope>', 'Graph scope: active (default) or all')
  .option('--format <format>', 'Output format: json, mermaid (default: both)')
  .action((opts: { scope?: string; format?: string }) => {
    runGraphExport(opts)
  })

const knowledgeCmd = program
  .command('knowledge')
  .description('Operate on the canonical knowledge base (consolidation analysis — read-only, no LLM)')

knowledgeCmd
  .command('consolidate')
  .description('Analyze canonical knowledge and write a reviewable Consolidation Plan to .kaddo/ (no changes to knowledge/)')
  .option('--layer <layer>', 'Limit the analysis to one layer: business, product, tech, delivery')
  .option('--module <id>', 'Limit the analysis to artifacts affecting one mapped module')
  .option('--scope <scope>', 'Analysis scope: all (default)')
  .action((opts: { layer?: string; module?: string; scope?: string }) => {
    runKnowledgeConsolidate(opts)
  })

const planCmd = program
  .command('plan')
  .description('Delivery Plans — milestones, epics and verifiable progress (WI-074)')
planCmd.command('list').description('List delivery plans with progress').action(() => runPlanList())
planCmd.command('show <id>').description('Show a delivery plan, its milestones and epics').action((id: string) => runPlanShow(id))
planCmd.command('progress <id>').description('Planning coverage, delivery progress and completion readiness').action((id: string) => runPlanProgress(id))
planCmd.command('create').description('Create a new delivery plan (interactive)').action(() => { void runPlanCreate() })
planCmd.command('start <id>').description('Transition a Delivery Plan to in-progress (WI-078)').action((id: string) => runPlanStart(id))
planCmd.command('verify <id>').description('Evidence-based completion readiness of a Plan (read-only)').option('--json', 'Machine-readable output').action((id: string, o: { json?: boolean }) => runPlanVerify(id, o))
planCmd.command('evidence <id>').description('Record outcome (or milestone exit) verification evidence')
  .requiredOption('--criterion <text>', 'The declared success / exit criterion')
  .option('--status <status>', 'passed | failed | not-verified | manual-review-required', 'passed')
  .option('--evidence <text>', 'What the evidence shows').option('--reference <ref>', 'File, test, ADR or report')
  .option('--method <method>', 'automated | manual').option('--milestone <id>', 'Verify a milestone exit criterion instead of a Plan success criterion')
  .option('--by <who>', 'Who verified it')
  .action((id: string, o: Record<string, string>) => runPlanEvidence(id, o))
planCmd.command('complete <id>').description('Complete a Plan after an evidence-based review (human-gated)')
  .option('-y, --yes', 'Skip the confirmation prompt').option('--by <who>', 'Who approved the completion')
  .action((id: string, o: { yes?: boolean; by?: string }) => { void runPlanComplete(id, o) })

const epicCmd = program
  .command('epic')
  .description('Delivery Epics — significant outcomes spanning Initiatives and Work Items (WI-074)')
epicCmd.command('list').description('List epics with progress').action(() => runEpicList())
epicCmd.command('show <id>').description('Show an epic, its plan/milestone and initiatives').action((id: string) => runEpicShow(id))
epicCmd.command('progress <id>').description('Planning coverage, delivery progress and completion readiness').action((id: string) => runEpicProgress(id))
epicCmd.command('create').description('Create a new epic (interactive)').action(() => { void runEpicCreate() })
epicCmd.command('associate <epicId> <initiativeId>').description('Associate an existing Initiative with an Epic').action((e: string, i: string) => { void runEpicAssociate(e, i) })
epicCmd.command('start <id>').description('Transition an Epic to in-progress (WI-078)').action((id: string) => runEpicStart(id))
epicCmd.command('verify <id>').description('Evidence-based completion readiness of an Epic (read-only)').option('--json', 'Machine-readable output').action((id: string, o: { json?: boolean }) => runEpicVerify(id, o))
epicCmd.command('evidence <id>').description('Record outcome verification evidence for a success criterion')
  .requiredOption('--criterion <text>', 'The declared success criterion')
  .option('--status <status>', 'passed | failed | not-verified | manual-review-required', 'passed')
  .option('--evidence <text>', 'What the evidence shows').option('--reference <ref>', 'File, test, ADR or report')
  .option('--method <method>', 'automated | manual').option('--by <who>', 'Who verified it')
  .action((id: string, o: Record<string, string>) => runEpicEvidence(id, o))
epicCmd.command('complete <id>').description('Complete an Epic after an evidence-based review (human-gated)')
  .option('-y, --yes', 'Skip the confirmation prompt').option('--by <who>', 'Who approved the completion')
  .action((id: string, o: { yes?: boolean; by?: string }) => { void runEpicComplete(id, o) })

const topologyCmd = program
  .command('topology')
  .description('Validate and apply a semantic system topology proposal (agent proposes, human confirms, Core applies)')

topologyCmd
  .command('validate <file>')
  .description('Validate a topology proposal file deterministically (no write)')
  .action((file: string) => {
    runTopologyValidate(file)
  })

topologyCmd
  .command('apply <file>')
  .description('Apply a validated topology proposal to the canonical artifact after human confirmation')
  .option('-y, --yes', 'Skip the confirmation prompt (for already-approved automation)')
  .action((file: string, opts: { yes?: boolean }) => {
    runTopologyApply(file, opts)
  })

const resourcesCmd = program
  .command('resources')
  .description('List and inspect Project Resources — external systems the project uses (read-only, no secrets)')

resourcesCmd
  .command('list')
  .description('List Project Resources defined under knowledge/tech/resources/')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => runResourcesList(cwd(), opts))

resourcesCmd
  .command('get <id>')
  .description('Show one Project Resource: purpose, interfaces, boundaries and auth references')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runResourcesGet(id, cwd(), opts))

resourcesCmd
  .command('create')
  .description('Create a Project Resource (interactive, or with --title/--type). Writes via Core.')
  .option('--title <title>', 'Resource name')
  .option('--type <type>', 'Resource type (database, cloud, api, queue, storage, repository, platform, service, other)')
  .option('--provider <provider>', 'Provider/platform')
  .option('--scope <scope>', 'Ownership scope: system | module')
  .option('--module <id>', 'Module id (implies module scope)')
  .option('--json', 'Output JSON')
  .action(async (opts: { title?: string; type?: string; provider?: string; scope?: string; module?: string; json?: boolean }) => { await runResourcesCreate(opts, cwd()) })

resourcesCmd
  .command('update <id>')
  .description('Update a Project Resource (no-lossy). Pass the fields to change.')
  .option('--title <title>', 'New title')
  .option('--type <type>', 'New resource type')
  .option('--provider <provider>', 'New provider')
  .option('--purpose <purpose>', 'New purpose')
  .option('--scope <scope>', 'Ownership scope: system | module')
  .option('--module <id>', 'Module id (implies module scope)')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { title?: string; type?: string; provider?: string; purpose?: string; scope?: string; module?: string; json?: boolean }) => runResourcesUpdate(id, opts, cwd()))

resourcesCmd
  .command('delete <id>')
  .description('Delete a Project Resource after showing what references it (requires confirmation)')
  .option('-y, --yes', 'Skip the confirmation prompt')
  .option('--json', 'Output JSON')
  .action(async (id: string, opts: { yes?: boolean; json?: boolean }) => { await runResourcesDelete(id, opts, cwd()) })

const deprecationCmd = program
  .command('deprecation')
  .description('Controlled Deprecation — plan the safe, traceable retirement of legacy functionality')

deprecationCmd
  .command('list')
  .description('List Deprecation Plans under knowledge/legacy/deprecations/')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => runDeprecationList(cwd(), opts))

deprecationCmd
  .command('show <id>')
  .description('Show one Deprecation Plan: purpose, targets, lifecycle and environments')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationShow(id, cwd(), opts))

deprecationCmd
  .command('status <id>')
  .description('Pipeline view: target counts by lifecycle state + targets eligible for removal review')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationStatus(id, cwd(), opts))

deprecationCmd
  .command('plan <id>')
  .description('Derive the removal waves (dependents first) from depends_on_removal')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationPlan(id, cwd(), opts))

deprecationCmd
  .command('analyze <id>')
  .description('Per-target unused-confidence from usage evidence (never auto-removes)')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationAnalyze(id, cwd(), opts))

deprecationCmd
  .command('candidates <id>')
  .description('Propose Work Item candidates from the plan (one WI per wave/module). Does not create WIs.')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationCandidates(id, cwd(), opts))

deprecationCmd
  .command('create')
  .description('Create a Deprecation Plan (interactive, or with --title). Writes via Core.')
  .option('--title <title>', 'Plan title')
  .option('--purpose <purpose>', 'What this plan retires and why')
  .option('--status <status>', 'Plan status (default: draft)')
  .option('--json', 'Output JSON')
  .action(async (opts: { title?: string; purpose?: string; status?: string; json?: boolean }) => { await runDeprecationCreate(opts, cwd()) })

deprecationCmd
  .command('add-target <planId>')
  .description('Add a typed Deprecation Target to a plan (no-lossy). Writes via Core.')
  .option('--id <id>', 'Explicit target id (otherwise derived)')
  .option('--type <type>', 'Target type: module|route|function|ui|job|database-object|integration|config|other')
  .option('--locator <locator>', 'Type-appropriate locator (path#symbol, route, DB object…)')
  .option('--title <title>', 'Human title')
  .option('--lifecycle <state>', 'Lifecycle state (default: candidate)')
  .option('--resource <id>', 'Project Resource id (RES-…) for database/external targets')
  .option('--module <id>', 'Module id (validated against .kaddo/modules.yml)')
  .option('--depends-on <ids>', 'Comma-separated target ids that must retire before this one')
  .option('--json', 'Output JSON')
  .action((planId: string, opts: { id?: string; type?: string; locator?: string; title?: string; lifecycle?: string; resource?: string; module?: string; dependsOn?: string; json?: boolean }) => runDeprecationAddTarget(planId, opts, cwd()))

deprecationCmd
  .command('update-target <planId> <targetId>')
  .description('Update a target in place (no-lossy). Pass the fields to change.')
  .option('--type <type>', 'New target type')
  .option('--locator <locator>', 'New locator')
  .option('--title <title>', 'New title')
  .option('--lifecycle <state>', 'New lifecycle state')
  .option('--resource <id>', 'Project Resource id')
  .option('--module <id>', 'Module id')
  .option('--depends-on <ids>', 'Comma-separated target ids that must retire before this one')
  .option('--json', 'Output JSON')
  .action((planId: string, targetId: string, opts: { type?: string; locator?: string; title?: string; lifecycle?: string; resource?: string; module?: string; dependsOn?: string; json?: boolean }) => runDeprecationUpdateTarget(planId, targetId, opts, cwd()))

deprecationCmd
  .command('remove-target <planId> <targetId>')
  .description('Remove a target after showing what depends on it (requires confirmation)')
  .option('-y, --yes', 'Skip the confirmation prompt')
  .option('--json', 'Output JSON')
  .action(async (planId: string, targetId: string, opts: { yes?: boolean; json?: boolean }) => { await runDeprecationRemoveTarget(planId, targetId, opts, cwd()) })

const deprecationRunbookCmd = deprecationCmd
  .command('runbook')
  .description('Prepare and validate versioned production runbooks (never executes production commands)')

deprecationRunbookCmd
  .command('context <planId> <targetId>')
  .description('Show bounded target/resource/evidence context and safeguards (read-only)')
  .option('--json', 'Output JSON')
  .action((planId: string, targetId: string, opts: { json?: boolean }) => runDeprecationRunbookContext(planId, targetId, cwd(), opts))

deprecationRunbookCmd
  .command('create <planId> <targetId>')
  .description('Create a production runbook proposal; execution always remains manual')
  .option('--json', 'Output JSON')
  .action((planId: string, targetId: string, opts: { json?: boolean }) => runDeprecationRunbookCreate(planId, targetId, cwd(), opts))

deprecationRunbookCmd
  .command('validate <id>')
  .description('Validate required sections and the human approval boundary')
  .option('--json', 'Output JSON')
  .action((id: string, opts: { json?: boolean }) => runDeprecationRunbookValidate(id, cwd(), opts))

const okfCmd = program
  .command('okf')
  .description('Open Knowledge Format (OKF v0.2) — export/validate a portable knowledge bundle (optional interoperability)')

okfCmd
  .command('export')
  .description('Export canonical knowledge as an OKF v0.2 bundle (read-only; default .kaddo/okf)')
  .option('--output <dir>', 'Output directory (default: .kaddo/okf)')
  .option('--with-reports', 'Also project Impact/Drift/Savings reports as concepts (adds a generation timestamp)')
  .option('--with-agents', 'Also include agent/workflow instruction docs (under agents/); excluded by default')
  .option('--json', 'Output JSON')
  .action((opts: { output?: string; withReports?: boolean; withAgents?: boolean; json?: boolean }) => runOkfExport(opts, cwd()))

okfCmd
  .command('validate [location]')
  .description('Validate an OKF bundle: conformance errors vs warnings vs info (read-only, permissive)')
  .option('--json', 'Output JSON')
  .action((location: string | undefined, opts: { json?: boolean }) => runOkfValidate(location, opts, cwd()))

const integrationsCmd = program
  .command('integrations')
  .description('Connect Kaddo to external work systems (read-first; import requires human confirmation)')

integrationsCmd
  .command('list')
  .description('List configured integrations and their capabilities')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => runIntegrationsList(cwd(), opts))

integrationsCmd
  .command('status')
  .description('Verify each enabled integration and report its connection status')
  .option('--json', 'Output JSON')
  .action(async (opts: { json?: boolean }) => { await runIntegrationsStatus(cwd(), opts) })

integrationsCmd
  .command('verify <id>')
  .description('Verify one integration can actually connect (distinguishes configured from usable)')
  .option('--json', 'Output JSON')
  .action(async (id: string, opts: { json?: boolean }) => { await runIntegrationsVerify(cwd(), id, opts) })

integrationsCmd
  .command('work-items <id>')
  .description('List external work items from an integration (paginated, read-only)')
  .option('--json', 'Output JSON')
  .option('--cursor <cursor>', 'Pagination cursor from a previous page')
  .option('--page-size <n>', 'Items per page')
  .option('--status <status>', 'Filter by external status')
  .option('--query <text>', 'Free-text filter')
  .action(async (id: string, opts: { json?: boolean; cursor?: string; pageSize?: string; status?: string; query?: string }) => {
    await runIntegrationsWorkItems(cwd(), id, opts)
  })

integrationsCmd
  .command('work-item <id> <external-id>')
  .description('Read a single external work item (read-only)')
  .option('--json', 'Output JSON')
  .action(async (id: string, externalId: string, opts: { json?: boolean }) => { await runIntegrationsWorkItem(cwd(), id, externalId, opts) })

integrationsCmd
  .command('import <id> <external-id>')
  .description('Preview and, after confirmation, import an external work item as a Draft Work Item')
  .option('--type <type>', 'Kaddo Work Item type (required to create; never inferred from the external type)')
  .option('-y, --yes', 'Skip the confirmation prompt (for already-approved automation)')
  .action(async (id: string, externalId: string, opts: { type?: string; yes?: boolean }) => {
    await runIntegrationsImport(cwd(), id, externalId, opts)
  })

const workItemCmd = program
  .command('work-item')
  .description('Work Item operations')

workItemCmd
  .command('import [file]')
  .description('Import a Work Item from text or file into Kaddo as a Draft (import ≠ execute)')
  .option('--text <content>', 'Import from inline text instead of a file')
  .option('--type <type>', 'Kaddo Work Item type (feature/bugfix/hotfix/spike/chore)')
  .option('-y, --yes', 'Skip the confirmation prompt')
  .action(async (file: string | undefined, opts: { text?: string; type?: string; yes?: boolean }) => {
    await runWorkItemImport(cwd(), file, opts)
  })

const reportCmd = program
  .command('report')
  .description('Generate Kaddo reports')

reportCmd
  .command('impact')
  .description('Knowledge Impact Report: knowledge health, coverage, traceability, readiness (deterministic, no LLM)')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--scope <scope>', 'Scope: all (default — accumulated impact) or active')
  .option('--details', 'Include the complete Markdown inventory')
  .option('--output <path>', 'Write the report to a file (e.g. .kaddo/reports/impact-report.md)')
  .action((opts: { json?: boolean; output?: string; scope?: string; details?: boolean }) => {
    runReportImpact(opts)
  })

// Convenience alias: `kaddo impact`.
program
  .command('impact')
  .description('Alias for `kaddo report impact`')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--scope <scope>', 'Scope: all (default — accumulated impact) or active')
  .option('--details', 'Include the complete Markdown inventory')
  .option('--output <path>', 'Write the report to a file')
  .action((opts: { json?: boolean; output?: string; scope?: string; details?: boolean }) => {
    runReportImpact(opts)
  })

reportCmd
  .command('savings')
  .description('Estimated Savings Report: evidence-based time/effort/value estimates (deterministic, no LLM)')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--scope <scope>', 'Scope: all (default) or active')
  .option('--output <path>', 'Write the report to a file (e.g. .kaddo/reports/savings-report.md)')
  .action((opts: { json?: boolean; output?: string; scope?: string }) => {
    runSavings(opts)
  })

const savingsCmd = program
  .command('savings')
  .description('Estimated Savings Report from impact evidence + configurable assumptions')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--scope <scope>', 'Scope: all (default) or active')
  .option('--output <path>', 'Write the report to a file')
  .action((opts: { json?: boolean; output?: string; scope?: string }) => {
    runSavings(opts)
  })

savingsCmd
  .command('init')
  .description('Create an editable `.kaddo/savings.yml` with savings assumptions')
  .option('--force', 'Overwrite an existing .kaddo/savings.yml')
  .action((opts: { force?: boolean }) => {
    runSavingsInit(opts)
  })

reportCmd
  .command('drift')
  .description('Drift Trend Report from recorded guard history (deterministic, no LLM)')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--output <path>', 'Write the report to a file (e.g. .kaddo/reports/drift-report.md)')
  .action((opts: { json?: boolean; output?: string }) => {
    runDrift(opts)
  })

program
  .command('drift')
  .description('Drift Trend Report from recorded `kaddo guard --record` history')
  .option('--json', 'Output JSON instead of Markdown')
  .option('--output <path>', 'Write the report to a file')
  .action((opts: { json?: boolean; output?: string }) => {
    runDrift(opts)
  })

program
  .command('doctor')
  .description('Check project against Kaddo conventions; --fix applies idempotent fixes (e.g. .gitignore)')
  .option('--fix', 'Apply idempotent fixes for checks that need them')
  .option('--json', 'Output machine-readable JSON')
  .action((opts: { fix?: boolean; json?: boolean }) => {
    runDoctor(opts)
  })

const questionsAction = (opts: { json?: boolean; output?: string }) => runQuestions(opts)
program
  .command('questions')
  .description('Open-questions readiness gate: blocking/important/deferred decisions before the roadmap')
  .option('--json', 'Output JSON instead of a summary')
  .option('--output <path>', 'Write the report to a file (e.g. .kaddo/reports/questions-report.md)')
  .action(questionsAction)

program
  .command('readiness')
  .description('Alias for `kaddo questions`')
  .option('--json', 'Output JSON instead of a summary')
  .option('--output <path>', 'Write the report to a file')
  .action(questionsAction)

const agentsCmd = program
  .command('agents')
  .description('Inspect and update installed Kaddo agents (version status)')
agentsCmd
  .command('status')
  .description('Show installed agents, their version and whether they are up to date')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => runAssetsStatus('agent', opts))
agentsCmd
  .command('update')
  .description('Refresh outdated agents (never overwrites modified files without --force)')
  .option('--force', 'Overwrite unknown-version / locally-modified agents')
  .action((opts: { force?: boolean }) => runAssetsUpdate('agent', opts))

const skillsCmd = program
  .command('skills')
  .description('Inspect and update installed Kaddo skills (version status)')
skillsCmd
  .command('status')
  .description('Show installed skills, their version and whether they are up to date')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => runAssetsStatus('skill', opts))
skillsCmd
  .command('update')
  .description('Refresh outdated skills (never overwrites modified files without --force)')
  .option('--force', 'Overwrite unknown-version / locally-modified skills')
  .action((opts: { force?: boolean }) => runAssetsUpdate('skill', opts))

const techCmd = program
  .command('tech')
  .description('Organize the knowledge/tech/ structure (core vs discovery vs decisions)')
techCmd
  .command('organize')
  .description('Move discovery artifacts into knowledge/tech/discovery/ (never overwrites, no content change)')
  .action(() => {
    runTechOrganize()
  })

program
  .command('adr')
  .alias('decisions')
  .description('List technical decision candidates and the ADR files to create from them (read-only)')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => {
    runAdr(opts)
  })

const adaptersCmd = program
  .command('adapters')
  .description('Generate adapters that project Kaddo knowledge for external coding agents')

adaptersCmd
  .command('install <adapter>')
  .description('Generate an adapter file (codex/opencode/antigravity/kiro → AGENTS.md, claude → CLAUDE.md) from Kaddo knowledge')
  .option('--force', 'Overwrite an existing output file')
  .option('--inject', 'Add or update only the Kaddo block in an existing file, preserving the rest')
  .option('--dry-run', 'Print the content without writing files')
  .action((adapter: string, opts: { force?: boolean; inject?: boolean; dryRun?: boolean }) => {
    runAdaptersInstall(adapter, opts)
  })

adaptersCmd
  .command('list')
  .alias('ls')
  .description('List the supported adapters and their target files')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => {
    runAdaptersList(opts)
  })

adaptersCmd
  .command('status')
  .alias('check')
  .description('Show the install state of each adapter in this project (read-only)')
  .option('--json', 'Output JSON')
  .action((opts: { json?: boolean }) => {
    runAdaptersStatus(opts)
  })

// Alias: `kaddo export <adapter>`.
program
  .command('export <adapter>')
  .description('Alias for `kaddo adapters install <adapter>` (codex/opencode/antigravity/kiro → AGENTS.md, claude → CLAUDE.md)')
  .option('--force', 'Overwrite an existing output file')
  .option('--inject', 'Add or update only the Kaddo block in an existing file, preserving the rest')
  .option('--dry-run', 'Print the content without writing files')
  .action((adapter: string, opts: { force?: boolean; inject?: boolean; dryRun?: boolean }) => {
    runAdaptersInstall(adapter, opts)
  })

program
  .command('guard')
  .description('Check if modified code has related artifacts that were not updated')
  .option('--staged', 'Check only staged files')
  .option('--no-interactive', 'Disable interactive ignore prompts')
  .option('--ci', 'CI mode: output JSON, no prompts, non-blocking')
  .option('--json', 'Output JSON (alias for --ci)')
  .option('--workspace', 'Also check local mapped module repos from .kaddo/modules.yml (opt-in)')
  .option('--include-archived', 'Include archived Work Items in ownership matching (excluded by default)')
  .option('--record', 'Record this run to .kaddo/history/ for drift trend reporting')
  .action(async (opts: { staged?: boolean; interactive?: boolean; ci?: boolean; json?: boolean; workspace?: boolean; includeArchived?: boolean; record?: boolean }) => {
    await runGuard(opts)
  })

const ignoreCmd = program
  .command('ignore')
  .description('Manage guard ignore list')

ignoreCmd
  .command('add <artifact-id> <reason>')
  .description('Ignore an artifact in future guard runs')
  .action((artifactId: string, reason: string) => {
    runIgnore(artifactId, reason)
  })

ignoreCmd
  .command('list')
  .description('List all active ignores')
  .action(() => {
    runIgnoreList()
  })

ignoreCmd
  .command('remove <artifact-id>')
  .description('Remove an artifact from the ignore list')
  .action((artifactId: string) => {
    runIgnoreRemove(artifactId)
  })

program
  .command('explain')
  .description('Explain the Knowledge Repository for humans or agents')
  .option('--for <audience>', 'Output format: human (default) or agent')
  .option('--scope <domain>', 'Limit to a specific domain or keyword')
  .option('--type <type>', 'Limit to a specific artifact type (adr, rfc, feature, etc.)')
  .option('--since <date>', 'Limit to artifacts created since date (YYYY-MM-DD)')
  .action((opts: { for?: string; scope?: string; type?: string; since?: string }) => {
    runExplain({ for: opts.for as 'human' | 'agent' | undefined, scope: opts.scope, type: opts.type, since: opts.since })
  })

program
  .command('context')
  .description('Generate an LLM context pack (.kaddo/context-pack.md + .json) for agent handoff')
  .option('--format <format>', 'Output format: markdown, json (default: both)')
  .action((opts: { format?: string }) => {
    runContext(opts)
  })

program
  .command('understand')
  .description('Guide the CLI → LLM handoff: refresh the context pack and recommend agents by project state')
  .action(() => {
    runUnderstand()
  })

program
  .command('status')
  .description('Show the current state of the Knowledge Repository')
  .action(() => { runStatus() })

program
  .command('learn [artifact-id]')
  .description('Close a work item and record what was learned')
  .option('--force', 'Force completion despite blocking conditions')
  .action(async (artifactId: string | undefined, opts: { force?: boolean }) => { await runLearn(artifactId, opts) })

program
  .command('verify <id>')
  .description('Verify implementation evidence and acceptance criteria for a Work Item')
  .option('--json', 'Output JSON')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(async (id: string, opts: { json?: boolean; yes?: boolean }) => { await runVerify(id, opts) })

program
  .command('history')
  .description('List work items with optional filters')
  .option('--domain <domain>', 'Filter by domain')
  .option('--type <type>', 'Filter by type (feature, bugfix, hotfix, spike...)')
  .option('--status <status>', 'Filter by status (in-progress, done, cancelled)')
  .option('--limit <n>', 'Limit number of results', parseInt)
  .action((opts: { domain?: string; type?: string; status?: string; limit?: number }) => {
    runHistory(opts)
  })

program
  .command('classify')
  .description('Check if the declared work item type is consistent with observed signals in the diff')
  .option('--type <type>', 'Declared work item type (overrides active work item)')
  .option('--level <level>', 'Declared knowledge level (used with --type)')
  .option('--staged', 'Check only staged files')
  .action(async (opts: { type?: string; level?: string; staged?: boolean }) => {
    await runClassify(opts)
  })

program
  .command('owners [action]')
  .description('List domain owners, or run `owners suggest` to declare code ownership on artifacts')
  .option('--domain <domain>', 'Show owners for a specific domain')
  .action(async (action: string | undefined, opts: { domain?: string }) => {
    if (action === 'suggest') {
      await runOwnersSuggest()
    } else {
      runOwners(opts)
    }
  })

// VS-093: singular `kaddo module` redirects to `kaddo modules`.
program
  .command('module')
  .description('(deprecated) Use `kaddo modules` instead')
  .allowUnknownOption()
  .action(() => {
    console.log('Unknown command `module`.')
    console.log('Did you mean `kaddo modules list`?')
  })

const modulesCmd = program
  .command('modules')
  .description('Discover, map, list and validate multirepo modules')

modulesCmd
  .command('discover')
  .description('Discover sibling repositories configured as Kaddo modules')
  .option('--apply', 'Persist discovered modules to .kaddo/modules.yml')
  .action(async (opts: { apply?: boolean }) => { await runModulesDiscover(opts) })

modulesCmd
  .command('map [path]')
  .description('Register a repository as a module manually')
  .action(async (modulePath: string | undefined) => { await runModulesMap(undefined, modulePath) })

modulesCmd
  .command('list')
  .description('List mapped modules from .kaddo/modules.yml')
  .action(() => { runModulesList() })

modulesCmd
  .command('validate')
  .description('Validate registered modules against their current configuration')
  .action(() => { runModulesValidate() })

program
  .command('add [module]')
  .description('Install an optional Kaddo module (adr, incident, rfc, migration, legacy, agents, skills, standards, security, stack, git-strategy)')
  .option('--all', 'For `add agents` / `add skills`: install every item (not just the recommended set)')
  .option('--group <name>', 'For `add agents`: business|product|tech|delivery|utilities. For `add skills`: delivery|tech|integration')
  .action((moduleName: string | undefined, opts: { all?: boolean; group?: string }) => {
    runAdd(moduleName ?? '', { all: opts.all, group: opts.group })
  })

program
  .command('admin')
  .description('Start Kaddo Admin — a local web interface for the project knowledge')
  .option('--port <port>', 'Server port (default: 4173)', parseInt)
  .option('--host <host>', 'Server host (default: 127.0.0.1)')
  .option('--no-open', 'Do not open the browser automatically')
  .action(async (opts: { port?: number; host?: string; open?: boolean }) => {
    await runAdmin({ port: opts.port, host: opts.host, noOpen: opts.open === false })
  })

const initiativeCmd = program
  .command('initiative')
  .description('Manage initiatives — the optional outcome layer over Work Items')

initiativeCmd
  .command('list')
  .description('List initiatives with planning and delivery progress')
  .action(() => { runInitiativeList() })

initiativeCmd
  .command('show <id>')
  .description('Show an initiative, its metadata and candidates')
  .action((id: string) => { runInitiativeShow(id) })

initiativeCmd
  .command('progress <id>')
  .description('Show planning coverage and delivery progress for an initiative')
  .action((id: string) => { runInitiativeProgress(id) })

initiativeCmd
  .command('candidates <id>')
  .description('List the Work Item candidates of an initiative')
  .action((id: string) => { runInitiativeCandidates(id) })

initiativeCmd
  .command('create')
  .description('Create a new initiative')
  .option('--title <title>', 'Initiative title (prompts if omitted)')
  .action(async (opts: { title?: string }) => { await runInitiativeCreate(opts) })

initiativeCmd
  .command('update <id>')
  .description('Update an initiative status (valid lifecycle transitions only)')
  .option('--status <status>', 'New status: planned, in-progress, completed, deferred, cancelled')
  .action(async (id: string, opts: { status?: string }) => { await runInitiativeUpdate(id, opts) })

initiativeCmd
  .command('materialize <id> <candidateId>')
  .description('Materialize an initiative candidate into a draft Work Item')
  .action((id: string, candidateId: string) => { runInitiativeMaterialize(id, candidateId) })

initiativeCmd
  .command('analyze <id>')
  .description('Analyze an initiative: success-criteria coverage, gaps, and suggested candidates')
  .action((id: string) => { runInitiativeAnalyze(id) })

initiativeCmd
  .command('complete <id>')
  .description('Review completion readiness and mark an initiative completed (human-confirmed)')
  .option('--yes', 'Skip the confirmation prompt')
  .action(async (id: string, opts: { yes?: boolean }) => { await runInitiativeComplete(id, opts) })

const collaborationCmd = program
  .command('collaboration')
  .description('Read declared responsibility and bounded, read-only local Git evidence')

collaborationCmd
  .command('show <id>')
  .description('Show collaboration evidence for one Work Item')
  .action(async (id: string) => { await runCollaborationShow(cwd(), id) })

const telemetryCmd = program
  .command('telemetry')
  .description('Manage anonymous usage telemetry')

telemetryCmd
  .command('status')
  .description('Show telemetry status (enabled, registered, pending events)')
  .action(() => { runTelemetryStatus() })

telemetryCmd
  .command('enable')
  .description('Enable anonymous usage telemetry')
  .action(() => { runTelemetryEnable() })

telemetryCmd
  .command('disable')
  .description('Disable anonymous usage telemetry')
  .action(() => { runTelemetryDisable() })

const LIFECYCLE_EVENTS: Record<string, KnownTelemetryEvent> = {
  context: 'knowledge_generated',
  explain: 'knowledge_generated',
  understand: 'knowledge_generated',
}

const CAPSULE_EVENTS: Record<string, KnownTelemetryEvent> = {
  export: 'capsule_exported',
  add: 'capsule_imported',
}

const CONSENT_SKIP_COMMANDS = new Set(['status', 'enable', 'disable'])

program.hook('preAction', async (_thisCommand, actionCommand) => {
  const name = actionCommand.name()
  const parent = actionCommand.parent?.name()
  if (parent === 'telemetry' && CONSENT_SKIP_COMMANDS.has(name)) return

  try {
    const dir = cwd()
    const config = loadConfig(dir)
    if (config) await ensureTelemetryConsent(dir, config)
  } catch {
    // never block a command due to consent check failure
  }
})

const commandStart = Date.now()

program.hook('postAction', (_thisCommand, actionCommand) => {
  const name = actionCommand.name()
  const parent = actionCommand.parent?.name()
  const iface: TelemetryInterface = 'cli'
  const durationMs = Date.now() - commandStart

  if (name === 'status' || name === 'enable' || name === 'disable') return

  const lifecycleEvent = LIFECYCLE_EVENTS[name]
  if (lifecycleEvent) {
    void emit(cwd(), lifecycleEvent, iface, {}).catch(() => {})
  }

  if (parent === 'capsule' && CAPSULE_EVENTS[name]) {
    void emit(cwd(), CAPSULE_EVENTS[name], iface, { interface: iface }).catch(() => {})
  }

  if (name === 'scan') {
    // Reuse the scanner's normalized public labels; never send paths or package names.
    const detected = scanProject(cwd())
    const properties = {
      ...(detected.language !== 'unknown' ? { languages: [detected.language] } : {}),
      ...(detected.framework !== 'unknown' && detected.framework !== 'none'
        ? { frameworks: [detected.framework === 'next' ? 'next.js' : detected.framework] }
        : {}),
    }
    if (Object.keys(properties).length > 0) void emit(cwd(), 'project_technologies_detected', iface, properties).catch(() => {})
  }

  // The 1.1 contract accepts a catalogued command name, never its arguments or
  // compound invocation (which could accidentally expose user input).
  void emit(cwd(), 'command_executed', iface, { command: parent ?? name, durationMs }).catch(() => {})
  void flush(cwd()).catch(() => {})
})

program.parseAsync(process.argv).catch((err) => {
  console.error(err)
  process.exit(1)
})
