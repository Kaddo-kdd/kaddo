---
type: feature
id: WI-114
title: Progressive Planning Integration
knowledge_level: K3
status: completed
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
code:
  - packages/cli/src/core/audit-planning-proposal.ts
  - packages/cli/src/commands/audit.ts
  - packages/cli/src/index.ts
  - packages/cli/src/core.ts
  - packages/mcp/src/tools.ts
  - packages/mcp/src/server.ts
  - packages/cli/tests/audit-planning-proposal.test.ts
created_at: '2026-12-09'
source: initiative
source_id: AUD-AI-C8
source_initiative: INI-003
affected_modules:
  - cli
  - mcp
source_signals:
  - EP-001 AC-7
  - EP-001 AC-10
dependencies:
  - AUD-AI-C7
scope_confidence:
  level: medium
  reasons:
    - >-
      El puente a Planning reutiliza piezas existentes y NO es un motor nuevo:
      las recomendaciones priorizadas y fundamentadas ya existen (AUD-AI-C7,
      `buildRemediationRecommendations`, conservando evidencia, procedencia,
      severidad/confianza independientes, impacto, riesgo, esfuerzo y
      `confirmedWorkItems`/`suggestedWorkItems`); el precedente
      `proposeWorkItemCandidates` (`deprecation-intelligence.ts`, WI-050) ya
      demuestra el patrón "proponer candidatos de forma determinista y sin
      efectos; materializar es un paso humano aparte"; la jerarquía
      Epic/Initiative → Candidates → Work Items y las operaciones canónicas ya
      existen (`InitiativeCandidate`, `kaddo initiative materialize`,
      `importWorkItem`/`kaddo create`, y `kaddo audit link` para asociar un
      hallazgo con un WI existente tras aprobación). C8 añade SOLO la capa que
      convierte recomendaciones en candidatos revisables y propone asociaciones,
      sin crear ni modificar artefactos canónicos de Planning.
    - >-
      Decisiones de diseño (aprobadas en revisión humana, 2026-12-09): (a) NUEVO
      builder puro `buildPlanningProposal` en un módulo
      `audit-planning-proposal.ts`, sobre el MISMO `AuditRun` + las
      recomendaciones de C7, siguiendo el precedente `proposeWorkItemCandidates`
      (determinista, sin efectos); deja intactos `previewAuditPlan`,
      `audit-recommendations` y los artefactos canónicos (SC-11). (b)
      DISPOSICIÓN determinista por recomendación en 3 clases: `already-linked`
      (hay `confirmedWorkItems` → no se propone nada, se señala lo ya asociado),
      `link-existing` (hay `suggestedWorkItems` → se PROPONE un enlace
      humano-gated vía `kaddo audit link`, nunca automático) y `new-candidate`
      (sin trabajo previo → se propone un Work Item Candidate revisable). (c)
      Cada `new-candidate` mapea la recomendación a un payload con forma de
      `InitiativeCandidate` (title, type, suggestedKnowledgeLevel,
      expectedValue, notes con evidencia/procedencia/impacto/riesgo/prioridad/
      esfuerzo y trazabilidad al `findingId`, sourceSignals = [auditId,
      findingId], dependencies), reutilizando la jerarquía recomendada. (d)
      ASOCIACIÓN a Planning PROPUESTA, no aplicada: la propuesta sugiere la
      Initiative/Epic destino (p. ej. un id pasado como entrada, o
      "unassigned"), pero NUNCA escribe en la lista `candidates` de una
      Initiative ni crea/modifica un WI; la materialización sigue siendo la
      operación canónica humana existente (`initiative materialize` /
      `work_item_import` / `audit link`). (e) HONESTIDAD/independencia extremo a
      extremo: prioridad (severidad) y tipo (confianza) heredados de C7 sin
      cambios — una recomendación `investigation` propone un candidato de
      investigación (spike/análisis), nunca una corrección confirmada; esfuerzo
      pass-through o "no estimado"; cobertura `partial`/`failed` marcada como
      incompleta. (f) SUPERFICIE de solo lectura `kaddo audit propose [id]` (+
      `--json`) y tool MCP `kaddo_audit_propose`, que emiten la propuesta y un
      handoff con los comandos canónicos exactos que un humano ejecutaría para
      materializar; sin mutación.
surfaces:
  product-ui: not-applicable
  frontend: not-applicable
  backend: affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: not-applicable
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
        - packages/cli/src/core/audit-planning-proposal.ts
        - packages/cli/src/commands/audit.ts
        - packages/cli/src/index.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-planning-proposal.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-planning-proposal.test.ts
          status: passed
        - command: pnpm test
          status: passed
        - command: pnpm build
          status: passed
    mcp:
      role: secondary
      status: completed
      changed_paths:
        - packages/mcp/src/tools.ts
        - packages/mcp/src/server.ts
      validations:
        - command: pnpm --filter @kaddo/mcp smoke
          status: passed
  ac_verifications:
    - criterion: 'Un builder de Core `buildPlanningProposal` convierte las recomendaciones de remediación (AUD-AI-C7) de un `AuditRun` ya construido en una propuesta de integración con Planning de forma determinista; es puro, no re-analiza, no ejecuta un LLM y **no crea ni modifica** artefactos canónicos de Planning (Epics/Initiatives/Work Items) ni conocimiento canónico.'
      status: passed
      evidence: 'buildPlanningProposal en audit-planning-proposal.ts es puro (consume RemediationRecommendations, sin re-análisis, sin LLM, sin escritura). Test de wrapper IO comprueba que readdir(dir) no cambia (ningún artefacto nuevo). Builder determinista: mismo input → salida byte-idéntica.'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'Cada recomendación se clasifica de forma determinista en una **disposición**: `already-linked` cuando el hallazgo ya tiene trabajo aprobado vinculado (`confirmedWorkItems`), `link-existing` cuando refiere Work Items existentes sugeridos (`suggestedWorkItems`) sin estar aún vinculado, o `new-candidate` cuando no hay trabajo previo; la disposición nunca materializa nada por sí misma.'
      status: passed
      evidence: 'classify(): confirmedWorkItems → already-linked; suggestedWorkItems → link-existing; else new-candidate. Tests "classifies new-candidate…", "classifies link-existing…", "classifies already-linked…, proposing no action".'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'Para una disposición `new-candidate`, la propuesta emite un payload con forma de **Work Item Candidate** (title, type, knowledge level sugerido, expected value, notas y dependencias) que reutiliza la jerarquía recomendada Epic/Initiative → Candidates → Work Items, conservando la **evidencia** y la **procedencia** del hallazgo y la **trazabilidad** explícita al `findingId` y al `auditId` de origen.'
      status: passed
      evidence: 'buildCandidate() produce ProposedWorkItemCandidate (title, type, suggestedKnowledgeLevel via getLevelForType, expectedValue, notes con evidencia/procedencia, sourceSignals=[auditId,findingId]). Test "classifies new-candidate…": sourceSignals y notes con "Evidence: …" verificados; demo E2E (candidato bugfix K2).'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'Para una disposición `link-existing`, la propuesta recomienda un **enlace humano-gated** a los Work Items sugeridos mediante la operación canónica existente (`kaddo audit link`), e incluye el comando exacto; nunca crea el enlace automáticamente.'
      status: passed
      evidence: 'buildHandoff() emite `kaddo audit link <auditId> <findingId> <wi> --yes` por cada WI sugerido; el builder nunca llama a linkAuditFinding. Test "classifies link-existing…" comprueba el comando exacto; demo E2E (AF-arch → WI-900).'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'La propuesta hereda sin alterar el **tipo** (`implementation`/`investigation`) y la **prioridad** (derivada de la severidad) de AUD-AI-C7: una recomendación `investigation` propone un candidato de investigación (spike/análisis), nunca una corrección confirmada; severidad y confianza permanecen como dimensiones independientes y el esfuerzo es pass-through o "no estimado" (nunca inventado).'
      status: passed
      evidence: 'type/priority copiados de la recomendación; candidateType(): investigation → spike, implementation → bugfix. Test "inherits type and priority…": AF-sec queda investigation/P2/inferred con candidate.type spike y expectedValue "Investigar antes de actuar"; esfuerzo heredado de C7 (pass-through o "not estimated").'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'La **asociación con Planning** (Initiative/Epic destino) se emite como **propuesta**, no se aplica: el builder no escribe en la lista `candidates` de ninguna Initiative ni modifica ningún artefacto; cuando no hay destino indicado, lo marca explícitamente como sin asignar.'
      status: passed
      evidence: 'targetInitiative/targetEpic sólo se propagan a la salida y al handoff; el builder no abre ni escribe ninguna Initiative. Tests "marks the target Initiative/Epic as unassigned by default" y "threads a proposed target Initiative into the handoff without writing it"; prueba de no mutación (readdir sin cambios).'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'La propuesta se ordena de forma determinista (por prioridad y luego `findingId`) y el mismo run produce la misma salida byte-idéntica (texto y JSON); una corrida `partial`/`failed` se marca como cobertura incompleta y nunca como resultado limpio.'
      status: passed
      evidence: 'Orden por PRIORITY_RANK luego findingId; render añade "coverage is incomplete; this is not a clean result" en partial/failed. Tests "orders deterministically…" (a === b, render byte-idéntico) y render con aviso de cobertura incompleta.'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: 'Una superficie CLI de solo lectura (`kaddo audit propose [id]`, con `--json`) y una herramienta MCP equivalente (`kaddo_audit_propose`) emiten la propuesta y un **handoff** con los comandos canónicos exactos que un humano ejecutaría para materializar, a partir de una corrida existente, sin re-analizar ni mutar Planning/conocimiento.'
      status: passed
      evidence: 'kaddo audit propose [id] (--json/--initiative/--epic) via runAuditProposeCommand (solo lectura) y tool MCP kaddo_audit_propose (guarded). Smoke MCP PASSED (100 tools). Demo E2E real por el CLI compilado con handoff canónico.'
      reference: 'packages/cli/src/commands/audit.ts'
      method: automated
    - criterion: 'Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3/C6/C7) y de Planning (`initiative materialize`, `importWorkItem`, `audit link`) permanecen en verde; los cambios son aditivos.'
      status: passed
      evidence: 'Cambios aditivos (nuevo módulo + exports + superficies nuevas). Suite completa pnpm test: 2435 passed, 7 skipped, 0 fallos; pnpm build verde; smoke MCP PASSED. audit-plan, audit-report, consultative, audit-recommendations, initiative/materialize e import permanecen en verde.'
      reference: 'packages/cli/tests/audit-planning-proposal.test.ts'
      method: automated
---

# Progressive Planning Integration

> Materialized from Initiative INI-003, candidate AUD-AI-C8.

## Problem

_Expected value:_ Conectar los resultados de la auditoría con trabajo ejecutable.

Tras convertir los hallazgos validados en **recomendaciones priorizadas y fundamentadas** (AUD-AI-C7),
falta el último tramo del flujo consultivo: **conectar esas recomendaciones con Planning** para que se
conviertan en trabajo ejecutable. Hoy una recomendación señala el trabajo ya vinculado
(`confirmedWorkItems`) y el sugerido (`suggestedWorkItems`), pero no hay una capa que proponga, de forma
revisable, **qué** crear o enlazar ni **cómo** encaja en la jerarquía de Planning (Epic/Initiative →
Candidates → Work Items).

C8 añade esa capa de forma **compatible, aditiva y humano-gated**: un builder de Core determinista que, a
partir del mismo `AuditRun` y de las recomendaciones de C7, produce una **propuesta de integración con
Planning** — Work Item Candidates revisables para los hallazgos sin trabajo previo, propuestas de enlace
(vía la operación canónica `kaddo audit link`) para los que refieren WIs existentes, y el reconocimiento de
lo ya asociado. Reutiliza la jerarquía y las operaciones canónicas existentes (principio "No Parallel
Implementations") y el precedente `proposeWorkItemCandidates`. **No crea ni modifica automáticamente**
ningún artefacto canónico de Planning: la materialización sigue siendo un paso humano explícito; C8 sólo
propone y entrega el handoff con los comandos exactos.

## Acceptance Criteria

- [ ] Un builder de Core `buildPlanningProposal` convierte las recomendaciones de remediación (AUD-AI-C7) de un `AuditRun` ya construido en una propuesta de integración con Planning de forma determinista; es puro, no re-analiza, no ejecuta un LLM y **no crea ni modifica** artefactos canónicos de Planning (Epics/Initiatives/Work Items) ni conocimiento canónico.
- [ ] Cada recomendación se clasifica de forma determinista en una **disposición**: `already-linked` cuando el hallazgo ya tiene trabajo aprobado vinculado (`confirmedWorkItems`), `link-existing` cuando refiere Work Items existentes sugeridos (`suggestedWorkItems`) sin estar aún vinculado, o `new-candidate` cuando no hay trabajo previo; la disposición nunca materializa nada por sí misma.
- [ ] Para una disposición `new-candidate`, la propuesta emite un payload con forma de **Work Item Candidate** (title, type, knowledge level sugerido, expected value, notas y dependencias) que reutiliza la jerarquía recomendada Epic/Initiative → Candidates → Work Items, conservando la **evidencia** y la **procedencia** del hallazgo y la **trazabilidad** explícita al `findingId` y al `auditId` de origen.
- [ ] Para una disposición `link-existing`, la propuesta recomienda un **enlace humano-gated** a los Work Items sugeridos mediante la operación canónica existente (`kaddo audit link`), e incluye el comando exacto; nunca crea el enlace automáticamente.
- [ ] La propuesta hereda sin alterar el **tipo** (`implementation`/`investigation`) y la **prioridad** (derivada de la severidad) de AUD-AI-C7: una recomendación `investigation` propone un candidato de investigación (spike/análisis), nunca una corrección confirmada; severidad y confianza permanecen como dimensiones independientes y el esfuerzo es pass-through o "no estimado" (nunca inventado).
- [ ] La **asociación con Planning** (Initiative/Epic destino) se emite como **propuesta**, no se aplica: el builder no escribe en la lista `candidates` de ninguna Initiative ni modifica ningún artefacto; cuando no hay destino indicado, lo marca explícitamente como sin asignar.
- [ ] La propuesta se ordena de forma determinista (por prioridad y luego `findingId`) y el mismo run produce la misma salida byte-idéntica (texto y JSON); una corrida `partial`/`failed` se marca como cobertura incompleta y nunca como resultado limpio.
- [ ] Una superficie CLI de solo lectura (`kaddo audit propose [id]`, con `--json`) y una herramienta MCP equivalente (`kaddo_audit_propose`) emiten la propuesta y un **handoff** con los comandos canónicos exactos que un humano ejecutaría para materializar, a partir de una corrida existente, sin re-analizar ni mutar Planning/conocimiento.
- [ ] Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3/C6/C7) y de Planning (`initiative materialize`, `importWorkItem`, `audit link`) permanecen en verde; los cambios son aditivos.

## Out of scope

- Crear o modificar artefactos canónicos de Planning (Epics/Initiatives/Work Items) automáticamente, o escribir en la lista `candidates` de una Initiative — eso lo hace el humano con las operaciones canónicas existentes.
- Materializar o ejecutar un Work Item; crear enlaces `finding → work item` automáticamente (siempre vía `kaddo audit link` humano-gated).
- Deduplicar o asociar semánticamente las recomendaciones con trabajo existente más allá de lo que C7 ya aporta (`confirmedWorkItems`/`suggestedWorkItems`).
- Generar narrativa por LLM: el builder es puro; la interpretación del agente entra como hallazgos vía AUD-AI-C2.
- Reescribir `previewAuditPlan`, `audit-recommendations` (AUD-AI-C7) o el reporte consultivo (AUD-AI-C6), o reclasificar severidad/confianza/prioridad/tipo.
- La validación end-to-end del flujo consultivo completo y la UX unificada (CLI/MCP/Admin) — eso es AUD-AI-C9.

## Validation

- Pruebas del builder puro/determinista contra un `AuditRun` fixture + recomendaciones: disposición correcta (`already-linked`/`link-existing`/`new-candidate`) según `confirmedWorkItems`/`suggestedWorkItems`; payload de candidato con forma `InitiativeCandidate`; tipo/prioridad heredados; evidencia/procedencia/trazabilidad conservadas; orden estable y salida byte-idéntica (texto y JSON).
- Prueba de no mutación: el builder no escribe Planning ni conocimiento (read-only); no toca la lista `candidates` de ninguna Initiative.
- Prueba de asociación propuesta: destino Initiative/Epic cuando se indica vs "sin asignar"; el handoff incluye los comandos canónicos exactos (`initiative materialize` / `kaddo create` / `kaddo audit link`).
- Prueba de honestidad: una recomendación `investigation` produce un candidato de investigación; cobertura `partial`/`failed` marcada como incompleta.
- Pruebas de las superficies CLI y MCP (texto y JSON; solo lectura; sin mutación).
- Compatibilidad: las suites existentes (`audit-plan`, `audit-report`, consultative, `audit-recommendations`, initiative/materialize, import) permanecen en verde.
- Gate raíz (`pnpm test`) y `pnpm build` verdes, sin regresiones en INI-001 ni en AUD-AI-C2/C3/C6/C7.

## Learning

AUD-AI-C8 cerró el puente diagnóstico → trabajo ejecutable sin añadir un motor nuevo ni abrir ninguna
grieta de escritura canónica. La clave fue apoyarse en dos piezas ya existentes: la salida de AUD-AI-C7
(`RemediationRecommendations`, que ya trae tipo, prioridad, evidencia, procedencia,
`confirmedWorkItems`/`suggestedWorkItems`) como ÚNICA entrada del builder, y el precedente
`proposeWorkItemCandidates` (WI-050), que ya demostraba "proponer de forma determinista; materializar es un
paso humano aparte".

Aprendizajes clave:

- **La disposición hace explícita y verificable la frontera humano-gated.** Clasificar cada recomendación
  en `already-linked` / `link-existing` / `new-candidate` mapea 1:1 con la operación canónica que un humano
  ejecutaría (nada / `kaddo audit link` / `initiative materialize`). El builder emite el COMANDO exacto en
  el handoff pero nunca lo ejecuta — la gobernanza ("no crear ni modificar automáticamente artefactos
  canónicos") queda codificada en la forma del dato, no en una promesa.
- **Tomar la salida de C7 (no los hallazgos crudos) como entrada mantuvo el builder delgado y honesto.**
  Tipo y prioridad se heredan sin recalcular, así que la independencia severidad/confianza y la no-promoción
  de confianza se preservan gratis; un `investigation` se convierte en un candidato `spike`, nunca en una
  corrección confirmada.
- **"Propuesta, no aplicación" se probó con una aserción de no-mutación** (`readdir` del directorio sin
  cambios antes/después), además de las pruebas de forma — la mejor defensa contra una regresión que
  empiece a escribir Planning.
- **El mapeo recomendación→tipo de Work Item es deliberadamente simple** (investigation→spike,
  implementation→bugfix) y se expone como SUGERENCIA ajustable por el humano al materializar; no se fuerza
  una taxonomía fina que el catálogo (`feature|bugfix|hotfix|spike|chore`) no soporta.
- **Verificación con gobernanza:** sin instalar herramientas externas; suite completa (`pnpm test` 2435
  passed), `pnpm build`, smoke MCP (100 tools) y una demo E2E real por el CLI compilado.
