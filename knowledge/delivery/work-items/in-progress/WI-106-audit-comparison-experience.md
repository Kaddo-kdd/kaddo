---
type: feature
id: WI-106
title: Audit Comparison Experience
knowledge_level: K2
status: in-progress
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

_What did we learn? Update after completion._
