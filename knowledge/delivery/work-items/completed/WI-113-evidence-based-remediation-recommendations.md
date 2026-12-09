---
type: feature
id: WI-113
title: Evidence-Based Remediation Recommendations
knowledge_level: K3
status: completed
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
code:
  - packages/cli/src/core/audit-recommendations.ts
  - packages/cli/src/commands/audit.ts
  - packages/cli/src/index.ts
  - packages/cli/src/core.ts
  - packages/mcp/src/tools.ts
  - packages/mcp/src/server.ts
  - packages/cli/tests/audit-recommendations.test.ts
created_at: '2026-12-09'
source: initiative
source_id: AUD-AI-C7
source_initiative: INI-003
affected_modules:
  - cli
  - mcp
source_signals:
  - EP-001 AC-6
  - EP-001 AC-7
dependencies:
  - AUD-AI-C2
  - AUD-AI-C6
scope_confidence:
  level: medium
  reasons:
    - >-
      Ya existe una vista previa de remediación (`previewAuditPlan`,
      `audit-plan.ts`) que ordena hallazgos por severidad y distingue trabajo ya
      vinculado de sugerido, y el contrato compartido (INI-001 + AUD-AI-C2)
      conserva por hallazgo severidad, confianza, evidencia, procedencia,
      `technicalImpact`/`operationalImpact`, `effort` y la correlación con
      trabajo aprobado (`confirmedWorkItems`). C7 NO es un motor nuevo: es un
      builder determinista que transforma hallazgos VALIDADOS en recomendaciones
      PRIORIZADAS con un tipo (implementation/investigation), reutilizando el
      contrato y la correlación existentes; la honestidad (hechos vs
      inferencias, no promoción de confianza, severidad y confianza como
      dimensiones independientes) ya está resuelta por el contrato.
    - >-
      Decisiones de diseño (aprobadas en revisión humana, 2026-12-08): (a) NUEVO
      builder `buildRemediationRecommendations` en un módulo
      `audit-recommendations.ts`, dejando `previewAuditPlan` y el reporte
      consultivo (AUD-AI-C6) intactos (SC-11); (b) PRIORIDAD determinista P1..P5
      derivada de la SEVERIDAD (dimensión independiente de la confianza), con
      justificación explícita y SIN calificación/score global; (c) TIPO
      `implementation` cuando la evidencia es suficiente (hallazgo `confirmed`)
      vs `investigation` cuando es insuficiente (`likely`/`inferred`), de modo
      que una inferencia nunca se presenta como corrección confirmada; (d)
      ESFUERZO = pass-through de `finding.effort`, marcado "no estimado" cuando
      falta (nunca inventado); (e) superficie = `kaddo audit recommend [id]` +
      tool MCP `kaddo_audit_recommend`, de solo lectura; (f) una recomendación
      por hallazgo (1:1) preservando trazabilidad; la deduplicación/asociación
      con trabajo existente y la materialización en Planning son AUD-AI-C8.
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
        - packages/cli/src/core/audit-recommendations.ts
        - packages/cli/src/commands/audit.ts
        - packages/cli/src/index.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-recommendations.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-recommendations.test.ts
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
    - criterion: 'Un builder de Core `buildRemediationRecommendations` convierte hallazgos validados en recomendaciones priorizadas de forma determinista a partir de un `AuditRun` ya construido (y sus hallazgos correlacionados cuando se proveen); es puro, no re-analiza, no ejecuta un LLM y no muta Planning ni conocimiento canónico.'
      status: passed
      evidence: 'buildRemediationRecommendations en audit-recommendations.ts es puro (consume un AuditRun y hallazgos correlacionados opcionales, no re-analiza, sin LLM, sin escritura). Test "is deterministic — same run produces byte-identical output" + test de no mutación (read-only).'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Cada recomendación conserva la **evidencia** y la **procedencia** del hallazgo de origen sin alterarlas, y mantiene **trazabilidad** explícita al `findingId` de origen (SC-07).'
      status: passed
      evidence: 'toRecommendation copia evidence y provenance sin alterarlos y fija findingId. Test "preserves evidence and provenance and traces back to the source findingId".'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Cada recomendación declara un **tipo** que distingue `implementation` (evidencia suficiente: hallazgo `confirmed`) de `investigation` (evidencia insuficiente: `likely`/`inferred`), de modo que una inferencia nunca se presenta como una corrección confirmada.'
      status: passed
      evidence: 'typeForConfidence: confirmed → implementation; likely/inferred → investigation. Test "types confirmed findings as implementation and likely/inferred as investigation"; demo E2E: hallazgo inferred → investigation.'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Cada recomendación declara una **prioridad** determinista derivada de la severidad (criterios explícitos, sin calificación ni score global), con su justificación; severidad y confianza se tratan como dimensiones independientes y la prioridad no promueve la confianza.'
      status: passed
      evidence: 'priorityForSeverity (critical→P1 … info→P5) con priorityRationale explícito; sin score global. Test "derives priority from severity independently of confidence": un hallazgo high pero inferred sigue siendo P2 (investigation), confianza no promovida.'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Cada recomendación justifica **impacto** y **riesgo de no actuar** a partir de los datos del hallazgo (`technicalImpact`/`operationalImpact`/severidad), y reporta el **esfuerzo** solo cuando es estimable (tomado de `finding.effort`), marcándolo explícitamente como "no estimado" cuando no lo es — nunca inventado.'
      status: passed
      evidence: 'impact desde technicalImpact/operationalImpact (fallback honesto cuando faltan); riskOfNotActing desde severidad + nota "pending verification" si no confirmado; effort pass-through o "not estimated". Test "reports effort pass-through or not estimated, never invented"; demo E2E: effort S vs "not estimated".'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Las recomendaciones se ordenan de forma determinista (por prioridad y luego `findingId`) y el mismo run produce la misma salida byte-idéntica (texto y JSON).'
      status: passed
      evidence: 'buildRemediationRecommendations ordena por PRIORITY_RANK y luego findingId. Test "sorts deterministically by priority then findingId" y "same run produces byte-identical output" (texto y JSON).'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Una superficie CLI de solo lectura (p. ej. `kaddo audit recommend [id]`, con `--json`) y una herramienta MCP equivalente emiten las recomendaciones a partir de una corrida existente, sin re-analizar ni mutar Planning/conocimiento.'
      status: passed
      evidence: 'kaddo audit recommend [id] (--json) via runAuditRecommendCommand (solo lectura, getAuditView/listAuditRuns) y tool MCP kaddo_audit_recommend (guarded). Smoke MCP PASSED (99 tools). Demo E2E real por el CLI compilado.'
      reference: 'packages/cli/src/commands/audit.ts'
      method: automated
    - criterion: 'El builder reutiliza el contrato y la correlación existentes (hallazgos de analizador y de agente, AUD-AI-C2; `confirmedWorkItems`/`references.workItems`) sin crear un motor nuevo ni duplicar la lógica de correlación; distingue el trabajo existente ya vinculado de las propuestas nuevas, sin materializar nada.'
      status: passed
      evidence: 'confirmedWorkItems desde la correlación provista; suggestedWorkItems = references.workItems menos los ya confirmados; no se materializa nada. Test "distinguishes already-linked confirmedWorkItems from suggested work without materializing".'
      reference: 'packages/cli/src/core/audit-recommendations.ts'
      method: automated
    - criterion: 'Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3/C6) permanecen en verde; los cambios son aditivos.'
      status: passed
      evidence: 'Cambios aditivos (nuevo módulo + exports de barrel + superficies nuevas). Suite completa pnpm test: 2422 passed, 7 skipped, 0 fallos; pnpm build verde; smoke MCP PASSED. audit-plan, audit-report, consultative e ingest permanecen en verde.'
      reference: 'packages/cli/tests/audit-recommendations.test.ts'
      method: automated
---

# Evidence-Based Remediation Recommendations

> Materialized from Initiative INI-003, candidate AUD-AI-C7.

## Problem

_Expected value:_ Pasar del diagnóstico a un plan de mejora fundamentado.

Tras el diagnóstico (hallazgos validados de analizadores y agente, AUD-AI-C2/C3) y su presentación
consultiva (AUD-AI-C6), falta el puente al **plan de mejora**: convertir los hallazgos en
**recomendaciones priorizadas y fundamentadas**. Hoy sólo existe `previewAuditPlan`, una vista plana que
ordena por severidad y marca "review"/"already-linked"; no declara prioridad justificada, ni impacto/riesgo
de no actuar/esfuerzo, ni distingue una **recomendación de implementación** (evidencia suficiente) de una
**acción de investigación** (evidencia insuficiente).

C7 añade esa capa de forma **compatible y aditiva**: un builder de Core determinista que, sobre el **mismo**
`AuditRun`, transforma cada hallazgo validado en una recomendación con tipo, prioridad justificada, impacto,
riesgo de no actuar, esfuerzo (cuando es estimable) y trazabilidad al hallazgo de origen. Conserva la
evidencia y la procedencia sin alterarlas, trata severidad y confianza como **dimensiones independientes**
(la prioridad no promueve la confianza) y **no materializa ni modifica Planning** (eso es AUD-AI-C8): sólo
señala el trabajo existente ya vinculado y propone recomendaciones revisables. Reutiliza el contrato y la
correlación existentes (principio "No Parallel Implementations"); no reescribe `previewAuditPlan`.

## Acceptance Criteria

- [ ] Un builder de Core `buildRemediationRecommendations` convierte hallazgos validados en recomendaciones priorizadas de forma determinista a partir de un `AuditRun` ya construido (y sus hallazgos correlacionados cuando se proveen); es puro, no re-analiza, no ejecuta un LLM y no muta Planning ni conocimiento canónico.
- [ ] Cada recomendación conserva la **evidencia** y la **procedencia** del hallazgo de origen sin alterarlas, y mantiene **trazabilidad** explícita al `findingId` de origen (SC-07).
- [ ] Cada recomendación declara un **tipo** que distingue `implementation` (evidencia suficiente: hallazgo `confirmed`) de `investigation` (evidencia insuficiente: `likely`/`inferred`), de modo que una inferencia nunca se presenta como una corrección confirmada.
- [ ] Cada recomendación declara una **prioridad** determinista derivada de la severidad (criterios explícitos, sin calificación ni score global), con su justificación; severidad y confianza se tratan como dimensiones independientes y la prioridad no promueve la confianza.
- [ ] Cada recomendación justifica **impacto** y **riesgo de no actuar** a partir de los datos del hallazgo (`technicalImpact`/`operationalImpact`/severidad), y reporta el **esfuerzo** solo cuando es estimable (tomado de `finding.effort`), marcándolo explícitamente como "no estimado" cuando no lo es — nunca inventado.
- [ ] Las recomendaciones se ordenan de forma determinista (por prioridad y luego `findingId`) y el mismo run produce la misma salida byte-idéntica (texto y JSON).
- [ ] Una superficie CLI de solo lectura (p. ej. `kaddo audit recommend [id]`, con `--json`) y una herramienta MCP equivalente emiten las recomendaciones a partir de una corrida existente, sin re-analizar ni mutar Planning/conocimiento.
- [ ] El builder reutiliza el contrato y la correlación existentes (hallazgos de analizador y de agente, AUD-AI-C2; `confirmedWorkItems`/`references.workItems`) sin crear un motor nuevo ni duplicar la lógica de correlación; distingue el trabajo existente ya vinculado de las propuestas nuevas, sin materializar nada.
- [ ] Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3/C6) permanecen en verde; los cambios son aditivos.

## Out of scope

- Materializar o modificar artefactos de Planning (Epics/Initiatives/Work Items) o crear relaciones aprobadas — eso es AUD-AI-C8.
- Deduplicar o asociar automáticamente las recomendaciones con trabajo existente creando vínculos; aquí sólo se señala el trabajo ya vinculado (`confirmedWorkItems`) y el sugerido.
- Generar narrativa por LLM: el builder es puro; la interpretación del agente entra como hallazgos vía AUD-AI-C2.
- Estimar el esfuerzo cuando el hallazgo no lo aporta (no se inventa).
- Reescribir `previewAuditPlan` o el reporte consultivo (AUD-AI-C6), o reclasificar severidad/confianza.

## Validation

- Pruebas del builder puro/determinista contra un `AuditRun` fixture: tipo `implementation` vs `investigation` según confianza; prioridad P1..P5 según severidad; evidencia/procedencia conservadas; esfuerzo pass-through o "no estimado"; orden estable y salida byte-idéntica.
- Prueba de no mutación: el builder no escribe Planning ni conocimiento (read-only).
- Prueba de trazabilidad: cada recomendación referencia su `findingId`; `confirmedWorkItems` (ya vinculado) vs `suggestedWorkItems` (propuesto, no materializado).
- Pruebas de las superficies CLI y MCP (texto y JSON; solo lectura; sin mutación).
- Compatibilidad: las suites existentes (`audit-plan`, `audit-report`, consultative, ingest) permanecen en verde.
- Gate raíz (`pnpm test`) y `pnpm build` verdes, sin regresiones en INI-001 ni en AUD-AI-C2/C3/C6.

## Learning

AUD-AI-C7 confirmó que el puente diagnóstico → plan de mejora no requería un motor nuevo: bastó un
**builder puro y determinista** (`buildRemediationRecommendations`) sobre el mismo `AuditRun` ya
construido, reutilizando el contrato compartido (INI-001 + AUD-AI-C2) y la correlación existente. El
patrón de C4/C6 —transformador puro, cero IO, salida byte-idéntica— volvió a dar buen resultado y mantuvo
`previewAuditPlan` y el reporte consultivo intactos ("No Parallel Implementations").

Aprendizajes clave:

- **Severidad y confianza son ejes independientes, y el código debe hacerlos explícitos.** La prioridad
  (P1..P5) deriva SOLO de la severidad; el tipo (`implementation`/`investigation`) deriva SOLO de la
  confianza. Separar `priorityForSeverity` de `typeForConfidence` evita la promoción de confianza por
  diseño: un hallazgo `high` pero `inferred` queda en P2 pero como `investigation`, nunca como corrección
  confirmada. Esto es verificable en pruebas y en la demo E2E.
- **La honestidad se ancla en fallbacks, no en narrativa.** El impacto usa `technicalImpact`/
  `operationalImpact` cuando existen y, si faltan, un texto honesto ("specific impact not documented by the
  source") en lugar de inventar; el esfuerzo es pass-through o "not estimated"; el riesgo de un hallazgo no
  confirmado lleva "pending verification". Nada se fabrica.
- **Trazabilidad 1:1 y no materialización.** Una recomendación por hallazgo con `findingId`;
  `confirmedWorkItems` (ya vinculado) se distingue de `suggestedWorkItems` (propuesto) sin crear vínculos
  ni tocar Planning — eso queda deliberadamente para AUD-AI-C8.
- **Verificación con gobernanza:** sin instalar herramientas externas; validación por suite completa
  (`pnpm test` 2422 passed), `pnpm build`, smoke MCP (99 tools) y una demo E2E real por el CLI compilado.
