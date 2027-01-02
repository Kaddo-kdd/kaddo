---
type: feature
id: WI-130
title: Audit Execution Experience
knowledge_level: K3
status: draft
phase: now
initiative: INI-002
domains:
  - admin
  - admin-server
code:
  - packages/admin/src/routes/Audits.tsx
  - packages/admin/src/routes/AuditDetail.tsx
  - packages/admin/src/components/
  - packages/admin/src/lib/audit-presentation.ts
  - packages/admin-server/src/audit-adapter.ts
  - packages/admin-server/src/server.ts
created_at: '2027-01-02'
source: initiative
source_id: AUD-ADMIN-C3
source_initiative: INI-002
affected_modules:
  - admin
  - admin-server
source_signals:
  - EP-001 AC-1
  - EP-001 AC-3
  - EP-001 AC-9
  - EP-001 AC-10
dependencies:
  - AUD-ADMIN-C1
  - AUD-ADMIN-C2
  - AUD-ADMIN-C10
---

# Audit Execution Experience

> Materialized from Initiative INI-002, candidate AUD-ADMIN-C3.

## Outcome

- **Actor:** usuario de Kaddo Admin (mantenedor / líder técnico) que quiere auditar un proyecto.
- **Comportamiento actual:** Admin solo permite **ver** auditorías ya ejecutadas (`Audits.tsx`,
  `AuditDetail.tsx`, `AuditCompare.tsx`). Para **lanzar** una auditoría hay que salir a la terminal y
  usar el CLI manualmente. La ruta `POST /api/v1/admin/audits/run` y el adaptador `runAuditAdmin` ya
  existen, pero ningún componente de Admin los consume.
- **Comportamiento objetivo:** desde Admin, el usuario selecciona el alcance (módulos / rutas), lanza
  la auditoría, ve su progreso y estado, y al terminar aterriza en el resultado — sin tocar el CLI.
- **Completitud observable:** una auditoría iniciada desde Admin sobre un proyecto Node, Python o Rust
  termina y su detalle queda visible en Admin, con los estados de error y recuperación cubiertos.

## Problem

_Expected value:_ Ejecutar auditorías deterministas (Node / Python / Rust) desde Admin sin usar
manualmente el CLI.

Hoy el motor de auditoría determinista (Core) y su sandbox aislado ya existen y se exponen por
Admin Server, pero la experiencia de **ejecución** no está cerrada por dos brechas confirmadas en
código:

1. **No hay UI de ejecución.** Existe UI de *visualización* (listado, detalle, comparación,
   remediación), pero ningún disparador para **iniciar** una auditoría ni para seguir su progreso
   (búsqueda de `audits/run` / `runAudit` en `packages/admin/src` → sin resultados).
2. **El adaptador solo admite package managers Node.** `runAuditAdmin`
   (`packages/admin-server/src/audit-adapter.ts:150`) rechaza **incondicionalmente** cualquier PM que
   no sea `npm/pnpm/yarn/bun` con `AuditExecutionError('INVALID_INPUT', 'Unsupported package manager
   for audit.')`. En cambio Core (`packages/cli/src/core/audit-execution.ts:44`) solo aplica ese guard
   `if (hasNode && …)`, de modo que un proyecto Python/Rust sin Node sí corre por CLI. El adaptador de
   Admin es más estricto que Core y bloquea esos ecosistemas pese a que `selectAnalyzers` ya soporta
   Ruff (Python) y cargo-audit (Rust).

## Current behavior → Target behavior

| Aspecto | Actual | Objetivo |
|---|---|---|
| Lanzar auditoría | Solo por CLI (`kaddo audit …`) | Desde Admin, con selección de alcance |
| Progreso / estado | No visible en Admin | Estados explícitos (en curso, ok, error) + recuperación |
| Ecosistemas | Adaptador solo Node | Node, Python y Rust (paridad con Core determinista) |
| Resultado | Solo visualizable si ya existe | Al terminar, el detalle queda accesible en Admin |

## Journey (end-to-end)

1. **Entry point:** sección Audit de Admin → acción "Ejecutar auditoría".
2. **Interacción:** el usuario elige alcance (módulos / rutas) y confirma.
3. **Service/API:** Admin llama `POST /api/v1/admin/audits/run` → `runAuditAdmin` → ejecución de Core
   en el sandbox aislado existente.
4. **State change:** se crea/actualiza el registro de ejecución (SQLite storage) con su estado.
5. **Response:** Admin refleja progreso y transición de estado (en curso → completada / error).
6. **Final outcome:** al completar, el usuario navega al detalle de la auditoría recién ejecutada.

## Surface review

- **Product/UI:** afectado — nueva experiencia de ejecución (selección de alcance, lanzar, estado).
- **Frontend (admin):** afectado — `Audits.tsx` / `AuditDetail.tsx` + componente(s) de ejecución.
- **Backend (admin-server):** afectado — `runAuditAdmin` (quitar el bloqueo no-Node, delegar el guard
  a la lógica de Core) y, si hace falta, contrato de la ruta `audits/run`.
- **Core (cli):** revisado, no modificado — se **reutiliza** `selectAnalyzers` / ejecución /
  sandbox; este WI no cambia la lógica determinista de Core.
- **Database:** revisado — registro de ejecución en el storage SQLite existente (sin nuevo esquema
  salvo que el progreso lo exija; ver Open questions).
- **Auth/robustez:** afectado — manejo explícito de errores, estados, recuperación y confirmaciones,
  **conservando las garantías de aislamiento del sandbox**.
- **Docs:** afectado — documentar el flujo de ejecución desde Admin.
- **No aplica:** feature flags, notificaciones, analytics, i18n de contenido.

## Acceptance Criteria

- [ ] **AC-01 (UI ejecución):** desde la sección Audit de Admin el usuario puede seleccionar alcance
  (módulos / rutas), iniciar una auditoría y ver su estado (en curso / completada / error) sin usar
  el CLI.
- [ ] **AC-02 (paridad de ecosistemas):** `runAuditAdmin` ejecuta auditorías en proyectos **Node,
  Python y Rust**; el bloqueo incondicional de PM no-Node en `audit-adapter.ts` se elimina y el guard
  queda alineado con el de Core (`audit-execution.ts`), sin romper el caso Node.
- [ ] **AC-03 (aislamiento preservado):** la ejecución desde Admin usa el mismo sandbox aislado; las
  garantías de aislamiento existentes se mantienen (verificado por los tests de sandbox/aislamiento).
- [ ] **AC-04 (errores y recuperación):** un fallo de ejecución (p. ej. analizador ausente, PM no
  soportado real, timeout) produce un estado de error claro en Admin y no deja la ejecución colgada;
  el usuario puede reintentar.
- [ ] **AC-05 (end-to-end):** una auditoría lanzada desde Admin sobre un proyecto de cada ecosistema
  (Node / Python / Rust) termina y su detalle queda visible en Admin — validado contra un proyecto
  real (estilo WI-116).

## Out of scope

- **Handoff AI-assisted desde Admin** (selección consultiva asistida por IA): es territorio CLI/MCP,
  candidato **AUD-AI-C5** — no forma parte de este WI.
- Cambios en la **lógica determinista de Core** más allá de alinear el guard de PM (Core ya soporta
  los tres ecosistemas).
- Nuevos analizadores o ecosistemas fuera de Node/Python/Rust.
- Baseline ecosystem-aware (eso es **AUD-ADMIN-C10 → WI-134**, dependencia).

## Validation

- **Unit (admin-server):** tests de `runAuditAdmin` para Node/Python/Rust (ok) y para PM realmente no
  soportado (error `INVALID_INPUT`), más el guard alineado con Core.
- **Unit/componente (admin):** tests del flujo de ejecución (selección de alcance, lanzar, render de
  estados en curso/ok/error, recuperación).
- **Aislamiento:** suite de sandbox/aislamiento verde, demostrando que la ejecución desde Admin no
  relaja las garantías.
- **End-to-end (AC-05):** ejecutar una auditoría desde Admin contra un proyecto real por ecosistema y
  confirmar que aterriza en el detalle (reusar el enfoque de validación real de WI-116).

## Definition of Done

- Las 5 ACs cumplidas y verificadas; suite de admin + admin-server verde; sin regresión en los tests
  de aislamiento; documentación del flujo de ejecución actualizada; evidencia recogida (`kaddo verify
  WI-130`).

## Scope confidence

**Media-alta.** El backend de ejecución (ruta + adaptador + sandbox) y el motor de Core ya existen y
las dos brechas están localizadas en código con línea exacta, lo que acota bien el trabajo. La
incertidumbre está en el alcance de la **UI de progreso** (¿polling simple sobre el estado del
registro, o streaming?) y en si el storage actual basta para reflejar "en curso".

## Scope unknowns / Open questions

- ¿El progreso se refleja por **polling** del estado del registro existente, o se requiere streaming
  (SSE/websocket)? Preferencia por lo más simple que cumpla AC-01/AC-04.
- ¿El storage SQLite ya persiste un estado "en curso" o hay que añadirlo?
- ¿La selección de alcance reutiliza el selector de módulos ya presente en Admin, o necesita uno
  nuevo?
- Dependencia **AUD-ADMIN-C10 / WI-134** (baseline ecosystem-aware) está pendiente: confirmar si WI-130
  puede entregar la ejecución Node/Python/Rust sin bloquearse por C10, o si C10 debe ir antes.

## Dependencies

- **AUD-ADMIN-C1 → WI-102** (Audit API Contracts & Core Integration) — entregado.
- **AUD-ADMIN-C2 → WI-103** (Audit Explorer & Navigation) — entregado.
- **AUD-ADMIN-C10 → WI-134** (Ecosystem-Aware Baseline, Core) — **pendiente** (draft hermano de esta
  misma iniciativa).

## Learning

_What did we learn? Update after completion._
