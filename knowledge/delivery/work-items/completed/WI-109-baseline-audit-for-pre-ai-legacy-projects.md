---
type: feature
id: WI-109
title: Baseline Audit for Pre-AI & Legacy Projects
knowledge_level: K3
status: completed
completed_at: '2026-12-08'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
  - Delivery
code:
  - packages/cli/src/core/audit-baseline.ts
  - packages/cli/src/core/audit-execution.ts
  - packages/cli/src/core/audit-report.ts
  - packages/cli/src/core.ts
  - packages/cli/tests/audit-baseline.test.ts
created_at: '2026-12-08'
source: initiative
source_id: AUD-AI-C3
source_initiative: INI-003
affected_modules:
  - cli
source_signals:
  - EP-001 AC-1
  - EP-001 AC-2
dependencies:
  - AUD-AI-C1
  - AUD-AI-C2
  - INI-001
scope_confidence:
  level: medium
  reasons:
    - >-
      Hace que la primera auditoría funcione en proyectos recién configurados y
      adapta la evaluación al estado (new / pre-ai / legacy), registrando
      desconocidos y riesgos de forma honesta. Es código de motor sobre el
      pipeline de audit de INI-001; la interpretación la aportan el
      agente/skills (C1).
    - >-
      Preguntas abiertas: dónde vive la consciencia de estado (en executeAudit
      vs un comando aparte), cuánto del "unknowns/risks" es determinístico
      (brechas de Discover) vs interpretativo (legacy-modernization-assessment
      vía C2), y el estado por defecto cuando falta en config.
surfaces:
  product-ui: not-applicable
  frontend: not-applicable
  backend: not-applicable
  database: not-applicable
  configuration: affected
  feature-flags: not-applicable
  content-copy: not-applicable
  auth: not-applicable
  notifications: not-applicable
  analytics: not-applicable
  documentation: affected
  operations-release: not-applicable
ready_at: '2026-12-08'
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/audit-baseline.ts
        - packages/cli/src/core/audit.ts
        - packages/cli/src/core/audit-orchestrator.ts
        - packages/cli/src/core/audit-execution.ts
        - packages/cli/src/core/audit-report.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-baseline.test.ts
        - packages/cli/tests/audit-run-command.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli build
          status: passed
        - command: npx vitest run packages/cli/tests/audit-baseline.test.ts
          status: passed
        - command: pnpm test
          status: passed
  ac_verifications:
    - criterion: '**AC-01:** `executeAudit` lee `config.project.state` (con `pre-ai` por defecto si falta) y el baseline **adapta sus expectativas** según el estado (`new` / `pre-ai` / `legacy` / `ai-assisted`).'
      status: passed
      evidence: 'executeAudit lee loadConfig(dir)?.project.state ?? pre-ai y llama baselineUnknowns/baselineCoverage; baselineExpectationsForState adapta por estado. Test de executeAudit con state legacy y tests por estado.'
      reference: 'packages/cli/src/core/audit-execution.ts'
      method: manual
    - criterion: '**AC-02:** Una primera auditoría corre en un proyecto recién configurado **sin ADRs, Initiatives ni Work Items** (no lanza error; produce un `AuditRun`).'
      status: passed
      evidence: 'Test executeAudit sobre un proyecto mínimo (solo config.yml + package.json, sin conocimiento): produce un AuditRun sin lanzar error.'
      reference: 'packages/cli/tests/audit-baseline.test.ts'
      method: manual
    - criterion: '**AC-03:** Las ausencias de conocimiento (sin ADRs/capacidades/Work Items/pruebas/documentación) se registran como **desconocidos/riesgos** en `coverage.notEvaluated` / `limitations`; nunca se omiten en silencio ni se presentan como resultado limpio.'
      status: passed
      evidence: 'baselineUnknowns deriva architecture/capabilities/decisions/work-items/tests/ci de brechas observables; baselineCoverage las mapea a notEvaluated + limitations ([baseline unknown|risk]). Verificado en executeAudit (notEvaluated incluye work-items; limitations incluye "No Work Items").'
      reference: 'packages/cli/src/core/audit-baseline.ts'
      method: manual
    - criterion: '**AC-04:** Una corrida baseline con desconocidos registrados es `partial` (nunca `completed`); `coverage.complete` es `false`.'
      status: passed
      evidence: 'buildAuditRun deriva partial de notEvaluated>0; test de runAudit (partial + coverage.complete false) y de executeAudit (status partial). Se actualizó el test WI-097 (proyecto desnudo ahora partial) de forma intencional.'
      reference: 'packages/cli/src/core/audit-orchestrator.ts'
      method: manual
    - criterion: '**AC-05:** El **estado del proyecto** se expone en el `AuditRun` y/o en el reporte de auditoría.'
      status: passed
      evidence: 'AuditRun.projectState (opcional) poblado por buildAuditRun/runAudit; renderAuditReport imprime "- **Project state:** <state>". Test verifica run.projectState=legacy y el reporte contiene "**Project state:** legacy".'
      reference: 'packages/cli/src/core/audit-report.ts'
      method: manual
    - criterion: '**AC-06:** Las expectativas por estado difieren observablemente: `new` es aspiracional (no exige evidencia), `pre-ai` inventaria lo existente con evidencia, `legacy` añade criticidad/riesgo de cambio/unknowns.'
      status: passed
      evidence: 'baselineExpectationsForState: new requiresEvidence=false con emphasis "areas to define"; legacy emphasis incluye criticality/change risk; baselineUnknowns marca tests/ci/decisions como risk en legacy y unknown en new. Tests por estado.'
      reference: 'packages/cli/src/core/audit-baseline.ts'
      method: manual
    - criterion: '**AC-07:** `baselineExpectationsForState` y `baselineUnknowns` son **puros** (no escriben, no infieren datos sin evidencia) y están **exportados** desde el barrel de Core.'
      status: passed
      evidence: 'Funciones puras (solo leen Discover/config, no escriben, solo reportan ausencias reales). Exportadas desde core.ts; test "exposes the baseline helpers from the Core barrel" en verde.'
      reference: 'packages/cli/src/core.ts'
      method: manual
    - criterion: '**AC-08:** El gate raíz (`pnpm test`) pasa con pruebas unitarias nuevas del baseline (por estado, proyecto desnudo, desconocidos→cobertura, run `partial`) y **sin regresiones** en INI-001 ni en AUD-AI-C2.'
      status: passed
      evidence: 'Gate raíz pnpm test: 2367 pruebas en verde, 0 fallidas; 11 pruebas nuevas de baseline; única regresión (test WI-097) actualizada intencionalmente al nuevo comportamiento honesto. Sin cambios en los contratos de C2.'
      reference: 'packages/cli/tests/audit-baseline.test.ts'
      method: manual
---

# Baseline Audit for Pre-AI & Legacy Projects

> Materialized from Initiative INI-003, candidate AUD-AI-C3.

## 1. Problema y valor

**Actor:** quien configura Kaddo por primera vez en un proyecto existente (pre-AI o
legacy) y quiere una **primera auditoría** como diagnóstico inicial, aunque todavía no haya
ADRs, Initiatives ni Work Items.

**Comportamiento actual:** el pipeline de audit de INI-001 (`executeAudit` →
`runAudit` → analizadores determinísticos → correlación → reporte) ya corre sin exigir
conocimiento previo (tolera ausencia de artefactos), **pero no es consciente del estado**
del proyecto (`config.project.state`: `new` / `pre-ai` / `legacy` / `ai-assisted`) y **no
registra explícitamente los desconocidos y riesgos** derivados de la falta de
documentación: una primera corrida en un proyecto desnudo no distingue "no evaluado por
falta de contexto" de "evaluado y limpio".

**Comportamiento objetivo:** una **auditoría baseline consciente del estado**: leer
`project.state`, adaptar las **expectativas** de la evaluación por estado, y registrar de
forma **honesta** los **desconocidos y riesgos** que surgen de la ausencia de conocimiento
(sin ADRs/capacidades/Work Items/pruebas/documentación) como cobertura incompleta y
limitaciones — **nunca** como resultado limpio ni como bloqueo. La ausencia de
ADRs/Initiatives/Work Items **no debe impedir iniciar** la auditoría. La interpretación
más rica (riesgos de modernización, fragilidad) la aportan el `audit-agent` y la skill
`legacy-modernization-assessment` (C1), ingeridos vía C2; aquí se establece el **baseline
determinístico** y la consciencia de estado.

**Valor (SC / EP-001 AC-1, AC-2):** convertir Audit en una capacidad de **diagnóstico
inicial y adopción** — el primer valor que un proyecto nuevo obtiene de Kaddo.

**Completitud observable:** en un proyecto recién configurado (solo `config.yml` +
`package.json`, sin ADRs/Initiatives/Work Items), `kaddo audit run` produce una corrida
**sin lanzar error**, marcada según el estado, con los desconocidos/riesgos por falta de
conocimiento listados en `coverage.notEvaluated` / `limitations`; la corrida es `partial`
(nunca `completed`) mientras haya áreas no evaluadas; el estado del proyecto aparece en el
reporte.

## 2. Alcance

- **Módulo baseline** (`core/audit-baseline.ts`), puro y read-only:
  - `baselineExpectationsForState(state)` — qué espera capturar el baseline por estado:
    - `new` → aspiracional: no se exige evidencia todavía; se listan áreas a definir.
    - `pre-ai` → inventario de lo existente **con evidencia**; brechas = desconocidos.
    - `legacy` → igual que pre-ai más énfasis en criticidad / riesgo de cambio / unknowns.
    - `ai-assisted` → baseline mínimo (el proyecto ya opera con Kaddo).
  - `baselineUnknowns({ state, discovery, knowledge })` — deriva **desconocidos y riesgos**
    de las brechas observables (sin ADRs, sin capacidades, sin Work Items, sin pruebas/CI,
    sin documentación de módulos…) como entradas estructuradas que mapean a
    `coverage.notEvaluated` / `limitations`. Nunca inventa; solo reporta ausencias reales.
- **Integración en `executeAudit`:** leer `config.project.state` (default `pre-ai`),
  calcular el baseline y **plegar** sus desconocidos en `limitations` /
  `coverage.notEvaluated` del `AuditRun` (reusando `buildAuditRun`, que ya deriva estado y
  cobertura honestamente). Garantizar que la corrida funciona con **cero**
  ADRs/Initiatives/Work Items.
- **Reporte:** mostrar el **estado del proyecto** y una sección de **desconocidos/riesgos**
  del baseline en el reporte de auditoría.
- **Export** desde el barrel de Core para CLI/MCP/Admin.
- Documentación breve del baseline y la semántica por estado.

## 3. Fuera de alcance

- **Skills de evaluación** (incl. `legacy-modernization-assessment`): son **AUD-AI-C1**
  (WI-107). Aquí se consume su encuadre, no se redefine.
- **Ingesta/persistencia** de hallazgos del agente: **AUD-AI-C2** (WI-108).
- **Handoff CLI/MCP** que invoca al agente: **AUD-AI-C5**.
- **Analizadores multilenguaje / nuevos analizadores**: **AUD-AI-C4** e INI-001.
- **Ejecutar un LLM** dentro del CLI o fijar un proveedor.
- Cambiar el modelo de `project.state` o su detección automática (se lee lo que hay en
  config; no se infiere el estado aquí).

## 4. Acceptance Criteria

- [ ] **AC-01:** `executeAudit` lee `config.project.state` (con `pre-ai` por defecto si falta) y el baseline **adapta sus expectativas** según el estado (`new` / `pre-ai` / `legacy` / `ai-assisted`).
- [ ] **AC-02:** Una primera auditoría corre en un proyecto recién configurado **sin ADRs, Initiatives ni Work Items** (no lanza error; produce un `AuditRun`).
- [ ] **AC-03:** Las ausencias de conocimiento (sin ADRs/capacidades/Work Items/pruebas/documentación) se registran como **desconocidos/riesgos** en `coverage.notEvaluated` / `limitations`; nunca se omiten en silencio ni se presentan como resultado limpio.
- [ ] **AC-04:** Una corrida baseline con desconocidos registrados es `partial` (nunca `completed`); `coverage.complete` es `false`.
- [ ] **AC-05:** El **estado del proyecto** se expone en el `AuditRun` y/o en el reporte de auditoría.
- [ ] **AC-06:** Las expectativas por estado difieren observablemente: `new` es aspiracional (no exige evidencia), `pre-ai` inventaria lo existente con evidencia, `legacy` añade criticidad/riesgo de cambio/unknowns.
- [ ] **AC-07:** `baselineExpectationsForState` y `baselineUnknowns` son **puros** (no escriben, no infieren datos sin evidencia) y están **exportados** desde el barrel de Core.
- [ ] **AC-08:** El gate raíz (`pnpm test`) pasa con pruebas unitarias nuevas del baseline (por estado, proyecto desnudo, desconocidos→cobertura, run `partial`) y **sin regresiones** en INI-001 ni en AUD-AI-C2.

## 5. Validación

- Pruebas unitarias de `baselineExpectationsForState` (por estado) y `baselineUnknowns`
  (brechas → desconocidos; sin inventar).
- Prueba de integración de `executeAudit` sobre un proyecto mínimo (solo `config.yml` +
  `package.json`): corre sin error, run `partial`, desconocidos en cobertura, estado en el
  reporte.
- Verificar retrocompatibilidad: las pruebas de audit de INI-001 y de ingesta (C2) pasan.
- `pnpm test` (gate raíz) sin regresiones.
- Revisión humana de la semántica por estado antes de commit, conforme a INI-003.

## 6. Definición de Done

- Módulo baseline consciente del estado + integración en `executeAudit` + estado/unknowns
  en el reporte, exportado desde Core.
- Primera auditoría garantizada en proyectos sin ADRs/Initiatives/Work Items.
- Las 8 ACs verificadas; gate raíz en verde.
- Documentación mínima; cambios presentados para aprobación humana antes de commit.

## 7. Preguntas abiertas

- **Dónde vive la consciencia de estado:** ¿en `executeAudit` (propuesta: toda auditoría es
  consciente del estado) o en un comando/modo aparte `kaddo audit baseline`? Propuesta:
  plegarlo en `executeAudit`, sin comando nuevo.
- **Determinístico vs interpretativo:** ¿cuánto de "unknowns/risks" lo deriva C3 de brechas
  de Discover y cuánto queda para el agente (`legacy-modernization-assessment`, vía C2)?
  Propuesta: C3 hace el baseline determinístico (ausencias observables); la lectura de
  riesgo interpretativa es del agente e ingresa por C2.
- **Estado por defecto:** cuando `config` no trae `project.state`, ¿`pre-ai`? Propuesta: sí
  (coincide con el default de config).

## 8. Dependencias

- **AUD-AI-C1** (WI-107) — encuadre de evaluación (skills, incl. legacy-modernization) que
  el baseline complementa.
- **AUD-AI-C2** (WI-108) — ingesta de hallazgos del agente que, sobre el baseline, enriquece
  el diagnóstico.
- **INI-001** — pipeline de audit (`executeAudit`, `runAudit`, `buildAuditRun`, cobertura y
  reporte) que se extiende de forma compatible.
- Habilita la **adopción** (primer valor en proyectos nuevos) y alimenta la experiencia de
  Admin (INI-002) y el handoff (AUD-AI-C5).

## 9. Learning

**Qué construimos:** una auditoría baseline **consciente del estado** del proyecto.
`audit-baseline.ts` (`baselineExpectationsForState`, `baselineUnknowns`,
`baselineCoverage`) deriva desconocidos/riesgos de las brechas observables (sin
ADRs/capacidades/Work Items/pruebas/CI/arquitectura), y `executeAudit` los pliega en la
cobertura/limitaciones del `AuditRun`, que ahora lleva `projectState` (visible en el
reporte). Así una primera auditoría funciona en proyectos recién configurados.

**Aprendizaje clave 1 — "honesto, nunca limpio" es transversal.** Al plegar el baseline en
`executeAudit` (toda auditoría es consciente del estado), un proyecto sin pruebas/CI/ADRs
pasa de `completed` a `partial`. No fue un efecto colateral a esconder sino la aplicación
coherente del principio de WI-090: una cobertura incompleta no es un resultado limpio. Se
actualizó el test de WI-097 intencionalmente (proyecto desnudo → `partial`), dejándolo
documentado en el propio test.

**Aprendizaje clave 2 — determinístico vs interpretativo.** El baseline solo reporta
**ausencias reales** (brechas observables), nunca infiere. La lectura interpretativa de
riesgo (fragilidad, modernización) es del `audit-agent` y la skill
`legacy-modernization-assessment` (C1), que ingresan por C2. Mantener esa frontera evita
que el motor "adivine" riesgos.

**Aprendizaje clave 3 — extensión por campo opcional (otra vez).** `projectState?` en
`AuditRun` y el seed opcional `notEvaluated` en `runAudit` se añadieron de forma aditiva;
las corridas previas sin baseline siguen válidas. Patrón consistente con `source?` de C2.

**Frontera con el resto de INI-003:** C1 (skills) y C2 (ingesta) ya existen; C3 establece el
baseline determinístico y la consciencia de estado. El handoff que invoca al agente es
**AUD-AI-C5**; los analizadores multilenguaje, **AUD-AI-C4**.
