import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, createRootRoute, createRoute, RouterProvider, Navigate } from '@tanstack/react-router'
import { AppShell } from './components/AppShell'
import { RouteErrorFallback } from './components/ErrorBoundary'
import { Overview } from './routes/Overview'
import { Knowledge } from './routes/Knowledge'
import { KnowledgeLayer } from './routes/KnowledgeLayer'
import { KnowledgeArtifact } from './routes/KnowledgeArtifact'
import { WorkItems } from './routes/WorkItems'
import { WorkItemDetail } from './routes/WorkItemDetail'
import { WorkItemNew } from './routes/WorkItemNew'
import { WorkItemEditor } from './routes/WorkItemEditor'
import { System } from './routes/System'
import { Integrations } from './routes/Integrations'
import { ExternalWorkItems } from './routes/ExternalWorkItems'
import { Initiatives } from './routes/Initiatives'
import { InitiativeDetail } from './routes/InitiativeDetail'
import { Resources } from './routes/Resources'
import { ResourceDetail } from './routes/ResourceDetail'
import { Deprecations } from './routes/Deprecations'
import { DeprecationDetail } from './routes/DeprecationDetail'
import { Reports } from './routes/Reports'
import { ConsolidationReport } from './routes/ConsolidationReport'
import { Planning, PlanDetail, EpicDetail } from './routes/Planning'
import { ModuleDetail } from './routes/ModuleDetail'
import { Audits } from './routes/Audits'
import { AuditDetail } from './routes/AuditDetail'
import { AuditCompare } from './routes/AuditCompare'
import { validateFromSearch } from './lib/planning-nav'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const rootRoute = createRootRoute({ component: AppShell })
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => <Navigate to="/overview" /> })
const overviewRoute = createRoute({ getParentRoute: () => rootRoute, path: '/overview', component: Overview, errorComponent: RouteErrorFallback })

const knowledgeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/knowledge', component: Knowledge, errorComponent: RouteErrorFallback })
const knowledgeLayerRoute = createRoute({ getParentRoute: () => rootRoute, path: '/knowledge/$layer', component: KnowledgeLayer, errorComponent: RouteErrorFallback })
const knowledgeArtifactRoute = createRoute({ getParentRoute: () => rootRoute, path: '/knowledge/$layer/$artifactId', component: KnowledgeArtifact, errorComponent: RouteErrorFallback })

const workItemsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/work-items', component: WorkItems, errorComponent: RouteErrorFallback })
const workItemNewRoute = createRoute({ getParentRoute: () => rootRoute, path: '/work-items/new', component: WorkItemNew, errorComponent: RouteErrorFallback })
const workItemDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/work-items/$workItemId', component: WorkItemDetail, errorComponent: RouteErrorFallback, validateSearch: validateFromSearch })
const workItemEditRoute = createRoute({ getParentRoute: () => rootRoute, path: '/work-items/$workItemId/edit', component: WorkItemEditor, errorComponent: RouteErrorFallback })
const systemRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/system',
  component: System,
  errorComponent: RouteErrorFallback,
  validateSearch: (search: Record<string, unknown>): { node?: string; workItem?: string } => ({
    node: typeof search.node === 'string' ? search.node : undefined,
    workItem: typeof search.workItem === 'string' ? search.workItem : undefined,
  }),
})

const integrationsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/integrations', component: Integrations, errorComponent: RouteErrorFallback })
const externalWorkItemsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/external-items', component: ExternalWorkItems, errorComponent: RouteErrorFallback })

const initiativesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/initiatives', component: Initiatives, errorComponent: RouteErrorFallback })
const initiativeDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/initiatives/$initiativeId', component: InitiativeDetail, errorComponent: RouteErrorFallback, validateSearch: validateFromSearch })
const resourcesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/resources', component: Resources, errorComponent: RouteErrorFallback })
const resourceDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/resources/$resourceId', component: ResourceDetail, errorComponent: RouteErrorFallback })
const deprecationsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/deprecations', component: Deprecations, errorComponent: RouteErrorFallback })
const deprecationDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/deprecations/$planId', component: DeprecationDetail, errorComponent: RouteErrorFallback })
const moduleDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/modules/$id', component: ModuleDetail, errorComponent: RouteErrorFallback })
const auditsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/audits', component: Audits, errorComponent: RouteErrorFallback })
const auditCompareRoute = createRoute({ getParentRoute: () => rootRoute, path: '/audits/compare', component: AuditCompare, errorComponent: RouteErrorFallback })
const auditDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/audits/$auditId', component: AuditDetail, errorComponent: RouteErrorFallback })
const reportsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports', component: Reports, errorComponent: RouteErrorFallback })
const impactReportRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/impact', component: () => <Reports kind="impact" />, errorComponent: RouteErrorFallback })
const driftReportRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/drift', component: () => <Reports kind="drift" />, errorComponent: RouteErrorFallback })
const savingsReportRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/savings', component: () => <Reports kind="savings" />, errorComponent: RouteErrorFallback })
const consolidationReportRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/consolidation', component: ConsolidationReport, errorComponent: RouteErrorFallback })
const planningRoute = createRoute({ getParentRoute: () => rootRoute, path: '/planning', component: Planning, errorComponent: RouteErrorFallback })
const planDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/planning/plans/$id', component: () => <PlanDetail id={planDetailRoute.useParams().id} />, errorComponent: RouteErrorFallback, validateSearch: validateFromSearch })
const epicDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/planning/epics/$id', component: () => <EpicDetail id={epicDetailRoute.useParams().id} />, errorComponent: RouteErrorFallback, validateSearch: validateFromSearch })

const routeTree = rootRoute.addChildren([indexRoute, overviewRoute, knowledgeRoute, knowledgeLayerRoute, knowledgeArtifactRoute, workItemsRoute, workItemNewRoute, workItemDetailRoute, workItemEditRoute, systemRoute, integrationsRoute, externalWorkItemsRoute, initiativesRoute, initiativeDetailRoute, resourcesRoute, resourceDetailRoute, deprecationsRoute, deprecationDetailRoute, moduleDetailRoute, auditsRoute, auditCompareRoute, auditDetailRoute, reportsRoute, impactReportRoute, driftReportRoute, savingsReportRoute, consolidationReportRoute, planningRoute, planDetailRoute, epicDetailRoute])
const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
