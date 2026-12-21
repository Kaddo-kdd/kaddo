---
type: feature
id: WI-118
title: Admin module detail view — context & architecture
knowledge_level: K2
status: completed
phase: now
priority: medium
domains:
  - Tech
code:
  - packages/admin-server/src/core-adapter.ts
  - packages/admin-server/src/server.ts
  - packages/admin-server/src/contracts/schemas.ts
  - packages/cli/src/core.ts
  - packages/admin/src/routes/ModuleDetail.tsx
  - packages/admin/src/routes/Overview.tsx
  - packages/admin-server/tests/module-detail-read.test.ts
created_at: '2026-12-21'
source: manual
affected_modules:
  - admin-server
  - admin
  - cli
source_signals:
  - >-
    Feedback de usuario (multirepo real oferti): la tarjeta MODULES solo muestra
    que el módulo está mapeado (badge Module); se quiere ver el detalle —
    contexto y arquitectura de cada módulo.
scope_confidence:
  level: medium
  reasons:
    - >-
      Los datos ya existen y hay lectores en core: campos estructurados en
      `MappedModuleWithCoverage` (`mainTechnology`, `capabilities`, `code`,
      `artifacts`), estado real vía `detectModuleStatus`, y el CONTENIDO de los
      docs de contexto/arquitectura vía `readModuleContext` (module-context.md,
      rutas nueva y legacy). El MCP `getModuleContextTool` ya compone esto mismo
      (incl. current-state.md y codebase.md con `includeTech`), así que hay un
      patrón de referencia directo.
    - >-
      El backend hoy solo expone `getModules` (id/role/path/available). El
      trabajo es aditivo: un endpoint de detalle nuevo + un
      `ModuleDetailSchema`, sin tocar el contrato existente de la lista (que
      acaba de arreglarse en WI-117).
    - >-
      Incertidumbre media en la UI: hoy los módulos son una tarjeta estática en
      `Overview.tsx` sin vista de detalle; hay que añadir navegación + una ruta
      de detalle. Existe patrón de lista→detalle en Admin (p. ej. Audits) a
      seguir, pero el componente de detalle de módulo es nuevo.
    - >-
      Boundary de seguridad a respetar: exponer solo los docs de `knowledge/`
      del módulo (contexto/arquitectura), nunca volcar código fuente de los
      repos secundarios. El admin-server ya redacta secretos en otras lecturas.
surfaces:
  product-ui: affected
  frontend: affected
  backend: affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: affected
  auth: reviewed-not-affected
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
        - packages/cli/src/services/mapped-modules.ts
        - packages/cli/src/core.ts
      validations:
        - command: pnpm --filter @kaddo/cli build
          status: passed
          reason: 'Nuevos lectores readModuleCurrentState/readModuleCodebase/moduleContextRelPath + export en el barrel para reuso por admin-server.'
    admin-server:
      role: primary
      status: completed
      changed_paths:
        - packages/admin-server/src/core-adapter.ts
        - packages/admin-server/src/server.ts
        - packages/admin-server/src/contracts/schemas.ts
        - packages/admin-server/tests/module-detail-read.test.ts
      validations:
        - command: pnpm exec vitest run packages/admin-server/tests/module-detail-read.test.ts
          status: passed
          reason: '4/4: configurado con docs → campos+contenido; sin config → null+warning; id inexistente → 404; requiere sesión.'
        - command: pnpm exec vitest run packages/admin-server
          status: passed
          reason: '102 passed | 6 skipped — sin regresiones.'
        - command: pnpm --filter @kaddo/admin-server build
          status: passed
    admin:
      role: primary
      status: completed
      changed_paths:
        - packages/admin/src/routes/ModuleDetail.tsx
        - packages/admin/src/routes/Overview.tsx
        - packages/admin/src/App.tsx
        - packages/admin/src/lib/api.ts
      validations:
        - command: pnpm --filter @kaddo/admin build
          status: passed
          reason: 'tsc -b estricto + vite en verde: valida el contrato ModuleDetailView contra el backend y la nueva ruta /modules/$id.'
  ac_verifications:
    - criterion: '`GET /api/v1/admin/modules/:id` devuelve un `ModuleDetail` con los campos estructurados (`id`, `name`, `repoPath`, `role`, `available`, `status`, `mainTechnology`, `capabilities`, `code`, cobertura de artefactos) de un módulo mapeado, reutilizando `loadMappedModules` + `detectModuleStatus` de core; responde 404 si el `:id` no existe en `.kaddo/modules.yml`.'
      status: passed
      evidence: 'getModuleDetail (core-adapter.ts) compone el ModuleDetail desde loadMappedModules + detectModuleStatus + presentArtifacts; la ruta en server.ts devuelve 404 MODULE_NOT_FOUND si getModuleDetail es null. Test "returns structured fields..." afirma los campos; test "returns 404 for an unknown module id".'
      reference: 'packages/admin-server/src/core-adapter.ts'
      method: automated
    - criterion: 'El detalle incluye el **contenido de contexto y arquitectura**: `module-context.md` (vía `readModuleContext`), `current-state.md` y `codebase.md`, cada uno con su `path` y su contenido (o `null` si no existe), reutilizando los lectores de core.'
      status: passed
      evidence: 'context.{moduleContext,currentState,codebase} con {path, content}. Test afirma el contenido de los 3 docs para el módulo configurado y content null para el no configurado. Lectores reusados: readModuleContext/readModuleCurrentState/readModuleCodebase.'
      reference: 'packages/admin-server/tests/module-detail-read.test.ts'
      method: automated
    - criterion: 'La respuesta incluye `warnings[]` consistentes con `detectModuleStatus` (p. ej. no configurado, placeholder sin rellenar) y nunca expone código fuente de los repos secundarios — solo los docs de `knowledge/`.'
      status: passed
      evidence: 'warnings se poblan desde detectModuleStatus (+ placeholder en module-context). Test "null doc content + a warning for an unconfigured module" afirma warnings.length > 0. Solo se leen docs de knowledge/ (readModule* helpers), nunca código fuente.'
      reference: 'packages/admin-server/src/core-adapter.ts'
      method: automated
    - criterion: 'En Admin, cada módulo de la tarjeta MODULES es navegable a una **vista de detalle** (`/modules/:id`) que muestra encabezado (nombre, `repoPath`, badge de disponibilidad, `mainTechnology`), capacidades, paths de código, cobertura de artefactos, y los docs de contexto + arquitectura renderizados como markdown.'
      status: passed
      evidence: 'Overview.tsx: cada fila de módulo navega a /modules/$id (role=link, onClick/onKeyDown). ModuleDetail.tsx renderiza encabezado+badge, Meta grid (repoPath, mainTechnology, status, capabilities, code, artifacts) y las 3 secciones de docs con MarkdownRenderer. Ruta registrada en App.tsx. admin build (tsc -b estricto) en verde.'
      reference: 'packages/admin/src/routes/ModuleDetail.tsx'
      method: manual
    - criterion: 'Un módulo sin esos docs o no configurado muestra un **estado vacío claro** (mensaje + next step) sin romper la vista; un `:id` inexistente muestra un error manejado.'
      status: passed
      evidence: 'DocSection muestra "Not available — this document has not been generated..." cuando content es null; warnings (incl. next step de detectModuleStatus, p. ej. "Run kaddo init...") se muestran en banner. Un 404 se captura en el errorComponent/estado error de la vista. Test del backend cubre el no-configurado (content null + warning) y el 404.'
      reference: 'packages/admin/src/routes/ModuleDetail.tsx'
      method: manual
    - criterion: 'La respuesta cumple un `ModuleDetailSchema` nuevo (sin romper el contrato de lista de WI-117); cobertura de prueba en admin-server (módulo configurado con docs → campos+contenido; módulo sin docs → vacíos/warnings; id inexistente → 404) y builds (cli, admin-server, admin tsc -b estricto) en verde.'
      status: passed
      evidence: 'Nuevo ModuleDetailSchema + type ModuleDetail; getModules/ModuleSummary (WI-117) intactos. module-detail-read.test.ts (4 tests) verde + suite admin-server 102 passed. Builds cli/admin-server/admin verdes.'
      reference: 'packages/admin-server/src/contracts/schemas.ts'
      method: automated
---

# Admin module detail view — context & architecture

> En un multirepo real (oferti: `oferti_scraping`, `oferti_web`), la tarjeta MODULES de Kaddo Admin ya muestra correctamente el estado (`Module`, tras WI-117), pero solo eso: no se puede ver **el detalle de cada módulo — su contexto y arquitectura**.

## Outcome

- **Actor:** usuario que explora los módulos de un proyecto multirepo en Kaddo Admin.
- **Outcome observable:** desde la tarjeta MODULES puede **abrir un módulo** y ver su detalle: tecnología principal, capacidades, código mapeado, cobertura de artefactos, y el **contexto + arquitectura** del módulo (los docs de `knowledge/tech`), renderizados.

## Problem

_Expected value:_ Entender un módulo sin salir de Admin ni abrir el repo: qué hace, con qué stack, qué arquitectura/estado tiene.

Hoy Admin lista los módulos mapeados con un badge de disponibilidad, pero no expone nada del contenido del módulo. Para ver su contexto/arquitectura hay que ir al repo (`knowledge/tech/module/module-context.md`, `current-state.md`, `codebase.md`) o usar la CLI/MCP. La información ya está disponible en core pero la UI no la muestra.

## Current behavior

- `getModules` (admin-server `core-adapter.ts`) devuelve por módulo solo `{ id, role, path, available }`.
- La UI (`Overview.tsx` + `ModuleBadge.tsx`) muestra una tarjeta estática, sin navegación a detalle.
- El contenido de contexto/arquitectura (`readModuleContext`, y current-state/codebase vía lectura de archivos) no se expone por HTTP.

## Target behavior

- Un **endpoint de detalle** `GET /api/v1/admin/modules/:id` devuelve un `ModuleDetail` con:
  - Campos estructurados: `id`, `name`, `repoPath`, `role`, `available`, `status` (`configured`/`not_configured`/`invalid`), `mainTechnology`, `capabilities[]`, `code[]`, cobertura de artefactos (`presentArtifacts`).
  - Contexto/arquitectura (contenido markdown): `module-context.md` (vía `readModuleContext`), `current-state.md`, `codebase.md`; cada uno puede ser `null` si no existe, con su path.
  - `warnings[]` (p. ej. placeholder sin rellenar, módulo no configurado) consistentes con `detectModuleStatus`.
  - 404 si el `:id` no existe en `.kaddo/modules.yml`.
- Una **vista de detalle** en Admin: al hacer click en un módulo de la tarjeta MODULES se navega a `/modules/:id` y se muestra el encabezado (nombre, `repoPath`, badge, `mainTechnology`), chips de capacidades, paths de código, cobertura de artefactos, y los docs de **contexto + arquitectura** renderizados como markdown.
- Estado vacío claro para módulos sin esos docs o no configurados (mensaje + next step, p. ej. "genera `module-context.md`" / `kaddo init`), sin romper la vista.

## Entry points & end-to-end flow

- UI: tarjeta MODULES (`Overview.tsx`) → navegación a ruta `/modules/:id` (`ModuleDetail.tsx`) → fetch `GET /api/v1/admin/modules/:id`.
- Server: `server.ts` registra la ruta → `getModuleDetail(dir, id)` en `core-adapter.ts`.
- Core: `getModuleDetail` reutiliza `loadMappedModules` (buscar por id), `detectModuleStatus`, `readModuleContext`, lectores de `current-state.md`/`codebase.md` (exponer un `readModuleDoc`/equivalente desde el barrel `@kaddo/cli/core`), y `presentArtifacts`.

## Impact & module coverage

- `admin-server` (affected): nuevo `getModuleDetail` + ruta `/modules/:id` + `ModuleDetailSchema`.
- `admin` (affected): nueva ruta/vista `ModuleDetail.tsx` + navegación desde `Overview.tsx`; `ModuleBadge` se reutiliza.
- `cli` (affected): exportar en el barrel `@kaddo/cli/core` los lectores que falten (`readModuleContext` ya existe en el servicio; añadir lectura de current-state/codebase y `presentArtifacts` si no están expuestos).
- Resources: ninguno.

## Acceptance Criteria

- [ ] `GET /api/v1/admin/modules/:id` devuelve un `ModuleDetail` con los campos estructurados (`id`, `name`, `repoPath`, `role`, `available`, `status`, `mainTechnology`, `capabilities`, `code`, cobertura de artefactos) de un módulo mapeado, reutilizando `loadMappedModules` + `detectModuleStatus` de core; responde 404 si el `:id` no existe en `.kaddo/modules.yml`.
- [ ] El detalle incluye el **contenido de contexto y arquitectura**: `module-context.md` (vía `readModuleContext`), `current-state.md` y `codebase.md`, cada uno con su `path` y su contenido (o `null` si no existe), reutilizando los lectores de core.
- [ ] La respuesta incluye `warnings[]` consistentes con `detectModuleStatus` (p. ej. no configurado, placeholder sin rellenar) y nunca expone código fuente de los repos secundarios — solo los docs de `knowledge/`.
- [ ] En Admin, cada módulo de la tarjeta MODULES es navegable a una **vista de detalle** (`/modules/:id`) que muestra encabezado (nombre, `repoPath`, badge de disponibilidad, `mainTechnology`), capacidades, paths de código, cobertura de artefactos, y los docs de contexto + arquitectura renderizados como markdown.
- [ ] Un módulo sin esos docs o no configurado muestra un **estado vacío claro** (mensaje + next step) sin romper la vista; un `:id` inexistente muestra un error manejado.
- [ ] La respuesta cumple un `ModuleDetailSchema` nuevo (sin romper el contrato de lista de WI-117); cobertura de prueba en admin-server (módulo configurado con docs → campos+contenido; módulo sin docs → vacíos/warnings; id inexistente → 404) y builds (cli, admin-server, admin tsc -b estricto) en verde.

## Validation (cómo probar)

- **Unit admin-server:** nuevo `module-detail-read.test.ts` con fixture multirepo: un módulo con `.kaddo/config.yml` role module + `knowledge/tech/module/module-context.md` (y current-state/codebase) → detalle con campos y contenido; un módulo sin docs → contenido `null` + warnings; `:id` inexistente → 404. Afirma el shape contra `ModuleDetailSchema`.
- **Manual (multirepo oferti):** `kaddo admin` → tarjeta MODULES → click en `oferti_scraping`/`oferti_web` → se ve tech, capabilities, code, artefactos y el contexto/arquitectura renderizados.
- **Global:** `pnpm test`, `pnpm --filter @kaddo/admin-server build`, `pnpm --filter @kaddo/admin build` (tsc -b estricto), smoke MCP.

## Definition of Done

- Las 6 ACs verificadas con evidencia; endpoint de detalle + vista de detalle funcionando; tests propios en admin-server; suites/builds en verde; Learning capturado al completar.

## Out of scope

- **Editar** el contenido de los módulos desde Admin (solo lectura).
- **Generar** los docs de contexto/arquitectura (eso es trabajo de la CLI/skills del módulo).
- Diagramas interactivos de arquitectura o grafo cross-repo (posible seguimiento).
- Mostrar código fuente de los repos secundarios (boundary de seguridad).
- Unificar la copia duplicada de `detectModuleStatus` entre core y `packages/mcp/src/multirepo.ts` (seguimiento abierto desde WI-117).

## Resolved decisions

- **Docs a mostrar:** la vista muestra los **3 docs completos** — `module-context.md` (contexto/arquitectura, expandido por defecto) y `current-state.md` + `codebase.md` en **secciones colapsables** (expandidas bajo demanda). El endpoint devuelve el contenido completo de los tres (no solo resúmenes); el colapso es decisión de UI.
- **Navegación:** **ruta dedicada `/modules/:id`** (no panel inline), siguiendo el patrón lista→detalle de Audits en Admin. La tarjeta MODULES de `Overview.tsx` enlaza a cada módulo.

## Dependencies

- Ninguna bloqueante. Construye sobre el contrato de módulos arreglado en [[WI-117]] y reutiliza `readModuleContext`/`detectModuleStatus`/`presentArtifacts` de core.

## Learning

La data de contexto/arquitectura de los módulos **ya existía en core** (`readModuleContext`, lectores de `knowledge/tech`, `presentArtifacts`, `detectModuleStatus`); el trabajo fue **exponerla**, no generarla. Patrón que se repite desde [[WI-117]]: cuando Admin necesita algo de un módulo, la verdad vive en los servicios de core y basta exportarla por el barrel `@kaddo/cli/core` + componerla en `core-adapter`, sin reimplementar.

- **Aditivo y de bajo riesgo:** endpoint de detalle nuevo + `ModuleDetailSchema` nuevo, sin tocar el contrato de lista (WI-117). El patrón lista→detalle de Audits (ruta `/x/$id`, `useParams`, `fetchApi`, `MarkdownRenderer`) se reusó tal cual para `/modules/$id`.
- **Gotcha de separador en Windows:** construir un path de display con `join` produce backslashes y rompe aserciones/URLs; para paths que viajan por HTTP o se muestran, usar siempre `/` literal (lo arreglé en `moduleContextRelPath`). El build de admin-server (tsup, sin typecheck estricto) no lo habría atrapado; lo atrapó el test.
- **tsc -b estricto de admin como red de contrato:** valida el tipo `ModuleDetailView` del frontend contra lo que arma el backend; es la verificación que cubre el lado consumidor cuando admin-server no hace typecheck estricto.
- **Boundary respetado:** solo se leen docs de `knowledge/`, nunca código fuente de los repos secundarios — consistente con la nota de `mapped-modules.ts`.
- **Seguimientos abiertos:** diagramas interactivos de arquitectura / grafo cross-repo; unificar la copia duplicada de `detectModuleStatus` entre core y `packages/mcp/src/multirepo.ts` (abierto desde WI-117).
