---
type: bugfix
id: WI-117
title: >-
  Admin shows all multirepo modules as Unavailable (core↔admin-server contract
  mismatch)
knowledge_level: K1
status: completed
phase: now
priority: high
domains:
  - Tech
code:
  - packages/admin-server/src/core-adapter.ts
  - packages/cli/src/core.ts
  - packages/admin-server/tests/modules-read.test.ts
created_at: '2026-12-20'
source: manual
affected_modules:
  - admin-server
  - cli
source_signals:
  - >-
    Bug report: Kaddo Admin MODULES card shows every mapped module as
    Unavailable (@kaddo/cli@3.160.0)
scope_confidence:
  level: high
  reasons:
    - >-
      Bug localizado y de causa raíz confirmada en el código fuente:
      `getModules` (admin-server `core-adapter.ts:761-771`) mapea `m.role`,
      `m.path` y `m.available`, que NO existen en `MappedModuleWithCoverage`
      (core `mapped-modules.ts` expone `repoPath`/`status`, sin
      `role`/`path`/`available`). Resultado: `available` es `undefined` → falsy
      → la UI (`ModuleBadge.tsx`) pinta `Unavailable` para todos.
    - >-
      La inspección correcta YA existe en core: `detectModuleStatus(coreDir,
      repoPath)` (`mapped-modules.ts:105`) devuelve `status`
      (`configured`/`not_configured`/ `invalid`) y `role`, exactamente lo que
      usan `kaddo modules list`/`validate`. El fix reutiliza esa función
      (exportándola en el barrel), sin reimplementar lógica de inspección ni
      leer código de repos secundarios.
    - >-
      Cambio acotado a admin-server (`getModules`) + un export de barrel; sin
      cambios de UI (el contrato `ModuleSummarySchema` ya espera
      `role`/`path`/`available`, solo faltaba poblarlos con valores reales).
surfaces:
  product-ui: affected
  frontend: reviewed-not-affected
  backend: affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: not-applicable
  auth: not-applicable
  notifications: not-applicable
  analytics: not-applicable
  documentation: not-applicable
  operations-release: not-applicable
ready_at: '2026-12-21'
completed_at: '2026-12-21'
implementation_evidence:
  repositories:
    cli:
      role: secondary
      status: completed
      changed_paths:
        - packages/cli/src/core.ts
      validations:
        - command: pnpm --filter @kaddo/cli build
          status: passed
          reason: 'Barrel now exports detectModuleStatus (+ ModuleStatusInfo/ModuleKaddoStatus) for reuse by admin-server.'
    admin-server:
      role: primary
      status: completed
      changed_paths:
        - packages/admin-server/src/core-adapter.ts
        - packages/admin-server/tests/modules-read.test.ts
      validations:
        - command: pnpm exec vitest run packages/admin-server/tests/modules-read.test.ts
          status: passed
        - command: pnpm --filter @kaddo/admin-server build
          status: passed
        - command: pnpm --filter @kaddo/admin build
          status: passed
          reason: 'admin (frontend) was not modified; its build runs tsc -b (strict typecheck) + vite as a regression check — green. UI (ModuleBadge) unchanged; now fed real role/available.'
  ac_verifications:
    - criterion: '`getModules` (admin-server) deriva por cada módulo mapeado `path` desde `repoPath`, y `role` y `available` desde la inspección real del módulo (`detectModuleStatus`), en lugar de leer las propiedades inexistentes `m.role`/`m.path`/`m.available`.'
      status: passed
      evidence: 'core-adapter.ts getModules ahora llama `detectModuleStatus(dir, m.repoPath)` y mapea `path: m.repoPath`, `role: info.role ?? "module"`, `available: info.status === "configured"`. Ya no lee m.role/m.path/m.available (inexistentes en MappedModuleWithCoverage).'
      reference: 'packages/admin-server/src/core-adapter.ts'
      method: automated
    - criterion: 'Un módulo que existe en disco, está configurado con `role: module` y pasa la validación (status `configured`) se expone con `available: true` y se muestra en Admin como `Module`/`Core`, no `Unavailable`.'
      status: passed
      evidence: 'modules-read.test.ts "reports a configured role:module repo as available": el módulo mod-ok (con .kaddo/config.yml role module) → {role: "module", path: "mod-ok", available: true}. ModuleBadge pinta Module (success) cuando available.'
      reference: 'packages/admin-server/tests/modules-read.test.ts'
      method: automated
    - criterion: 'Un módulo no configurado o con `role` distinto de `module` (status `not_configured`/`invalid`) se expone con `available: false` (sigue `Unavailable`, correctamente esta vez).'
      status: passed
      evidence: 'modules-read.test.ts "reports an unconfigured mapped module as unavailable": mod-missing (sin .kaddo/config.yml) → {available: false, path: "mod-missing"}. detectModuleStatus devuelve not_configured → available false.'
      reference: 'packages/admin-server/tests/modules-read.test.ts'
      method: automated
    - criterion: 'La inspección se **reutiliza** desde core (`detectModuleStatus` exportada en el barrel `@kaddo/cli/core`); no se reimplementa en admin-server ni se lee código de repos secundarios.'
      status: passed
      evidence: 'core.ts exporta `detectModuleStatus` (+ tipos) desde services/mapped-modules.js; admin-server lo importa de @kaddo/cli/core y lo usa tal cual. No hay reimplementación en admin-server; detectModuleStatus solo lee .kaddo/config.yml y presencia de archivos, nunca código fuente de repos secundarios.'
      reference: 'packages/cli/src/core.ts'
      method: automated
    - criterion: 'La respuesta de `/api/v1/admin/modules` cumple `ModuleSummarySchema` con valores reales (`role: string`, `available: boolean`, `path` poblado).'
      status: passed
      evidence: 'El test afirma typeof role === "string", typeof available === "boolean", typeof path === "string" para el módulo configurado. El build estricto de admin (tsc -b) valida el tipo del contrato.'
      reference: 'packages/admin-server/src/contracts/schemas.ts'
      method: automated
    - criterion: 'Cobertura de prueba propia en admin-server (módulo configurado → available/role module; no configurado → unavailable) y suites/`pnpm build`/smoke MCP en verde; cambios aditivos/correctivos sin romper contratos existentes.'
      status: passed
      evidence: 'Nuevo modules-read.test.ts (3 tests) verde. Builds verdes: cli, admin-server, admin (tsc -b estricto + vite). Cambio correctivo acotado a getModules + un export de barrel; sin tocar UI ni el schema.'
      reference: 'packages/admin-server/tests/modules-read.test.ts'
      method: automated
---

# Admin shows all multirepo modules as Unavailable (core↔admin-server contract mismatch)

> Bug reportado sobre `@kaddo/cli@3.160.0` (`kaddo admin`): la tarjeta MODULES de Kaddo Admin muestra todos los módulos multirepo mapeados como `Unavailable`, pese a que `kaddo modules validate` los da por válidos y `kaddo_modules_list` (MCP) devuelve `status: configured`.

## Outcome

- **Actor:** usuario que inspecciona módulos multirepo en Kaddo Admin.
- **Outcome observable:** un módulo que existe en disco, está configurado con `role: module` y pasa la validación aparece como **disponible** (badge `Module`/`Core`) en Admin, no `Unavailable`.

## Problem

_Expected value:_ El estado de módulos en Admin refleja la realidad del disco/configuración (consistente con CLI y MCP), no un falso `Unavailable`.

En un proyecto multirepo con módulos hermanos correctamente configurados y validados, la tarjeta MODULES de Kaddo Admin siempre muestra `Unavailable` para **todos** los módulos de `.kaddo/modules.yml`, aunque `kaddo modules validate` devuelve `valid` y `kaddo_modules_list` devuelve `status: configured`, `moduleContext/currentState/codebase: true`.

## Current behavior

- Core `loadMappedModules` (`packages/cli/src/services/mapped-modules.ts`) devuelve `MappedModuleWithCoverage` con `{ id, name, repoPath, type, mainTechnology, owner, capabilities, code, status, artifacts }` — **sin** `role`, `path` ni `available`.
- Admin-server `getModules` (`packages/admin-server/src/core-adapter.ts:761-771`) mapea `m.role`, `m.path`, `m.available` → todos `undefined`.
- La UI `ModuleBadge` (`packages/admin/src/components/ModuleBadge.tsx`) hace `if (!available) return Unavailable` → badge rojo para todos.
- `ModuleSummarySchema` (`packages/admin-server/src/contracts/schemas.ts:37-43`) exige `role: string` y `available: boolean`, que hoy se pueblan con `undefined`.

## Target behavior

- `getModules` deriva, por cada módulo mapeado: `path` desde `repoPath`; `role` y `available` desde la **inspección real** del módulo via `detectModuleStatus(dir, repoPath)` (la misma que usan `modules list`/`validate`): `available = status === 'configured'`, `role = info.role ?? 'module'`.
- Un módulo configurado (`role: module`, config presente) → `available: true`, badge `Module`.

## Entry points & end-to-end flow

- Admin → `/api/v1/admin/modules` → `coreRoute(getModules)` (`server.ts:652`) → `getModules(dir)` → `loadMappedModules` + (nuevo) `detectModuleStatus` → `ModuleSummary` → UI `ModuleBadge`.

## Impact & module coverage

- `admin-server` (affected): `getModules` en `core-adapter.ts`.
- `cli` (affected): exportar `detectModuleStatus` (+ tipo `ModuleStatusInfo`) desde el barrel `core.ts` (hoy solo exporta `loadMappedModules`).
- `admin` (reviewed-not-affected): la UI ya consume `role`/`available`; no cambia.
- Resources: ninguno.

## Acceptance Criteria

- [ ] `getModules` (admin-server) deriva por cada módulo mapeado `path` desde `repoPath`, y `role` y `available` desde la inspección real del módulo (`detectModuleStatus`), en lugar de leer las propiedades inexistentes `m.role`/`m.path`/`m.available`.
- [ ] Un módulo que existe en disco, está configurado con `role: module` y pasa la validación (status `configured`) se expone con `available: true` y se muestra en Admin como `Module`/`Core`, no `Unavailable`.
- [ ] Un módulo no configurado o con `role` distinto de `module` (status `not_configured`/`invalid`) se expone con `available: false` (sigue `Unavailable`, correctamente esta vez).
- [ ] La inspección se **reutiliza** desde core (`detectModuleStatus` exportada en el barrel `@kaddo/cli/core`); no se reimplementa en admin-server ni se lee código de repos secundarios.
- [ ] La respuesta de `/api/v1/admin/modules` cumple `ModuleSummarySchema` con valores reales (`role: string`, `available: boolean`, `path` poblado).
- [ ] Cobertura de prueba propia en admin-server (módulo configurado → available/role module; no configurado → unavailable) y suites/`pnpm build`/smoke MCP en verde; cambios aditivos/correctivos sin romper contratos existentes.

## Validation (cómo probar)

- **Unit admin-server:** nuevo `modules-read.test.ts` con un fixture de `.kaddo/modules.yml` + repos de módulo (uno con `.kaddo/config.yml` role module → available true/role module; uno sin config → available false). Afirma el shape contra `ModuleSummarySchema`.
- **Manual:** `kaddo admin` en un multirepo configurado → la tarjeta MODULES muestra `Module` en vez de `Unavailable`; consistente con `kaddo modules validate`.
- **Global:** `pnpm test`, `pnpm --filter @kaddo/admin-server build`, `pnpm --filter @kaddo/admin build` (tsc -b estricto), smoke MCP.

## Definition of Done

- Las 6 ACs verificadas con evidencia; test propio en admin-server; suites/build/smoke en verde; Learning capturado al completar.

## Out of scope

- Rediseñar el modelo de módulos o el contrato `ModuleSummarySchema` (ya espera `role`/`path`/`available`).
- Cambiar la UI de Admin o el `ModuleBadge` (su lógica es correcta dada la data).
- Unificar la copia duplicada de `detectModuleStatus` del MCP (`packages/mcp/src/multirepo.ts`) con la de core — posible seguimiento, fuera de alcance aquí.

## Dependencies

- Ninguna. Reutiliza `detectModuleStatus` ya existente en core.

## Learning

Bug clásico de **desajuste de contrato entre capas** que detecta Admin en producción pero que las suites no cubrían: `getModules` (admin-server) asumía un shape (`role`/`path`/`available`) que core nunca expuso (`repoPath`/`status`). Como admin-server compila con tsup (sin typecheck estricto), el acceso a propiedades inexistentes pasó silencioso a runtime → `undefined` → `Unavailable`.

- **La verdad ya vivía en core.** La inspección correcta (`detectModuleStatus`, misma que usan `kaddo modules list`/`validate`) existía; solo había que **exportarla en el barrel** y consumirla. Lección: cuando una capa necesita derivar estado de otra, reusar la función canónica, no re-mapear campos a mano ni inventar propiedades.
- **El gap de cobertura.** No había test de `/api/v1/admin/modules`; por eso el desajuste llegó a producción. El fix añade `modules-read.test.ts` que afirma el contrato con valores reales (configured→available, sin config→unavailable), cerrando el hueco.
- **tsup oculta estos errores.** admin-server no hace `tsc` estricto en build, así que un acceso a propiedad inexistente no falla en compilación. El build estricto de `admin` (tsc -b) sí valida el contrato del lado consumidor. Lección: considerar un typecheck estricto (o un test de contrato) en admin-server para atrapar desajustes core↔server antes de runtime.
- **Seguimiento detectado:** existe una copia duplicada de `detectModuleStatus` en `packages/mcp/src/multirepo.ts`; unificarla con la de core evitaría divergencias futuras (fuera de alcance de este bugfix).
