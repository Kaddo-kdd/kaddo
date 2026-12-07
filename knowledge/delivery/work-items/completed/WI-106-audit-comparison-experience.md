---
type: feature
id: WI-106
title: Audit Comparison Experience
knowledge_level: K2
status: completed
completed_at: 2026-12-07
phase: now
priority: medium
initiative: INI-002
domains:
  - Tech
  - Product Experience
code:
  - packages/admin/src/**
created_at: '2026-12-07'
source: initiative
source_id: AUD-ADMIN-C5
source_initiative: INI-002
affected_modules:
  - admin
source_signals:
  - EP-001 AC-8
  - EP-001 AC-9
dependencies:
  - AUD-ADMIN-C1
  - AUD-ADMIN-C2
  - WI-101
scope_confidence:
  level: high
  reasons:
    - >-
      Read-only sobre un contrato estable: GET /api/v1/admin/audit-comparison
      (compareAuditRuns) ya devuelve warnings y entries clasificadas; este WI es
      la UI de selección y presentación.
    - >-
      Bajo acoplamiento con INI-003: la comparación usa el motor de compare
      existente; es la última pieza read-only antes de aparcar C3/C7.
surfaces:
  product-ui: affected
  frontend: affected
  backend: reviewed-not-affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: affected
  auth: reviewed-not-affected
  notifications: not-applicable
  analytics: not-applicable
  documentation: reviewed-not-affected
  operations-release: not-applicable
ready_at: '2026-12-07'
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    admin:
      role: primary
      status: completed
      changed_paths:
        - packages/admin/src/lib/api.ts
        - packages/admin/src/lib/audit-presentation.ts
        - packages/admin/src/routes/AuditCompare.tsx
        - packages/admin/src/routes/Audits.tsx
        - packages/admin/src/App.tsx
        - packages/admin/tests/audit-explorer.test.ts
      validations:
        - command: npx vitest run packages/admin/tests/audit-explorer.test.ts
          status: passed
        - command: pnpm --filter @kaddo/admin build
          status: passed
        - command: pnpm test
          status: passed
        - command: GitHub Actions — CI + Audit analyzer isolation + Telemetry (commit 433cbd3)
          status: passed
  ac_verifications:
    - criterion: '**AC-01:** `api.ts` expone `getAuditComparison(before, after)` (GET /api/v1/admin/audit-comparison) tipado con `AuditComparison`/`AuditComparisonEntry`.'
      status: passed
      evidence: 'api.getAuditComparison(before, after) → GET /api/v1/admin/audit-comparison, tipado con AuditComparison/AuditComparisonEntry (new/persistent/resolved/unverifiable + before/after/changes/reason).'
      reference: 'packages/admin/src/lib/api.ts'
      method: manual
    - criterion: '**AC-02:** Una ruta `/audits/compare` permite seleccionar dos auditorías (antes/después) desde la lista; no compara hasta que ambas estén elegidas y sean distintas.'
      status: passed
      evidence: 'Ruta /audits/compare con dos selectores poblados por listAudits; la comparación solo se dispara (enabled) cuando before y after están elegidos y son distintos (se avisa si coinciden). Verificado en el navegador con AUD-001/AUD-002.'
      reference: 'packages/admin/src/routes/AuditCompare.tsx'
      method: manual
    - criterion: '**AC-03:** El resultado muestra las entradas agrupadas por clasificación (new / persistent / resolved / unverifiable) con sus conteos.'
      status: passed
      evidence: 'groupComparisonEntries agrupa por clasificación en orden fijo y comparisonCounts da los conteos; la vista muestra las secciones con sus totales. Tests de agrupación y conteo.'
      reference: 'packages/admin/src/routes/AuditCompare.tsx'
      method: manual
    - criterion: '**AC-04:** Las advertencias de comparabilidad (`warnings`) se muestran de forma visible junto al resultado.'
      status: passed
      evidence: 'comparison.data.warnings se muestra en un banner visible sobre el resultado.'
      reference: 'packages/admin/src/routes/AuditCompare.tsx'
      method: manual
    - criterion: '**AC-05:** Para un hallazgo persistente se muestran sus `changes`; para uno no verificable se muestra su `reason`.'
      status: passed
      evidence: 'EntryRow muestra entry.changes para persistentes y entry.reason para no verificables.'
      reference: 'packages/admin/src/routes/AuditCompare.tsx'
      method: manual
    - criterion: '**AC-06:** `unverifiable` se diferencia claramente y nunca se presenta como `resolved`; se conservan los límites de comparabilidad del motor.'
      status: passed
      evidence: 'unverifiable se mantiene distinto de resolved (color y etiqueta ''Not verifiable''); comparisonCounts los separa. Test de conteo con unverifiable distinto de resolved.'
      reference: 'packages/admin/src/lib/audit-presentation.ts'
      method: manual
    - criterion: '**AC-07:** La vista maneja estados de carga, error y vacío (sin diferencias o sin auditorías suficientes).'
      status: passed
      evidence: 'La vista maneja carga (Comparing…), error (Could not compare, verificado en el navegador) y vacío (No differences / At least two audits are needed).'
      reference: 'packages/admin/src/routes/AuditCompare.tsx'
      method: manual
    - criterion: '**AC-08:** La UI es de solo lectura: no ejecuta auditorías ni modifica artefactos; la comparación es accesible desde el explorador.'
      status: passed
      evidence: 'Solo lectura: únicamente GET; accesible desde el explorador vía el botón ''Compare…'' (Audits.tsx) y la ruta /audits/compare registrada antes de /audits/:id.'
      reference: 'packages/admin/src/routes/Audits.tsx'
      method: manual
    - criterion: '**AC-09:** Validación visual local (desktop + mobile) de los selectores y estados sin errores de consola de UI, y pruebas unitarias de la lógica de agrupación/etiquetas; el happy path se cubre en el E2E de CI.'
      status: passed
      evidence: 'Validación visual local de selectores (prerrelleno de los dos runs más recientes) y estado de error sin errores de UI (solo el 500 del backend Docker, documentado); pruebas unitarias de agrupación/conteo/exports (16 en verde). El happy path del resultado se cubre en el E2E de aislamiento de CI.'
      reference: 'packages/admin/tests/audit-explorer.test.ts'
      method: manual
    - criterion: '**AC-10:** `pnpm --filter @kaddo/admin build` sin errores y el gate raíz sin regresiones.'
      status: passed
      evidence: 'pnpm --filter @kaddo/admin build sin errores; gate raíz 2345 pruebas en verde; CI de la rama en verde (CI, Audit analyzer isolation, Telemetry) en el commit 433cbd3.'
      reference: 'packages/admin/tests/audit-explorer.test.ts'
      method: manual
---

# Audit Comparison Experience

> Materialized from Initiative INI-002, candidate AUD-ADMIN-C5.

## 1. Problema y valor

**Actor:** quien compara dos auditorías en Kaddo Admin para ver la evolución.

**Comportamiento actual:** el explorador (C2) lista ejecuciones y el detalle (C4)
muestra sus hallazgos, pero no hay forma de **comparar** dos auditorías. El motor y
el endpoint ya existen (WI-101 / WI-102: `compareAuditRuns`,
`GET /api/v1/admin/audit-comparison?before=&after=`).

**Comportamiento objetivo:** una vista de **comparación** donde se seleccionan dos
auditorías (antes/después) y se muestran las diferencias clasificadas por el motor:
**new** (nuevos), **persistent** (persistentes), **resolved** (resueltos) y
**unverifiable** (no verificables), con las **advertencias de comparabilidad**
(`warnings`) visibles y, por entrada, los cambios (`changes`) o el motivo
(`reason`). Es de **solo lectura**: no ejecuta ni modifica nada.

**Valor (EP-001 AC-8):** visualizar la evolución de hallazgos entre ejecuciones
(persistentes/nuevos/resueltos), conservando las limitaciones de comparabilidad del
motor.

**Completitud observable:** se eligen dos runs → la vista muestra los conteos y las
entradas por clasificación, con las advertencias arriba; un hallazgo resuelto solo
aparece como tal según el motor (cobertura equivalente); los no verificables se
muestran con su motivo. El happy path con datos se valida en el E2E de CI.

## 2. Alcance

- **Cliente API:** `getAuditComparison(before, after)` →
  `GET /api/v1/admin/audit-comparison?before=&after=`; tipos para
  `AuditComparison` (`beforeId`, `afterId`, `warnings`, `entries`) y
  `AuditComparisonEntry` (`id`, `classification`, `before?`, `after?`, `changes?`,
  `reason?`).
- **Selección:** dos selectores (antes/después) poblados con `listAudits`; no se
  compara hasta elegir ambos y que sean distintos.
- **Resultado:** las **advertencias de comparabilidad** visibles arriba; entradas
  agrupadas por clasificación (new / persistent / resolved / unverifiable) con
  conteos; por entrada, severidad/título del hallazgo y sus `changes` (persistent)
  o `reason` (unverifiable).
- **Diferenciación honesta:** `unverifiable` se marca claramente como "no
  verificable", nunca como resuelto; se conservan los límites del motor.
- **Estados:** carga, error, y vacío (sin diferencias / sin auditorías
  suficientes).
- **Solo lectura:** la UI no ejecuta auditorías ni modifica artefactos.
- **Punto de entrada:** ruta `/audits/compare` accesible desde el explorador.
- Lógica de presentación (agrupación/conteos/etiquetas) pura y unit-testeada.
- Validación visual local de controles/estados; happy path en el E2E de CI.

## 3. Fuera de alcance

- Cambios en el motor de comparación o sus clasificaciones (ya en WI-101/Core).
- Ejecutar auditorías (AUD-ADMIN-C3) y remediación/vínculo (AUD-ADMIN-C6, hecho).
- Seguimiento consultivo avanzado entre ejecuciones (parte de INI-003 · Continuous
  Assessment).

## 4. Acceptance Criteria

- [ ] **AC-01:** `api.ts` expone `getAuditComparison(before, after)` (GET /api/v1/admin/audit-comparison) tipado con `AuditComparison`/`AuditComparisonEntry`.
- [ ] **AC-02:** Una ruta `/audits/compare` permite seleccionar dos auditorías (antes/después) desde la lista; no compara hasta que ambas estén elegidas y sean distintas.
- [ ] **AC-03:** El resultado muestra las entradas agrupadas por clasificación (new / persistent / resolved / unverifiable) con sus conteos.
- [ ] **AC-04:** Las advertencias de comparabilidad (`warnings`) se muestran de forma visible junto al resultado.
- [ ] **AC-05:** Para un hallazgo persistente se muestran sus `changes`; para uno no verificable se muestra su `reason`.
- [ ] **AC-06:** `unverifiable` se diferencia claramente y nunca se presenta como `resolved`; se conservan los límites de comparabilidad del motor.
- [ ] **AC-07:** La vista maneja estados de carga, error y vacío (sin diferencias o sin auditorías suficientes).
- [ ] **AC-08:** La UI es de solo lectura: no ejecuta auditorías ni modifica artefactos; la comparación es accesible desde el explorador.
- [ ] **AC-09:** Validación visual local (desktop + mobile) de los selectores y estados sin errores de consola de UI, y pruebas unitarias de la lógica de agrupación/etiquetas; el happy path se cubre en el E2E de CI.
- [ ] **AC-10:** `pnpm --filter @kaddo/admin build` sin errores y el gate raíz sin regresiones.

## 5. Validación

- Preview local de Admin: `/audits/compare` con los selectores y el estado de error
  del endpoint (Docker); captura desktop + mobile.
- Pruebas unitarias de la lógica de comparación/presentación en verde.
- `pnpm --filter @kaddo/admin build` y `pnpm test` sin regresiones.
- CI de la rama en verde, incluido el E2E de aislamiento (happy path de comparación).

## 6. Definición de Done

- `getAuditComparison` tipado; ruta `/audits/compare` con selección, advertencias,
  entradas agrupadas y estados; entrada desde el explorador; lógica pura
  unit-testeada.
- Las 10 ACs verificadas (visual donde no depende de Docker; happy path en CI).
- Build de admin y gate raíz en verde.
- Cambios presentados con evidencia visual para aprobación humana antes de commit
  (regla de INI-002).

## 7. Preguntas abiertas

- ¿La comparación es una ruta aparte (`/audits/compare`) o un modo del explorador?
  Propuesta: ruta aparte accesible desde el explorador, para no cargar el listado.
- ¿Se ofrecen por defecto las dos últimas auditorías? Propuesta: sí, prerrellenar
  las dos más recientes y permitir cambiarlas.

## 8. Dependencias

- **AUD-ADMIN-C1 / WI-102** (completado): `GET /audit-comparison`.
- **AUD-ADMIN-C2 / WI-103** (completado): el explorador y `listAudits` para los
  selectores.
- **WI-101** (completado, INI-001): el motor `compareAuditRuns` y sus
  clasificaciones/advertencias.

## 9. Learning

Última pieza read-only de INI-002: la comparación de dos auditorías, sobre el motor `compareAuditRuns` ya
existente (WI-101).

### UI delgada sobre un contrato que ya clasifica
El motor devuelve `{ warnings, entries }` con cada entrada ya clasificada (new / persistent / resolved /
unverifiable). La UI no reclasifica nada: agrupa, cuenta y etiqueta. `unverifiable` se mantiene **distinto** de
`resolved` (color y etiqueta "Not verifiable"), respetando que el motor no puede afirmar una resolución sin
cobertura equivalente — la misma honestidad del contrato, trasladada a pantalla. Las `warnings` de
comparabilidad se muestran arriba, no se ocultan.

### Mejor validación local que las piezas anteriores
A diferencia de C4/C6, los **selectores** de esta vista se pueblan con `listAudits`, que no depende de Docker.
Por eso se validó localmente el flujo real de selección (prerrelleno de las dos auditorías más recientes,
cambio de selección, exclusión de comparar una consigo misma) además del estado de error. Solo el **resultado**
de la comparación depende del descubrimiento aislado con Docker (como el resto del detalle), y se cubre en el
E2E de CI.

### Ruteo estático antes que dinámico
`/audits/compare` se registró **antes** de `/audits/$auditId` para que TanStack lo resuelva como ruta estática
y "compare" no caiga en el parámetro de detalle.

### Cierre de fase de INI-002
Con C5 quedan completas las piezas de bajo acoplamiento (C1, C2, C4, C5, C6). C3 (ejecución) y C7 (E2E/finale)
se aparcan a favor del motor consultivo (INI-003 · AUD-AI-C5 handoff y AUD-AI-C9 validación end-to-end), según
la re-secuenciación registrada. El siguiente paso del plan es mergear el PR y arrancar INI-003 (C1→C2→C3).
