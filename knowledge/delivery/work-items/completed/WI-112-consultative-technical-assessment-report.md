---
type: feature
id: WI-112
title: Consultative Technical Assessment Report
knowledge_level: K3
status: completed
completed_at: '2026-12-08'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
code:
  - packages/cli/src/core/audit-report-consultative.ts
  - packages/cli/src/core/audit-report.ts
  - packages/cli/src/commands/audit.ts
  - packages/cli/src/index.ts
  - packages/cli/src/core.ts
  - packages/mcp/src/tools.ts
  - packages/mcp/src/server.ts
  - packages/cli/tests/audit-report-consultative.test.ts
created_at: '2026-12-08'
source: initiative
source_id: AUD-AI-C6
source_initiative: INI-003
affected_modules:
  - cli
  - mcp
source_signals:
  - EP-001 AC-4
  - EP-001 AC-5
dependencies:
  - AUD-AI-C2
  - AUD-AI-C3
scope_confidence:
  level: medium
  reasons:
    - >-
      El renderer de reporte ya existe y es puro/determinista
      (`renderAuditReport` en `audit-report.ts`): consume un `AuditRun` ya
      construido, separa hechos (confirmed) de inferencias, lista áreas no
      evaluadas y marca una corrida `partial`/`failed` como cobertura
      incompleta, con orden estable y timestamps desde `run.createdAt`. El
      contrato compartido (INI-001 + AUD-AI-C2/C3) ya conserva por hallazgo
      evidencia, procedencia, confianza, `source` (`analyzer`/`agent`) y
      cobertura. C6 NO es un motor nuevo ni un re-análisis: es un SEGUNDO
      renderer consultivo sobre el mismo run, que agrupa por dimensiones y añade
      resumen ejecutivo, riesgos, fortalezas y limitaciones — reutilizando la
      honestidad ya resuelta por el contrato.
    - >-
      Decisiones de diseño (aprobadas en revisión humana, 2026-12-08): (a)
      conjunto de dimensiones del reporte = las 8 del §Scope de INI-003
      (Architecture, Code Quality, Security, Dependencies, Reliability &
      Testing, Maintainability, Legacy & Modernization, Knowledge &
      Documentation), superconjunto de las 5 dimensiones del agente (AUD-AI-C1),
      con un mapeo PURO y determinista categoría→dimensión (hallazgos de agente
      ya traen `category` = slug de dimensión; analizadores:
      `dependency`→Dependencies, `types`/`lint`→Code Quality; categoría
      desconocida → bucket "Other/Uncategorized" honesto, nunca descartada); (b)
      EXTENDER vs reescribir → NUEVO builder puro `renderConsultativeReport`
      dejando `renderAuditReport` y sus consumidores intactos (SC-11); (c)
      superficie = flag de solo lectura `kaddo audit report --consultative` +
      argumento MCP equivalente sobre una corrida existente (sin re-analizar);
      (d) el Executive Summary es una SÍNTESIS DETERMINISTA (sin LLM: conteos
      por severidad/confianza, hallazgos confirmados de mayor severidad, estado
      del proyecto y honestidad de cobertura); la narrativa del agente entra
      como hallazgos vía AUD-AI-C2, no se genera en el renderer; prioridad y
      modelo de esfuerzo/impacto quedan para AUD-AI-C7.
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
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/audit-report-consultative.ts
        - packages/cli/src/core/audit-report.ts
        - packages/cli/src/commands/audit.ts
        - packages/cli/src/index.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-report-consultative.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-report-consultative.test.ts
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
    - criterion: 'Un builder de Core `renderConsultativeReport` produce un reporte consultivo determinista a partir de un `AuditRun` ya construido (y sus hallazgos correlacionados cuando se proveen); es puro, no re-analiza, no ejecuta un LLM y no escribe conocimiento canónico — el mismo run produce Markdown byte-idéntico (orden de secciones estable, timestamps desde `run.createdAt`).'
      status: passed
      evidence: 'renderConsultativeReport en audit-report-consultative.ts es puro (consume un AuditRun, no re-analiza, sin LLM, sin escritura). Test "is deterministic — same run renders byte-identical Markdown" (render de dos listas de hallazgos en orden inverso → salida idéntica; orden fijo de dimensiones y sortFindings).'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'El reporte incluye un **Executive Summary** determinista (sin LLM ni calificación global): estado del proyecto (`new`/`pre-ai`/`legacy`/`ai-assisted` cuando está), conteos de hallazgos por severidad y por confianza (confirmados vs inferencias), los hallazgos confirmados de mayor severidad, y una señal explícita de honestidad de cobertura cuando la corrida es `partial`/`failed`.'
      status: passed
      evidence: 'La sección "## Executive Summary" incluye Project state, By severity, confirmed vs inferences, Top confirmed findings y una nota de cobertura incompleta en corridas partial/failed. Test "has an Executive Summary with state, severity counts and honest coverage, no global grade" + demo E2E real mostrando la salida.'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'El reporte incluye un **Technical Assessment por dimensión** que agrupa los hallazgos mediante un mapeo PURO y determinista `category → dimension` sobre un conjunto de dimensiones definido (Architecture, Code Quality, Security, Dependencies, Reliability & Testing, Maintainability, Legacy & Modernization, Knowledge & Documentation); cada dimensión muestra su estado honesto e indica **"no evaluada"** cuando no hay cobertura ni hallazgos para ella; ninguna dimensión inventa hallazgos y ninguna categoría se descarta (una categoría no mapeada cae en un bucket explícito).'
      status: passed
      evidence: 'dimensionForCategory (mapeo puro) + ASSESSMENT_REPORT_DIMENSIONS (8 dimensiones en orden fijo). Tests "groups findings by dimension and distinguishes not evaluated from evaluated, no findings" y "places an unmapped category under an explicit Other/Uncategorized bucket, never dropped". Demo E2E: Security "Not evaluated" vs Code Quality "Evaluated — no findings".'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'Los hallazgos de agente (`source: ''agent''`) se muestran con evidencia, procedencia y confianza, separando hechos (`confirmed`) de inferencias, **sin promoción de confianza** — coherente con el reporte actual y con AUD-AI-C2.'
      status: passed
      evidence: 'Secciones "Facts (confirmed findings)" e "Inferences" (reutilizan renderFinding con Evidence/Provenance/Confidence). Test "surfaces agent findings with confidence, separating facts from inferences, without promotion": el hallazgo de agente permanece `likely`, provenance agent:audit-agent.'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'El reporte incluye secciones de **Riesgos** y **Fortalezas** honestas y cualificadas por cobertura: los riesgos derivan de hallazgos confirmados de severidad `high`/`critical` (y de riesgos de correlación cuando existen); una fortaleza solo se afirma para un área con cobertura (ausencia de hallazgos en un área evaluada) y **nunca** se afirma sobre un área no evaluada.'
      status: passed
      evidence: 'Sección "## Risks" lista confirmados high/critical + riesgos de correlación; "## Strengths" solo dimensiones evaluadas sin hallazgos. Tests "reports Risks from confirmed high/critical findings" (un agent `likely` NO es riesgo) y "claims Strengths only for evaluated areas with no findings, never for not-evaluated".'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'El reporte incluye **Assessment Limitations**: cobertura, áreas no evaluadas y limitaciones explícitas; una corrida `partial`/`failed` se marca como cobertura incompleta y **nunca** como resultado limpio.'
      status: passed
      evidence: 'Secciones "## Not evaluated" y "## Assessment Limitations"; una corrida partial añade "Coverage is incomplete; this assessment is partial and is not a clean result". Tests "marks a partial run as incomplete coverage..." y "a completed run with full coverage shows no incomplete-coverage warning".'
      reference: 'packages/cli/src/core/audit-report-consultative.ts'
      method: automated
    - criterion: 'El reporte **no emite una calificación global única ni certificación**: usa criterios explícitos por dimensión y severidad (verificable en el texto renderizado).'
      status: passed
      evidence: 'No hay puntaje/calificación global: el reporte usa conteos por severidad y estado por dimensión. Test asegura ausencia de /overall (score|grade|rating)/i y de "Grade:"/"Score:".'
      reference: 'packages/cli/tests/audit-report-consultative.test.ts'
      method: automated
    - criterion: 'Compatibilidad (SC-11): el renderer consultivo es aditivo; `renderAuditReport` y sus consumidores existentes permanecen sin cambios de salida y en verde; el nuevo builder se exporta desde el barrel de Core.'
      status: passed
      evidence: 'renderConsultativeReport es un módulo nuevo; audit-report.ts solo exporta helpers existentes (sin cambiar renderAuditReport). Suite audit-report.test.ts en verde (9 pruebas). Test "exports the consultative renderer and keeps renderAuditReport available".'
      reference: 'packages/cli/src/core.ts'
      method: automated
    - criterion: 'Una superficie CLI de solo lectura (p. ej. `kaddo audit report --consultative <runId>`) y una herramienta MCP equivalente emiten el reporte consultivo a partir de una corrida existente, sin re-analizar ni escribir conocimiento canónico.'
      status: passed
      evidence: 'CLI: flag --consultative en runAuditReportCommand (buildConsultativeReport, solo lectura) — verificado end-to-end contra una corrida persistida (salida mostrada). MCP: tool kaddo_audit_report_consultative (auditConsultativeReportTool, vía guarded). mcp smoke: tools/list = 98 tools.'
      reference: 'packages/mcp/src/server.ts'
      method: manual
    - criterion: 'Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3) permanecen en verde; los cambios son aditivos.'
      status: passed
      evidence: 'Cambios aditivos (nuevo renderer + superficies; helpers exportados sin cambiar salida). pnpm test (raíz): 2409 pruebas en verde, 7 skipped, 0 fallos; pnpm build del workspace sin errores; mcp smoke PASSED.'
      reference: 'packages/cli/tests/audit-report-consultative.test.ts'
      method: automated
---

# Consultative Technical Assessment Report

> Materialized from Initiative INI-003, candidate AUD-AI-C6.

## Problem

_Expected value:_ Entregar un informe útil para arquitectos, líderes técnicos y responsables de decisiones.

El reporte actual (`renderAuditReport`, AUD-C7 de INI-001) es un renderer **puro y determinista** que
convierte un `AuditRun` en Markdown con secciones de cobertura, hallazgos confirmados, inferencias, áreas
no evaluadas y limitaciones, sin reclasificar severidad/confianza y marcando honestamente las corridas
parciales. Es correcto pero **técnico**: no entrega la estructura que un arquitecto o líder técnico espera
de una evaluación consultiva (resumen ejecutivo, evaluación por dimensiones, riesgos, fortalezas y
limitaciones).

C6 extiende esa capa de forma **compatible y aditiva**: un segundo renderer consultivo sobre el **mismo**
`AuditRun` (ya construido con hallazgos de analizadores y de agente, AUD-AI-C2/C3), que agrupa los
hallazgos por dimensiones de evaluación y produce un informe legible para decisión. No re-analiza, no
ejecuta un LLM, no publica conocimiento canónico y **no emite una calificación global arbitraria ni una
certificación**. Preserva la honestidad del contrato: hechos vs inferencias, cobertura incompleta marcada,
y hallazgos de IA mostrados con su evidencia/procedencia/confianza sin promoción. Reutiliza y extiende el
reporte existente (principio "No Parallel Implementations"); no reescribe `renderAuditReport`, que sigue
disponible para los consumidores actuales (SC-11).

## Acceptance Criteria

- [ ] Un builder de Core `renderConsultativeReport` produce un reporte consultivo determinista a partir de un `AuditRun` ya construido (y sus hallazgos correlacionados cuando se proveen); es puro, no re-analiza, no ejecuta un LLM y no escribe conocimiento canónico — el mismo run produce Markdown byte-idéntico (orden de secciones estable, timestamps desde `run.createdAt`).
- [ ] El reporte incluye un **Executive Summary** determinista (sin LLM ni calificación global): estado del proyecto (`new`/`pre-ai`/`legacy`/`ai-assisted` cuando está), conteos de hallazgos por severidad y por confianza (confirmados vs inferencias), los hallazgos confirmados de mayor severidad, y una señal explícita de honestidad de cobertura cuando la corrida es `partial`/`failed`.
- [ ] El reporte incluye un **Technical Assessment por dimensión** que agrupa los hallazgos mediante un mapeo PURO y determinista `category → dimension` sobre un conjunto de dimensiones definido (Architecture, Code Quality, Security, Dependencies, Reliability & Testing, Maintainability, Legacy & Modernization, Knowledge & Documentation); cada dimensión muestra su estado honesto e indica **"no evaluada"** cuando no hay cobertura ni hallazgos para ella; ninguna dimensión inventa hallazgos y ninguna categoría se descarta (una categoría no mapeada cae en un bucket explícito).
- [ ] Los hallazgos de agente (`source: 'agent'`) se muestran con evidencia, procedencia y confianza, separando hechos (`confirmed`) de inferencias, **sin promoción de confianza** — coherente con el reporte actual y con AUD-AI-C2.
- [ ] El reporte incluye secciones de **Riesgos** y **Fortalezas** honestas y cualificadas por cobertura: los riesgos derivan de hallazgos confirmados de severidad `high`/`critical` (y de riesgos de correlación cuando existen); una fortaleza solo se afirma para un área con cobertura (ausencia de hallazgos en un área evaluada) y **nunca** se afirma sobre un área no evaluada.
- [ ] El reporte incluye **Assessment Limitations**: cobertura, áreas no evaluadas y limitaciones explícitas; una corrida `partial`/`failed` se marca como cobertura incompleta y **nunca** como resultado limpio.
- [ ] El reporte **no emite una calificación global única ni certificación**: usa criterios explícitos por dimensión y severidad (verificable en el texto renderizado).
- [ ] Compatibilidad (SC-11): el renderer consultivo es aditivo; `renderAuditReport` y sus consumidores existentes permanecen sin cambios de salida y en verde; el nuevo builder se exporta desde el barrel de Core.
- [ ] Una superficie CLI de solo lectura (p. ej. `kaddo audit report --consultative <runId>`) y una herramienta MCP equivalente emiten el reporte consultivo a partir de una corrida existente, sin re-analizar ni escribir conocimiento canónico.
- [ ] Los contratos, comandos y pruebas existentes de Audit (INI-001, AUD-AI-C2/C3) permanecen en verde; los cambios son aditivos.

## Out of scope

- Recomendaciones priorizadas accionables con modelo de impacto/riesgo/esfuerzo (AUD-AI-C7).
- Integración con Planning y generación de Work Item Candidates (AUD-AI-C8).
- Generar narrativa por LLM dentro del renderer: el renderer es puro; la evaluación interpretativa del agente entra como hallazgos vía AUD-AI-C2.
- Publicar el reporte como artefacto canónico bajo `knowledge/tech/audits` (acción humana aparte, AUD-C8 de INI-001).
- Reescribir o romper `renderAuditReport` existente.
- Añadir nuevos analizadores o dimensiones de análisis determinístico (AUD-AI-C4) o un motor nuevo.

## Validation

- Pruebas del renderer puro/determinista contra un `AuditRun` fixture: presencia y orden estable de las secciones (Executive Summary, Technical Assessment por dimensión, hechos/inferencias, Riesgos, Fortalezas, Not evaluated, Assessment Limitations) y salida byte-idéntica para el mismo run.
- Prueba del mapeo `category → dimension`: analizadores (`dependency`→Dependencies, `types`/`lint`→Code Quality), agente (slugs de dimensión), y categoría desconocida → bucket explícito (nunca descartada).
- Pruebas de honestidad: corrida `partial` marca cobertura incompleta; una dimensión sin cobertura aparece como "no evaluada"; una fortaleza no se afirma sobre un área no evaluada; no hay puntaje global.
- Prueba de no promoción: un hallazgo de agente conserva su `confidence` en el reporte consultivo.
- Compatibilidad: la suite de `audit-report` y los consumidores existentes permanecen en verde; `renderAuditReport` sin cambios de salida.
- Superficies CLI y MCP: solo lectura, sobre una corrida existente, sin escritura canónica.
- Gate raíz (`pnpm test`) y `pnpm build` verdes, sin regresiones en INI-001 ni en AUD-AI-C2/C3.

## Learning

- **El reporte consultivo es una capa de presentación, no de análisis.** Toda la honestidad (hechos vs inferencias, cobertura parcial, no promoción de confianza) ya vivía en el contrato (`AuditRun`, `AuditFinding.source/confidence`, `coverage`). C6 fue un SEGUNDO renderer puro sobre el mismo run; no se tocó `renderAuditReport` ni el motor. Patrón reutilizable: para una nueva "vista" de un artefacto del contrato, añadir un renderer puro y exportar los helpers del renderer existente, en vez de ramificar el original.

- **La distinción honesta clave: "no evaluada" ≠ "evaluada sin hallazgos".** Una dimensión sin hallazgos solo es una fortaleza si la cobertura la respalda (`coverage.evaluated` mapea a ella); si no, es un hueco ("Not evaluated"). Afirmar una fortaleza sobre un área no evaluada sería el error clásico de un reporte que confunde ausencia de evidencia con evidencia de ausencia. El mapeo `dimensionForArea` sobre `coverage.evaluated` resuelve esto de forma determinista.

- **Mapeo categoría→dimensión determinista y tolerante.** Los hallazgos de agente ya traen `category` = slug de dimensión (C1/C5) y los analizadores usan `dependency`/`types`/`lint`; `dimensionForCategory` normaliza (minúsculas, separadores a guion) y mapea ambos, con un bucket "Other / Uncategorized" explícito para lo no reconocido — ninguna categoría se descarta en silencio.

- **Sin calificación global, por diseño.** Un puntaje único (A+/7.5/85%) sería una afirmación sin sustento y además frágil ante cobertura parcial. El reporte expresa estado por dimensión y conteos por severidad; la decisión queda en el lector. Se añadió una prueba que falla si aparece un "Grade:"/"Score:"/"overall rating".

- **Determinismo barato reutilizando el renderer existente.** Reexportar `sortFindings`/`renderFinding`/`describeScope` (sin cambiarlos) mantuvo el formato de hallazgo idéntico al reporte técnico y garantizó orden estable; el Executive Summary es síntesis determinista (conteos, top confirmados) sin LLM — la narrativa interpretativa entra como hallazgos del agente vía C2, no se genera en el renderer.

- **El solape con C7 se evitó acotando el alcance:** C6 estructura y expone (Riesgos = hallazgos confirmados high/critical; Recomendaciones = las ya presentes por hallazgo); la priorización y el modelo impacto/riesgo/esfuerzo quedan para AUD-AI-C7. Mantener ese límite evitó duplicar lógica de recomendación.
