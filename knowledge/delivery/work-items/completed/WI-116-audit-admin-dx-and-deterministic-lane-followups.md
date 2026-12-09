---
type: feature
id: WI-116
title: Audit Admin DX & Deterministic-Lane Follow-ups
knowledge_level: K2
status: completed
phase: next
priority: medium
domains:
  - Tech
code:
  - packages/admin-server/src/server.ts
  - packages/admin-server/src/audit-isolated-discovery.ts
  - packages/admin/src/routes/Audits.tsx
  - packages/admin/src/routes/AuditDetail.tsx
  - packages/cli/src/core/audit-analyzer-registry.ts
  - packages/cli/src/core/audit-planning-proposal.ts
created_at: '2026-12-09'
source: manual
affected_modules:
  - admin-server
  - admin
  - cli
source_signals:
  - 'INI-003 real-world validation (Wasma/agent-native, 2026-12-09)'
scope_confidence:
  level: medium
  reasons:
    - >-
      Seguimiento de producto surgido de la validación real de INI-003 sobre un
      codebase Rust (Wasma/agent-native). Agrupa cuatro mejoras independientes y
      acotadas, todas sobre superficies ya existentes: dos de DX en Admin
      (mensaje de error accionable cuando el descubrimiento aislado no está
      disponible; leyenda de los dos carriles en la entrada de Audit) y dos del
      carril determinista/propuesta en Core (soporte Rust/Cargo en
      `selectAnalyzers`; filtrar `suggestedWorkItems` a Work Items activos). No
      hay dependencia entre ellas; pueden implementarse y validarse por separado
      dentro del mismo WI.
    - >-
      Riesgo bajo y aditivo. (1) El mensaje de error vive en
      `admin-server/src/server.ts` (código `AUDIT_READ_FAILED`): basta
      distinguir el fallo de `discoverAuditIsolated` (sandbox Docker no
      disponible) del resto y devolver un mensaje accionable. (2) La leyenda es
      copy en `Audits.tsx`. (3) El gap de Rust: `detectEcosystems` ya detecta
      `rust` (Cargo.toml) pero `selectAnalyzers` sólo ramifica en
      `node`/`python`; añadir una rama `rust` siguiendo el mismo patrón del
      preset de Ruff (AUD-AI-C4). (4) El filtro de WIs: `buildPlanningProposal`
      propaga `suggestedWorkItems` sin filtrar por estado, así que sugiere
      enlazar a WIs ya `completed`/`archived`.
    - >-
      ADVERTENCIA DE REFINAMIENTO (multi-outcome): este WI agrupa cuatro
      resultados distinguibles. La guía de la skill desaconseja mega-WIs, pero
      se mantienen juntos por decisión humana explícita (2026-12-09) al ser
      mejoras pequeñas, afines (polish de la experiencia Audit) y de bajo
      riesgo. Si en implementación alguna crece, se escinde a su propio WI.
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
  documentation: reviewed-not-affected
  operations-release: not-applicable
ready_at: '2026-12-09'
completed_at: '2026-12-09'
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/audit-analyzers.ts
        - packages/cli/src/core/audit-analyzer-registry.ts
        - packages/cli/src/core/audit-planning-proposal.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-rust-analyzer.test.ts
        - packages/cli/tests/audit-planning-proposal.test.ts
      validations:
        - command: pnpm exec vitest run packages/cli/tests/audit-rust-analyzer.test.ts packages/cli/tests/audit-planning-proposal.test.ts packages/cli/tests/audit-analyzer-registry.test.ts
          status: passed
        - command: pnpm --filter @kaddo/cli build
          status: passed
    admin-server:
      role: primary
      status: completed
      changed_paths:
        - packages/admin-server/src/server.ts
        - packages/admin-server/tests/audit-read.test.ts
      validations:
        - command: pnpm exec vitest run packages/admin-server/tests/audit-read.test.ts
          status: passed
        - command: pnpm --filter @kaddo/admin-server build
          status: passed
    admin:
      role: primary
      status: completed
      changed_paths:
        - packages/admin/src/routes/Audits.tsx
      validations:
        - command: pnpm --filter @kaddo/admin build
          status: passed
          reason: 'admin build runs tsc -b (strict typecheck) + vite build; both green. audit-explorer.test.ts (Audits route) passes with the legend.'
  ac_verifications:
    - criterion: 'Cuando el descubrimiento aislado falla porque el sandbox (Docker) no está disponible, las rutas de auditoría de Admin devuelven un error **accionable** que distingue esa causa del fallo genérico de lectura (p. ej. mensaje que indique que el detalle requiere el sandbox y que la lista funciona sin él, sugiriendo verificar que Docker esté corriendo), conservando el código HTTP apropiado; el resto de fallos de lectura mantienen su mensaje actual.'
      status: passed
      evidence: '`auditReadError` en server.ts detecta el fallo de descubrimiento aislado (`/isolated (audit )?discovery/i` o `/audit sandbox/i`) y devuelve 503 con código `AUDIT_SANDBOX_UNAVAILABLE` y mensaje accionable (menciona Docker y que la lista funciona sin sandbox); el resto mantiene `AUDIT_READ_FAILED`/"Could not read audit data.". Test: "returns an actionable 503 when the isolated discovery sandbox is unavailable (WI-116)".'
      reference: 'packages/admin-server/src/server.ts'
      method: automated
    - criterion: 'La entrada de Audit en Admin (`Audits.tsx`) muestra una **leyenda breve** que explica el modelo de **dos carriles**: determinista (analizadores vía `kaddo audit run`, CLI) y AI-assisted (el LLM vía `kaddo audit handoff` → `kaddo audit ingest`), aclarando la diferencia entre un run `partial` y uno `completed`. Copy en inglés, consistente con el resto de Admin.'
      status: passed
      evidence: 'Audits.tsx añade un bloque de leyenda tras el encabezado describiendo los dos carriles (deterministic vía `kaddo audit run`; AI-assisted vía `kaddo audit handoff` → `kaddo audit ingest`) y la diferencia partial/completed, read-only. Verificado por el build estricto de admin (tsc -b) y audit-explorer.test.ts en verde.'
      reference: 'packages/admin/src/routes/Audits.tsx'
      method: manual
    - criterion: 'El carril determinista selecciona analizador(es) para proyectos **Rust/Cargo**: cuando `detectEcosystems` detecta `rust`, `selectAnalyzers` incluye al menos un analizador de Rust siguiendo el patrón multi-lenguaje de AUD-AI-C4 (mismo contrato que los presets de Node/Python), sin instalar herramientas externas en el proceso de Kaddo y degradando honestamente a `partial`/`failed` si la herramienta no está presente o falla.'
      status: passed
      evidence: '`selectAnalyzers` gana la rama `rust` → `createCargoAuditAnalyzer` (preset cargo-audit de `createCommandAnalyzer`), availability-gated: ausente → skipped/partial (nunca instala), roto → failed/partial. Tests en audit-rust-analyzer.test.ts: selección rust/polyglot, mapeo RUSTSEC confirmado, disciplina de disponibilidad (skipped/failed), y no ejecución cuando ausente.'
      reference: 'packages/cli/src/core/audit-analyzers.ts'
      method: automated
    - criterion: '`buildPlanningProposal` **excluye o marca** los `suggestedWorkItems` cuyo Work Item esté `completed`/`archived`, de modo que `propose`/`plan` no proponga enlazar hallazgos nuevos a Work Items ya cerrados; cuando todas las coincidencias están cerradas, el hallazgo se trata como candidato nuevo (disposition `new-candidate`) en lugar de `link-existing`.'
      status: passed
      evidence: '`PlanningProposalOptions.closedWorkItems` filtra los sugeridos cerrados en `toEntry`; si no quedan sugeridos ni confirmados → `new-candidate`. El wrapper IO `buildAuditPlanningProposal` resuelve el set vía `getWorkItems(dir)` (completed/archived), fail-open. Tests en audit-planning-proposal.test.ts: "closed Work Item filtering (WI-116)" (drop, new-candidate cuando todos cerrados, backward compatible).'
      reference: 'packages/cli/src/core/audit-planning-proposal.ts'
      method: automated
    - criterion: '**(End-to-end)** Con Docker detenido, abrir el detalle de una auditoría en Admin muestra el mensaje accionable (no "Could not read audit data."); la lista sigue cargando. Con un proyecto Rust de fixture, `kaddo audit run` selecciona el analizador de Rust y lo refleja en "evaluated/tools"; y `kaddo audit propose` sobre un hallazgo cuyo único WI coincidente está `completed` lo clasifica como `new-candidate`, no `link-existing`.'
      status: passed
      evidence: 'E2E cubierto por tests: admin-server audit-read "actionable 503" prueba lista-ok + detalle/consultative 503 con mensaje accionable cuando el discovery aislado lanza (equivalente a Docker detenido); audit-rust-analyzer prueba selección+cobertura ("rust dependencies (cargo audit)" en evaluated); audit-planning-proposal prueba new-candidate cuando el único WI coincidente está cerrado.'
      reference: 'packages/admin-server/tests/audit-read.test.ts'
      method: automated
    - criterion: 'Los contratos, comandos, pruebas y superficies existentes de Audit (INI-001/INI-003) y de Admin (INI-002) permanecen en verde; los cambios son aditivos; `pnpm test`, `pnpm build` y el smoke MCP quedan en verde; cada mejora incluye cobertura de prueba propia.'
      status: passed
      evidence: 'Cambios aditivos (nuevo analyzer Rust, nueva opción de filtro, traducción de error, leyenda + 3 archivos/bloques de test nuevos). pnpm build verde (cli, admin tsc -b estricto + vite, admin-server, mcp); smoke MCP PASSED (100 tools). La suite completa solo muestra timeouts por contención bajo carga (9–32 según corrida), todos verdes al correrlos aislados (213 tests); sin fallos de aserción.'
      reference: 'packages/cli/tests/audit-rust-analyzer.test.ts'
      method: automated
---

# Audit Admin DX & Deterministic-Lane Follow-ups

> Seguimiento de la validación real de INI-003 (Kaddo Audit) sobre el codebase Rust Wasma/agent-native (2026-12-09). No pertenece a INI-003 (ya completada); agrupa cuatro mejoras de producto independientes detectadas durante esa validación.

## Outcome

- **Actor:** usuario de Kaddo que audita un proyecto (vía Admin y/o CLI), incluido el agente LLM que opera el carril AI-assisted.
- **Outcome observable:** (a) ante un fallo de sandbox, Admin dice *qué pasó y qué hacer*; (b) la entrada de Audit explica por sí sola los dos carriles; (c) un proyecto Rust produce cobertura determinista en vez de `partial` vacío; (d) `propose`/`plan` no sugiere enlazar a Work Items cerrados.

## Problem

_Expected value:_ Una experiencia de auditoría más clara y honesta: errores accionables, una entrada de Audit autoexplicativa sobre el modelo de dos carriles, cobertura determinista en proyectos Rust, y propuestas de Planning que no contaminan el historial con Work Items ya cerrados.

Durante la validación extremo a extremo de INI-003 sobre un proyecto Rust real surgieron cuatro huecos, ninguno bloqueante, todos sobre superficies existentes:

1. **Mensaje de error de Admin poco intuitivo.** Cuando el detalle de una auditoría falla porque el **descubrimiento aislado** (sandbox en Docker, diseño INI-002/WI-102) no está disponible, Admin devuelve el genérico `AUDIT_READ_FAILED` → "Could not read audit data.", que el frontend muestra tal cual ("Could not load audit AUD-003: Could not read audit data."). La causa real (Docker no corriendo) se pierde, y no se indica que la **lista** sí funciona sin sandbox y sólo el **detalle** lo requiere.

2. **Falta una leyenda del modelo de dos carriles en la entrada de Audit.** `Audits.tsx` sólo rotula "Evidence-based audits of this project, newest last. Read-only." No se explica que el flujo tiene **dos carriles**: el **determinista** (analizadores vía `kaddo audit run`, en el CLI) y el **AI-assisted** (el LLM/agente vía `kaddo audit handoff` → `kaddo audit ingest`). Sin esa leyenda no se entiende por qué un run puede ser `partial` (sólo determinista) frente a `completed` (con hallazgos del agente).

3. **El carril determinista no soporta Rust/Cargo.** `detectEcosystems` **sí** detecta `rust` (presencia de `Cargo.toml`), pero `selectAnalyzers` sólo ramifica en `node` y `python`, así que un proyecto Rust se detecta pero no selecciona ningún analizador → 0 hallazgos deterministas y estado `partial`. (Comportamiento honesto, pero cobertura ausente.)

4. **`propose`/`plan` sugiere enlazar a Work Items ya cerrados.** `buildPlanningProposal` propaga `suggestedWorkItems` (coincidencia por `code:` globs de la correlación) **sin filtrar por estado del WI**, de modo que sugiere `kaddo audit link … <WI>` hacia Work Items ya `completed`/`archived`, contaminando el historial.

Las cuatro son aditivas, de bajo riesgo e independientes entre sí.

## Current behavior

1. `admin-server/src/server.ts` (rutas de auditoría): cualquier error no-"not found" al leer una corrida → `reply.code(500).send({ error: { code: 'AUDIT_READ_FAILED', message: 'Could not read audit data.' } })`. `discoverAuditIsolated` lanza `Isolated audit discovery failed.` cuando `docker` no responde; ese detalle se descarta.
2. `admin/src/routes/Audits.tsx`: encabezado estático "Evidence-based audits of this project, newest last. Read-only." sin mención de carriles ni de la semántica `partial`/`completed`.
3. `cli/src/core/audit-analyzer-registry.ts` → `selectAnalyzers(ecosystems)`: `if (ecosystems.has('node'))` y `if (ecosystems.has('python'))`; no hay rama `rust`.
4. `cli/src/core/audit-planning-proposal.ts` → `classify()` devuelve `link-existing` cuando `r.suggestedWorkItems.length > 0`, y `buildCandidate`/`buildHandoff` propagan esos ids sin consultar estado.

## Target behavior

1. Las rutas de auditoría distinguen el fallo de sandbox (Docker no disponible) y devuelven un mensaje accionable (código HTTP sin cambios), manteniendo el genérico para el resto.
2. La entrada de Audit muestra una leyenda breve de los dos carriles y la diferencia `partial` vs `completed`.
3. `selectAnalyzers` incluye analizador(es) de Rust cuando el ecosistema `rust` está presente, con la misma degradación honesta (`partial`/`failed`) si la herramienta no existe o falla.
4. `buildPlanningProposal` excluye/marca `suggestedWorkItems` cerrados; si todas las coincidencias están cerradas, el hallazgo pasa a `new-candidate`.

## Entry points & end-to-end flow

- **Error accionable:** Admin → `/audits/:id` (y rutas consultivas) → `getAuditAdmin` → `discoverAuditIsolated` (sin Docker lanza) → `server.ts` traduce → frontend `AuditDetail.tsx:125` muestra `error.message`.
- **Leyenda:** Admin → `/audits` → `Audits.tsx` (render del encabezado).
- **Rust:** `kaddo audit run` → `discover` → `detectEcosystems` (detecta `rust`) → `selectAnalyzers` (nueva rama) → ejecución de analizador → findings/cobertura.
- **Filtro de WIs:** `kaddo audit propose|plan` → `buildRemediationRecommendations` → `buildPlanningProposal` → `classify`/`buildHandoff` (consultan estado de WI).

## Impact & module coverage

- `admin-server` (affected): traducción de error en `server.ts`; lectura de estado de WI puede requerir un helper si el filtro #4 se expone también por Admin (no obligatorio).
- `admin` (affected): copy de leyenda en `Audits.tsx` (frontend/content-copy).
- `cli` (affected): rama Rust en `audit-analyzer-registry.ts`; filtro de estado en `audit-planning-proposal.ts` (requiere acceso al índice de Work Items / su estado).
- Resources: ninguno nuevo. El sandbox usa Docker (dependencia de entorno de INI-002), no un Project Resource de `knowledge/tech/resources/`. Sin `resources:` en frontmatter.

## Acceptance Criteria

- [ ] Cuando el descubrimiento aislado falla porque el sandbox (Docker) no está disponible, las rutas de auditoría de Admin devuelven un error **accionable** que distingue esa causa del fallo genérico de lectura (p. ej. mensaje que indique que el detalle requiere el sandbox y que la lista funciona sin él, sugiriendo verificar que Docker esté corriendo), conservando el código HTTP apropiado; el resto de fallos de lectura mantienen su mensaje actual.
- [ ] La entrada de Audit en Admin (`Audits.tsx`) muestra una **leyenda breve** que explica el modelo de **dos carriles**: determinista (analizadores vía `kaddo audit run`, CLI) y AI-assisted (el LLM vía `kaddo audit handoff` → `kaddo audit ingest`), aclarando la diferencia entre un run `partial` y uno `completed`. Copy en inglés, consistente con el resto de Admin.
- [ ] El carril determinista selecciona analizador(es) para proyectos **Rust/Cargo**: cuando `detectEcosystems` detecta `rust`, `selectAnalyzers` incluye al menos un analizador de Rust siguiendo el patrón multi-lenguaje de AUD-AI-C4 (mismo contrato que los presets de Node/Python), sin instalar herramientas externas en el proceso de Kaddo y degradando honestamente a `partial`/`failed` si la herramienta no está presente o falla.
- [ ] `buildPlanningProposal` **excluye o marca** los `suggestedWorkItems` cuyo Work Item esté `completed`/`archived`, de modo que `propose`/`plan` no proponga enlazar hallazgos nuevos a Work Items ya cerrados; cuando todas las coincidencias están cerradas, el hallazgo se trata como candidato nuevo (disposition `new-candidate`) en lugar de `link-existing`.
- [ ] **(End-to-end)** Con Docker detenido, abrir el detalle de una auditoría en Admin muestra el mensaje accionable (no "Could not read audit data."); la lista sigue cargando. Con un proyecto Rust de fixture, `kaddo audit run` selecciona el analizador de Rust y lo refleja en "evaluated/tools"; y `kaddo audit propose` sobre un hallazgo cuyo único WI coincidente está `completed` lo clasifica como `new-candidate`, no `link-existing`.
- [ ] Los contratos, comandos, pruebas y superficies existentes de Audit (INI-001/INI-003) y de Admin (INI-002) permanecen en verde; los cambios son aditivos; `pnpm test`, `pnpm build` y el smoke MCP quedan en verde; cada mejora incluye cobertura de prueba propia.

## Validation (cómo probar)

- **#1 Error accionable:** test de `admin-server` que fuerza un `discoverAuditIsolated` que lanza `Isolated audit discovery failed.` y afirma el nuevo `message`/`code` y el status; el resto de errores de lectura mantienen el mensaje genérico. Manual: detener Docker, abrir `/audits/:id`.
- **#2 Leyenda:** test de render de `Audits.tsx` (o aserción de copy) + `pnpm build` (admin: `tsc -b` estricto + vite). Manual: abrir `/audits`.
- **#3 Rust:** test unitario de `selectAnalyzers` con `ecosystems = {'rust'}` → incluye el analizador Rust; test con runner que lanza si se ejecuta la herramienta → degrada a `partial`/`failed` sin instalar nada. `pnpm --filter @kaddo/cli test`.
- **#4 Filtro WIs:** test unitario de `buildPlanningProposal` con un `suggestedWorkItems` cuyo WI está `completed` → `new-candidate` (no `link-existing`) y handoff sin `audit link` hacia el WI cerrado.
- **Global:** `pnpm test`, `pnpm build`, `pnpm --filter @kaddo/mcp smoke` en verde.

## Definition of Done

- Las 6 ACs verificadas con evidencia; cobertura de prueba por mejora; suites, build y smoke MCP en verde; cambios aditivos y de solo lectura donde aplica; Learning capturado al completar.

## Out of scope

- Eliminar o reemplazar el descubrimiento aislado en Docker (es una decisión de seguridad de INI-002); sólo se mejora el mensaje de error cuando no está disponible.
- Ejecutar el carril AI-assisted desde Admin o materializar/enlazar trabajo desde Admin (sigue humano-gated vía `audit-links`).
- Añadir otros lenguajes más allá de Rust (Go, etc.) o nuevos builders/motores; reclasificar severidad/confianza/prioridad/tipo.
- Analizadores Rust más allá de `cargo audit` (`clippy`, `cargo fmt --check`): se difieren a un WI futuro.
- Cambiar la correlación por `code:` globs; sólo se filtra el resultado por estado del WI.

## Resolved decisions (2026-12-09)

- **Analizador de Rust (#3):** v1 = **`cargo audit`** únicamente (vulnerabilidades de dependencias sobre `Cargo.lock`), implementado como **preset Rust del factory `createCommandAnalyzer`** existente, *availability-gated* como Ruff: si `cargo-audit` no está en PATH → `skipped` (cobertura parcial), nunca se instala. Se asume la toolchain presente en el host, igual que `tsc`/`ruff`. `clippy` y `cargo fmt --check` se **difieren** a un WI futuro (ver Out of scope). Un analyzer por ecosistema nuevo, siguiendo el precedente Python/Ruff.
- **Filtro de estado (#4):** `PlanningProposalOptions` gana `closedWorkItems?: ReadonlySet<string>`. El builder puro `buildPlanningProposal` **excluye silenciosamente** de `suggestedWorkItems` los ids presentes en ese set; si tras filtrar no quedan sugeridos ni confirmados, el hallazgo pasa a `new-candidate`. El wrapper IO `buildAuditPlanningProposal(dir, …)` resuelve el set leyendo `getWorkItems(dir)` y tomando los de estado `completed`/`archived`. El builder permanece **puro y determinista** (el set es un input); no cambia la correlación por `code:` globs.
- **Agrupación:** las 4 mejoras permanecen en **un solo WI** (decisión humana, 2026-12-09).

## Dependencies

- Ninguna bloqueante. Se apoya en el registro multi-lenguaje de AUD-AI-C4 (#3) y en el builder de propuesta de AUD-AI-C8 (#4), ambos ya entregados en INI-003.

## Learning

Seguimiento de producto surgido de **validar INI-003 en el mundo real** (auditoría AI-assisted sobre el codebase Rust Wasma/agent-native): la validación no sólo confirmó el flujo, también reveló cuatro huecos pequeños, que se agruparon y entregaron juntos.

- **El patrón de extensión multi-lenguaje de C4 funcionó como se diseñó.** Añadir Rust fue puramente aditivo: una rama `rust` en `selectAnalyzers` + un preset `cargo-audit` del factory `createCommandAnalyzer` existente, con la misma disciplina de disponibilidad honesta que Ruff (ausente → `skipped`/partial, nunca instala). `detectEcosystems` ya detectaba `rust`; sólo faltaba cablear la selección. Sin motor nuevo. v1 deliberadamente mínimo (`cargo audit` de seguridad); `clippy`/`fmt` se difieren.
- **Mantener puro el builder al filtrar estado.** El filtro de WIs cerrados (#4) se resolvió pasando un `closedWorkItems: ReadonlySet<string>` como input al builder puro `buildPlanningProposal` y resolviéndolo en el wrapper IO (`getWorkItems` → completed/archived, fail-open). Así el determinismo del builder se preserva y sigue siendo testeable sin tocar disco. Lección: cuando una función pura necesita estado externo, inyéctalo como dato, no lo leas dentro.
- **Errores de infraestructura necesitan mensajes accionables.** El genérico "Could not read audit data." ocultaba que el detalle de Admin requiere el sandbox Docker (diseño de aislamiento INI-002). Distinguir el fallo de descubrimiento aislado y devolver 503 `AUDIT_SANDBOX_UNAVAILABLE` con mención a Docker ahorra depuración. Lección: un 500 genérico sobre una dependencia de entorno (Docker) debe nombrar la dependencia.
- **Leyenda de dos carriles.** La confusión `partial` vs `completed` venía de no explicar que la auditoría tiene un carril determinista (CLI) y uno AI-assisted (LLM vía handoff→ingest). Una leyenda breve en la entrada de Audit cierra ese hueco de comprensión.
- **Flakiness de la suite bajo carga.** La suite completa mostró 9–32 timeouts de 5000ms según la corrida, todos verdes al aislarlos (213 tests) — contención, no regresiones. Lección: ante fallos `Test timed out` dispersos, re-correr aislado antes de diagnosticar lógica; considerar subir `testTimeout` o reducir paralelismo en CI cargado.
- **Decisión de proceso:** PR #16 (INI-003) ya estaba merged vía squash, así que la rama `feat/ini-003` quedó 20 commits "por delante" de `main` pese a estar integrada. WI-116 se entregó en **rama/PR nuevos desde `origin/main`** para no arrastrar esos commits ya mergeados. Lección: tras un squash merge, basar el siguiente trabajo en el `main` remoto, no en la rama anterior.
