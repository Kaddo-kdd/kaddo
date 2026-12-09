---
type: feature
id: WI-115
title: Unified Audit Experience & End-to-End Validation
knowledge_level: K3
status: completed
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
code:
  - packages/cli/tests/audit-consultative-e2e.test.ts
  - packages/admin-server/src/audit-adapter.ts
  - packages/admin-server/src/server.ts
  - packages/admin/src/lib/api.ts
  - packages/admin/src/routes/AuditDetail.tsx
  - packages/admin/src/components/AuditConsultative.tsx
  - apps/docs/src/content/docs
created_at: '2026-12-09'
source: initiative
source_id: AUD-AI-C9
source_initiative: INI-003
affected_modules:
  - cli
  - admin-server
  - admin
  - docs
source_signals:
  - EP-001 AC-1
  - EP-001 AC-9
dependencies:
  - AUD-AI-C1
  - AUD-AI-C2
  - AUD-AI-C3
  - AUD-AI-C4
  - AUD-AI-C5
  - AUD-AI-C6
  - AUD-AI-C7
  - AUD-AI-C8
scope_confidence:
  level: medium
  reasons:
    - >-
      C9 es el candidato de CIERRE: no añade un motor ni un builder nuevo.
      Valida de extremo a extremo el flujo consultivo ya entregado (discover →
      analyzers vía registry AUD-AI-C4 → correlate AUD-AI-C2 → renderAuditReport
      + renderConsultativeReport AUD-AI-C6 → buildRemediationRecommendations
      AUD-AI-C7 → buildPlanningProposal AUD-AI-C8) e integra ese flujo en las
      interfaces existentes. El flujo ya está cableado en CLI (`kaddo audit
      run|report --consultative|recommend| propose`) y en MCP
      (`kaddo_audit_report_consultative|recommend|propose`); el hueco real está
      en Admin, que hoy sólo expone lista/detalle/plan/ compare/link (INI-002) y
      NO el reporte consultivo (C6), las recomendaciones (C7) ni la propuesta de
      Planning (C8). El patrón de adapters de Admin ya reutiliza los builders
      puros de Core sobre la vista aislada (`previewAuditAdmin` →
      `previewAuditPlan(run, findings)`), así que exponer C6/C7/C8 son adapters
      delgados + rutas de solo lectura + cliente + UI; sin implementación
      paralela.
    - >-
      Decisiones de diseño (aprobadas en revisión humana, 2026-12-09; Admin
      completo = opción 1: adapters + rutas + cliente + UI): (a) NUEVA prueba
      E2E determinista (`audit-consultative-e2e.test.ts`) que recorre TODO el
      pipeline sobre `AuditRun` fixtures y afirma, además del cableado por
      etapa, las invariantes transversales de honestidad (cobertura honesta en
      `partial`/`failed`; confianza nunca promovida; severidad/confianza
      independientes; sin mutación de Planning; determinismo byte-idéntico). Sin
      motor nuevo. (b) MATRIZ de 4 escenarios como fixtures: TypeScript/Node
      (tsc+deps), otro lenguaje (Python/Ruff, AUD-AI-C4), pre-AI y legacy; cada
      uno afirma cobertura y hallazgos propios del escenario, reutilizando
      factories/fixtures existentes y SIN instalar herramientas externas. (c)
      UNIFICACIÓN de Admin (solo lectura): adapters `consultativeAuditAdmin`,
      `recommendAuditAdmin`, `proposeAuditAdmin` que reutilizan los builders de
      Core sobre la vista aislada; rutas GET de solo lectura; cliente api; y una
      sección "Consultative assessment" en `AuditDetail` que muestra reporte
      consultivo, recomendaciones y propuesta de Planning (con el handoff
      canónico). Estrictamente de solo lectura: Admin NO materializa ni enlaza
      desde esta superficie (el enlace sigue por el flujo `audit-links`
      existente, humano-gated). (d) CONSISTENCIA de las tres interfaces: las
      tres describen el mismo flujo y los mismos comandos canónicos (`kaddo
      audit …` / `kaddo_audit_*` / vistas Admin + handoff); Admin consume los
      builders de Core (no reimplementa). (e) DOCUMENTACIÓN (en español,
      apps/docs): documentar el flujo consultivo completo, las superficies
      CLI/MCP/Admin, los principios de honestidad y los escenarios. (f) ADITIVO
      y gobernanza: C9 no añade analyzer ni builder; valida, integra (solo
      lectura) y documenta; todas las suites existentes permanecen en verde; sin
      instalar herramientas externas; sin mutación de Planning.
surfaces:
  product-ui: affected
  frontend: affected
  backend: affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: affected
  auth: not-applicable
  notifications: not-applicable
  analytics: not-applicable
  documentation: affected
  operations-release: not-applicable
ready_at: '2026-12-09'
completed_at: '2026-12-09'
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/tests/audit-consultative-e2e.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-consultative-e2e.test.ts
          status: passed
        - command: pnpm test
          status: passed
        - command: pnpm build
          status: passed
    admin-server:
      role: primary
      status: completed
      changed_paths:
        - packages/admin-server/src/audit-adapter.ts
        - packages/admin-server/src/server.ts
        - packages/admin-server/tests/audit-read.test.ts
      validations:
        - command: pnpm exec vitest run packages/admin-server/tests/audit-read.test.ts
          status: passed
    admin:
      role: primary
      status: completed
      changed_paths:
        - packages/admin/src/lib/api.ts
        - packages/admin/src/components/AuditConsultative.tsx
        - packages/admin/src/routes/AuditDetail.tsx
      validations:
        - command: pnpm build
          status: passed
          reason: 'admin build runs tsc -b (strict typecheck) + vite build; both green'
    docs:
      role: secondary
      status: completed
      changed_paths:
        - apps/docs/src/content/docs/es/commands/audit.md
        - apps/docs/src/content/docs/commands/audit.md
      validations:
        - command: pnpm build
          status: passed
  ac_verifications:
    - criterion: 'Una prueba E2E determinista recorre el pipeline consultivo completo (discover → selección de analyzers (AUD-AI-C4) → correlate (AUD-AI-C2) → reporte técnico + reporte consultivo (AUD-AI-C6) → recomendaciones (AUD-AI-C7) → propuesta de Planning (AUD-AI-C8)) sobre un `AuditRun` ya construido, afirmando el cableado de cada etapa sin re-implementar lógica ni instalar herramientas externas.'
      status: passed
      evidence: 'audit-consultative-e2e.test.ts: la función pipeline() encadena buildAuditRun → correlateFindings → renderAuditReport + renderConsultativeReport → buildRemediationRecommendations → buildPlanningProposal; tests "drives every stage for the <scenario> scenario". Selección vía selectAnalyzers con un runner que lanza si se ejecuta (no instala nada).'
      reference: 'packages/cli/tests/audit-consultative-e2e.test.ts'
      method: automated
    - criterion: 'La prueba E2E afirma las **invariantes de honestidad transversales** de principio a fin: una corrida `partial`/`failed` se reporta como cobertura incompleta en todas las etapas; la confianza nunca se promueve (una inferencia permanece `investigation` en recomendaciones y candidato de investigación en la propuesta); severidad y confianza permanecen independientes; y ninguna etapa muta Planning ni conocimiento canónico.'
      status: passed
      evidence: 'Bloque "honesty invariants end to end": "propagates incomplete coverage through every stage on a partial run", "marks a failed tool as partial coverage", "never promotes confidence: an inference stays investigation … spike candidate", "keeps severity and confidence independent", "never fabricates a materialization: the proposal only hands off canonical commands".'
      reference: 'packages/cli/tests/audit-consultative-e2e.test.ts'
      method: automated
    - criterion: 'La prueba E2E cubre una **matriz de escenarios** representativos (al menos: TypeScript/Node, otro lenguaje vía el registro multi-lenguaje de AUD-AI-C4, pre-AI y legacy), cada uno con cobertura y hallazgos propios del escenario, y produce salida determinista byte-idéntica para el mismo input.'
      status: passed
      evidence: 'SCENARIOS = [typescript, python (mapRuffFindings sobre JSON capturado), pre-ai, legacy]; cada uno itera "drives every stage…" y "is byte-identical for the same <scenario> input" (technical/consultative/recommendations/proposal idénticos). Selección por ecosistema también verificada (node/python/polyglot/unknown).'
      reference: 'packages/cli/tests/audit-consultative-e2e.test.ts'
      method: automated
    - criterion: 'Admin expone, **de solo lectura**, el reporte consultivo (AUD-AI-C6), las recomendaciones (AUD-AI-C7) y la propuesta de integración con Planning (AUD-AI-C8) de una corrida almacenada, mediante adapters que **reutilizan los builders de Core** sobre la vista de auditoría aislada (sin implementación paralela).'
      status: passed
      evidence: 'audit-adapter.ts: consultativeAuditAdmin → renderConsultativeReport(run, findings); recommendAuditAdmin → buildRemediationRecommendations(run, findings); proposeAuditAdmin → buildPlanningProposal(recs). Mismo patrón que previewAuditAdmin sobre readAuditViewGuarded (vista aislada). Test "exposes the read-only consultative flow (C6/C7/C8) through shared Core".'
      reference: 'packages/admin-server/src/audit-adapter.ts'
      method: automated
    - criterion: 'Las nuevas rutas de Admin son GET de solo lectura, validan el id de corrida y degradan con errores claros; Admin **no materializa ni enlaza** desde estas superficies (el enlace de hallazgos sigue por el flujo `audit-links` humano-gated existente, sin cambios).'
      status: passed
      evidence: 'server.ts: GET /audits/:id/consultative|recommendations|proposal con auditId.safeParse (400), auditRead (404 missing), y validación initiative/epic (400). Test "validates ids and query on the consultative routes, and never mutates" (incl. 401 sin sesión y readdir sin cambios). El flujo audit-links no se tocó.'
      reference: 'packages/admin-server/src/server.ts'
      method: automated
    - criterion: 'La UI de Admin presenta el flujo consultivo (reporte consultivo, recomendaciones y propuesta con su **handoff canónico**) en el detalle de auditoría, conservando evidencia, procedencia, severidad/confianza y la señal de cobertura honesta; nada se materializa desde la UI.'
      status: passed
      evidence: 'AuditConsultative.tsx (secciones colapsables de solo lectura: reporte vía MarkdownRenderer, recomendaciones con severidad/confianza/evidencia/procedencia, propuesta con handoff y aviso "no Planning artifact is created or modified from Admin"); montado en AuditDetail.tsx. Verificado por tsc -b estricto (admin build) + vite build en verde; sin acciones de mutación en el componente.'
      reference: 'packages/admin/src/components/AuditConsultative.tsx'
      method: manual
    - criterion: 'Las tres interfaces (CLI `kaddo audit …`, MCP `kaddo_audit_*`, Admin) describen el **mismo flujo y los mismos comandos/handoff canónicos**, consumiendo los mismos builders de Core; no hay dos representaciones divergentes del mismo resultado.'
      status: passed
      evidence: 'CLI (runAuditReportCommand --consultative / runAuditRecommendCommand / runAuditProposeCommand), MCP (kaddo_audit_report_consultative/recommend/propose) y Admin (adapters) invocan los mismos builders de Core (renderConsultativeReport, buildRemediationRecommendations, buildPlanningProposal). El handoff canónico (audit link / initiative materialize) proviene del builder C8 único.'
      reference: 'packages/admin-server/src/audit-adapter.ts'
      method: automated
    - criterion: 'La documentación (en español, `apps/docs`) describe el flujo consultivo completo extremo a extremo, las superficies CLI/MCP/Admin, los principios de honestidad y los escenarios soportados.'
      status: passed
      evidence: 'apps/docs/src/content/docs/es/commands/audit.md: sección "Flujo consultivo de principio a fin" (tabla de etapas C4/C6/C7/C8, superficies CLI/MCP/Admin, principios de honestidad, escenarios). Sección paralela en la doc en inglés. apps/docs build en verde.'
      reference: 'apps/docs/src/content/docs/es/commands/audit.md'
      method: manual
    - criterion: 'Los contratos, comandos, pruebas y superficies existentes de Audit (INI-001 y AUD-AI-C2/C3/C4/C6/C7/C8) y de Admin (INI-002) permanecen en verde; los cambios son aditivos y de solo lectura; `pnpm test`, `pnpm build` y el smoke MCP quedan en verde.'
      status: passed
      evidence: 'Cambios aditivos y de solo lectura (nueva prueba E2E + adapters/rutas/cliente/UI de solo lectura + docs). pnpm test: 2455 passed, 7 skipped, 0 fallos; pnpm build verde (incluye tsc -b estricto de admin + docs); smoke MCP PASSED (100 tools).'
      reference: 'packages/cli/tests/audit-consultative-e2e.test.ts'
      method: automated
---

# Unified Audit Experience & End-to-End Validation

> Materialized from Initiative INI-003, candidate AUD-AI-C9.

## Problem

_Expected value:_ Una evaluación consultiva verificable, integrada y reutilizable.

INI-003 evolucionó Kaddo Audit de un motor de hallazgos a una **capacidad consultiva**: selección
multi-lenguaje (C4), reporte consultivo por dimensiones (C6), recomendaciones fundamentadas (C7) e
integración progresiva con Planning (C8), todo sobre el contrato y la correlación de INI-001 (C1–C3). Falta
el **cierre**: (1) una validación **extremo a extremo** que demuestre que el flujo completo funciona de forma
coherente y honesta sobre escenarios representativos (TypeScript, otro lenguaje, pre-AI y legacy), y (2) una
**experiencia unificada** en las tres interfaces — CLI, MCP y Admin. Hoy el flujo consultivo está cableado
en CLI y MCP, pero **Admin no expone** el reporte consultivo (C6), las recomendaciones (C7) ni la propuesta
de Planning (C8): sólo lista/detalle/plan/compare/link (INI-002).

C9 cierra ambos huecos de forma **aditiva, de solo lectura y sin motor nuevo**: una prueba E2E determinista
que recorre todo el pipeline y afirma las invariantes de honestidad transversales; adapters y rutas de solo
lectura en Admin que **reutilizan los builders de Core** (principio "No Parallel Implementations") para
mostrar el flujo consultivo; consistencia de los mismos comandos/handoff canónicos en las tres interfaces; y
documentación actualizada. No añade analyzers ni builders, no instala herramientas externas y no muta
Planning.

## Acceptance Criteria

- [ ] Una prueba E2E determinista recorre el pipeline consultivo completo (discover → selección de analyzers (AUD-AI-C4) → correlate (AUD-AI-C2) → reporte técnico + reporte consultivo (AUD-AI-C6) → recomendaciones (AUD-AI-C7) → propuesta de Planning (AUD-AI-C8)) sobre un `AuditRun` ya construido, afirmando el cableado de cada etapa sin re-implementar lógica ni instalar herramientas externas.
- [ ] La prueba E2E afirma las **invariantes de honestidad transversales** de principio a fin: una corrida `partial`/`failed` se reporta como cobertura incompleta en todas las etapas; la confianza nunca se promueve (una inferencia permanece `investigation` en recomendaciones y candidato de investigación en la propuesta); severidad y confianza permanecen independientes; y ninguna etapa muta Planning ni conocimiento canónico.
- [ ] La prueba E2E cubre una **matriz de escenarios** representativos (al menos: TypeScript/Node, otro lenguaje vía el registro multi-lenguaje de AUD-AI-C4, pre-AI y legacy), cada uno con cobertura y hallazgos propios del escenario, y produce salida determinista byte-idéntica para el mismo input.
- [ ] Admin expone, **de solo lectura**, el reporte consultivo (AUD-AI-C6), las recomendaciones (AUD-AI-C7) y la propuesta de integración con Planning (AUD-AI-C8) de una corrida almacenada, mediante adapters que **reutilizan los builders de Core** sobre la vista de auditoría aislada (sin implementación paralela).
- [ ] Las nuevas rutas de Admin son GET de solo lectura, validan el id de corrida y degradan con errores claros; Admin **no materializa ni enlaza** desde estas superficies (el enlace de hallazgos sigue por el flujo `audit-links` humano-gated existente, sin cambios).
- [ ] La UI de Admin presenta el flujo consultivo (reporte consultivo, recomendaciones y propuesta con su **handoff canónico**) en el detalle de auditoría, conservando evidencia, procedencia, severidad/confianza y la señal de cobertura honesta; nada se materializa desde la UI.
- [ ] Las tres interfaces (CLI `kaddo audit …`, MCP `kaddo_audit_*`, Admin) describen el **mismo flujo y los mismos comandos/handoff canónicos**, consumiendo los mismos builders de Core; no hay dos representaciones divergentes del mismo resultado.
- [ ] La documentación (en español, `apps/docs`) describe el flujo consultivo completo extremo a extremo, las superficies CLI/MCP/Admin, los principios de honestidad y los escenarios soportados.
- [ ] Los contratos, comandos, pruebas y superficies existentes de Audit (INI-001 y AUD-AI-C2/C3/C4/C6/C7/C8) y de Admin (INI-002) permanecen en verde; los cambios son aditivos y de solo lectura; `pnpm test`, `pnpm build` y el smoke MCP quedan en verde.

## Out of scope

- Añadir un nuevo analyzer, builder o motor; reclasificar severidad/confianza/prioridad/tipo.
- Materializar o enlazar trabajo desde Admin (el enlace sigue por `audit-links` humano-gated; la materialización de candidatos es el handoff humano de AUD-AI-C8).
- Instalar o ejecutar herramientas externas en las pruebas (los escenarios usan fixtures/salidas capturadas, honrando la gobernanza).
- Mutar Planning o conocimiento canónico desde cualquier superficie.
- Rediseñar la UX de Admin más allá de exponer el flujo consultivo de solo lectura (no es un rediseño del panel de auditoría).
- Escenarios de lenguajes más allá de los que el registro de AUD-AI-C4 ya soporta.

## Validation

- Prueba E2E determinista (`audit-consultative-e2e.test.ts`) sobre fixtures: recorrido completo del pipeline; invariantes de honestidad (cobertura, no promoción de confianza, independencia severidad/confianza, no mutación); matriz de 4 escenarios; salida byte-idéntica.
- Pruebas de adapters de Admin (consultative/recommend/propose) reutilizando Core sobre la vista aislada; solo lectura; sin mutación.
- Pruebas de rutas de admin-server (GET de solo lectura; validación de id; errores claros) y del cliente api.
- Prueba de UI (render del flujo consultivo en el detalle; sin acciones de materialización).
- Consistencia de las tres interfaces (mismos builders de Core; mismos comandos/handoff).
- Documentación revisada (apps/docs) del flujo extremo a extremo.
- Gate raíz (`pnpm test`), `pnpm build` y smoke MCP verdes, sin regresiones en INI-001/INI-002 ni en AUD-AI-C2/C3/C4/C6/C7/C8.

## Learning

WI-115 cerró INI-003 convirtiendo una colección de incrementos (C1–C8) en una **capacidad consultiva
verificable y unificada**, sin añadir motor ni builder. La estrategia que funcionó fue tratar el cierre como
dos problemas separados —validación E2E y unificación de superficies— y resolver cada uno reutilizando lo ya
construido.

Aprendizajes clave:

- **Una sola prueba E2E que encadena los builders puros es la mejor red de seguridad del contrato.** Al
  recorrer discover→C4→C2→C6→C7→C8 sobre fixtures y afirmar las invariantes transversales (cobertura honesta,
  no promoción de confianza, independencia severidad/confianza, no mutación, byte-idéntico), una regresión en
  cualquier etapa que rompa la honestidad extremo a extremo falla de inmediato — algo que las pruebas unitarias
  por módulo no garantizan en conjunto.
- **Los escenarios (TypeScript/Python/pre-AI/legacy) se modelan como fixtures, no como instalaciones.** Ejercer
  Ruff vía `mapRuffFindings` sobre JSON capturado y las corridas `partial`/`failed` vía `buildAuditRun` cubre
  el comportamiento multi-lenguaje y la cobertura honesta respetando la gobernanza (cero herramientas externas).
- **La unificación de Admin fue barata porque el patrón de adapters ya reutilizaba Core.** `previewAuditAdmin →
  previewAuditPlan(run, findings)` marcó la plantilla: los tres adapters nuevos son de una línea sobre
  `readAuditViewGuarded`. El principio "No Parallel Implementations" convirtió una posible tercera
  implementación del flujo consultivo en tres funciones delgadas que llaman a los mismos builders que CLI y MCP.
- **"Solo lectura" se probó, no se prometió.** Las rutas nuevas se verifican con una aserción de no-mutación
  (readdir del store sin cambios) además de la validación de id/sesión; la UI no contiene ninguna acción de
  materialización y el componente lo hace explícito al usuario.
- **Honestidad de la propia verificación:** la UI de Admin se validó con el typecheck estricto (`tsc -b`) y las
  pruebas de integración de rutas (fastify inject), no levantando el stack completo en navegador — registrado
  como `method: manual` en los ACs de UI y docs para no sobre-afirmar.
- **Verificación con gobernanza:** sin herramientas externas; suite completa (`pnpm test` 2455 passed),
  `pnpm build` (incluye `tsc -b` de admin + docs) y smoke MCP (100 tools) en verde. **Con esto INI-003 queda
  completo (C1–C9).**
