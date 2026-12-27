---
type: feature
id: WI-120
title: >-
  Version durable Kaddo config and have init suggest a .gitignore for derived
  state
knowledge_level: K2
status: completed
phase: now
priority: medium
domains:
  - Tech
code:
  - packages/cli/src/commands/init.ts
  - packages/cli/src/core/gitignore.ts
  - packages/cli/tests/gitignore.test.ts
created_at: '2026-12-27'
source: manual
affected_modules:
  - cli
source_signals:
  - >-
    Feedback de usuario (multirepo oferti): hoy `.kaddo/` está gitignoreado al
    completo, así que `config.yml` y `modules.yml` (config durable y compartible
    del proyecto) no se versionan. Consecuencia: en cada clon nuevo del repo (y
    en CI) hay que volver a ejecutar `kaddo init` (+ `kaddo modules discover` en
    multirepo) para reconstruir esa config.
  - >-
    `kaddo init` (packages/cli/src/commands/init.ts) escribe `.kaddo/config.yml`
    y, para role=core, `.kaddo/modules.yml`, pero NO genera ni sugiere ninguna
    entrada de `.gitignore`. La convención "`.kaddo/` gitignored" vive solo en
    CLAUDE.md y se aplica a mano, mezclando config durable con artefactos de
    runtime en un único patrón de exclusión.
scope_confidence:
  level: medium
  reasons:
    - >-
      Dirección ya decidida por el usuario: versionar la config durable
      (`config.yml`, `modules.yml`) e ignorar solo lo derivado/runtime. El
      cambio es aditivo y localizado en el CLI (`init`) + un helper puro para
      construir/mezclar el bloque de `.gitignore`.
    - >-
      Patrón técnico claro y robusto (allowlist): `.kaddo/*` ignora todo el
      directorio y luego se des-ignoran por nombre los archivos de config
      durables (`!.kaddo/config.yml`, etc.). Los artefactos derivados nuevos
      quedan ignorados por defecto sin tener que enumerarlos.
    - >-
      Incertidumbres reales que requieren decisión humana antes de READY (ver
      Open Questions): (1) `telemetry.consent` vive dentro de `config.yml`, así
      que versionarlo compartiría la elección de telemetría del autor; (2) si
      `init` debe modificar el `.gitignore` del usuario o solo imprimir la
      sugerencia; (3) migración de repos existentes que ya ignoran `.kaddo/`
      entero; (4) si se aplica también al propio repo de Kaddo (dogfooding).
surfaces:
  product-ui: not-applicable
  frontend: not-applicable
  backend: affected
  database: not-applicable
  configuration: affected
  feature-flags: not-applicable
  content-copy: not-applicable
  auth: not-applicable
  notifications: not-applicable
  analytics: reviewed-not-affected
  documentation: affected
  operations-release: reviewed-not-affected
ready_at: '2026-12-27'
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/gitignore.ts
        - packages/cli/src/commands/init.ts
        - packages/cli/tests/gitignore.test.ts
      validations:
        - command: pnpm exec vitest run packages/cli/tests/gitignore.test.ts
          status: passed
          reason: >-
            5/5: creación desde vacío, idempotencia, preservación de contenido
            previo, reemplazo de bloque stale, y forma del bloque.
        - command: pnpm --filter @kaddo/cli test
          status: passed
          reason: '1952 passed, 1 skipped (155 archivos). init + core sin regresiones.'
        - command: pnpm --filter @kaddo/cli build
          status: passed
          reason: tsup build success; eslint de archivos tocados exit 0.
        - command: git check-ignore .kaddo/config.yml .kaddo/scan.json
          status: passed
          reason: >-
            Tras aplicar el bloque allowlist en este repo:
            config.yml/modules.yml/git.yml/external.yml NO ignorados;
            context-pack/scan/graph/audits/consolidation/admin-log/telemetry sí
            ignorados.
  ac_verifications:
    - criterion: >-
        Existe un helper puro en `packages/cli/src/core/gitignore.ts` que, dado
        el contenido actual de un `.gitignore` (o vacío), devuelve el contenido
        con un bloque gestionado de Kaddo entre marcadores que usa el patrón
        allowlist (`.kaddo/*` más negaciones `!.kaddo/config.yml`,
        `!.kaddo/modules.yml`, `!.kaddo/git.yml`, `!.kaddo/external.yml`), de
        forma idempotente (re-ejecutar no duplica el bloque).
      status: passed
      evidence: >-
        mergeKaddoGitignore/buildKaddoGitignoreBlock en core/gitignore.ts. Tests
        "creates the managed block from empty content…" e "is idempotent:
        applying twice yields the same result" en verde.
      reference: packages/cli/src/core/gitignore.ts
      method: automated
    - criterion: >-
        `kaddo init`, tras crear la config, aplica ese helper al `.gitignore`
        del proyecto (crea, añade o reemplaza el bloque gestionado) e informa
        por consola qué quedó versionado y qué ignorado.
      status: passed
      evidence: >-
        init.ts lee el .gitignore actual, llama mergeKaddoGitignore, escribe si
        cambió, y hace log.success + log.info nombrando los archivos
        versionados.
      reference: packages/cli/src/commands/init.ts
      method: manual
    - criterion: >-
        En un repo con el bloque gestionado, `git check-ignore` reporta como
        ignorados los artefactos derivados (context-pack, scan, graph, audits) y
        NO reporta como ignorados los archivos de config durables
        (`.kaddo/config.yml`, `.kaddo/modules.yml`).
      status: passed
      evidence: >-
        git check-ignore sobre este repo (bloque aplicado): derivados IGNORADOS;
        config.yml y modules.yml VERSIONABLES.
      reference: .gitignore
      method: manual
    - criterion: >-
        Un unit test cubre el helper: creación desde vacío, idempotencia (doble
        aplicación da el mismo resultado) y preservación del contenido previo
        del `.gitignore` ajeno a Kaddo.
      status: passed
      evidence: >-
        packages/cli/tests/gitignore.test.ts — 5 tests, incluye los tres casos
        requeridos más reemplazo de bloque stale y forma del bloque.
      reference: packages/cli/tests/gitignore.test.ts
      method: automated
    - criterion: >-
        La convención queda documentada en `CLAUDE.md` reflejando que la config
        durable se versiona y solo lo derivado/runtime se ignora.
      status: passed
      evidence: >-
        Sección Architecture de CLAUDE.md actualizada: enumera config versionada
        vs. estado derivado ignorado y menciona el bloque allowlist de init
        (WI-120).
      reference: CLAUDE.md
      method: manual
implementation_status: completed
validation_status: passed
verified_at: '2026-12-27'
completed_at: '2026-12-27'
telemetry_work_item_id: 79f6eb65-d8ba-4fea-9a27-45c8d1a8e455
---

# WI-120 — Versionar la config durable de Kaddo y que `init` sugiera un `.gitignore` para el estado derivado

## Actor y outcome

- **Actor:** desarrollador/equipo que usa Kaddo en un repo (especialmente multirepo).
- **Outcome observable:** tras clonar un repo ya inicializado con Kaddo, la config
  durable (`config.yml`, `modules.yml`) **está presente sin re-ejecutar `kaddo init`**,
  mientras que los artefactos derivados/runtime (`context-pack`, `scan`, `graph`,
  `audits/`, `exports/`, `admin/`, telemetría…) **no ensucian el control de versiones**.

## Comportamiento actual

- `.gitignore` del proyecto ignora `.kaddo/` **entero** (línea única `.kaddo/`).
- `kaddo init` escribe `.kaddo/config.yml` (+ `.kaddo/modules.yml` para core) pero
  **no toca `.gitignore`** ni sugiere qué versionar.
- Resultado: nada de `.kaddo/` se versiona → cada clon/CI debe re-inicializar para
  reconstruir config y mapeo de módulos.

## Comportamiento objetivo

- Kaddo distingue **config durable** (versionable) de **estado derivado/runtime** (ignorable):

  | Versionar (durable) | Ignorar (derivado/runtime/local) |
  |---|---|
  | `.kaddo/config.yml` | `.kaddo/context-pack.md` / `.json` |
  | `.kaddo/modules.yml` | `.kaddo/scan.json` |
  | `.kaddo/git.yml` | `.kaddo/graph.json` / `.mmd` / `graph-hints.md` |
  | `.kaddo/external.yml` | `.kaddo/consolidation-plan.md` / `.json` |
  | | `.kaddo/audits/`, `.kaddo/exports/` |
  | | `.kaddo/admin/`, `.kaddo/admin-local*.log` |
  | | `.kaddo/telemetry/` |

- `kaddo init` propone un bloque gestionado de `.gitignore` con patrón **allowlist**:

  ```gitignore
  # --- kaddo (managed) : ignore derived/runtime state, version durable config ---
  .kaddo/*
  !.kaddo/config.yml
  !.kaddo/modules.yml
  !.kaddo/git.yml
  !.kaddo/external.yml
  # --- end kaddo ---
  ```

- El patrón es robusto: cualquier artefacto derivado **nuevo** queda ignorado por
  defecto; solo los archivos de config durables, nombrados explícitamente, se versionan.

## Entry points / flujo

1. `kaddo init` (interactivo o con `--mode`) → tras escribir `config.yml`/`modules.yml`,
   construye el bloque gestionado con un helper puro (`core/gitignore.ts`).
2. Helper mezcla idempotentemente: si el bloque gestionado (entre marcadores) ya existe
   en `.gitignore`, lo reemplaza; si no, lo añade; si no hay `.gitignore`, lo crea.
3. `init` imprime el bloque aplicado y recuerda que la config durable ahora se versiona.

## Impact analysis / módulos

- **cli** (primary): `commands/init.ts` + nuevo `core/gitignore.ts` + test.
- **admin / admin-server / mcp / integrations:** no afectados (el MCP sigue escribiendo
  derivados bajo `.kaddo/`, que quedan ignorados por el nuevo patrón).
- **Documentación:** actualizar la convención en `CLAUDE.md` (sección Architecture) y la
  nota de que `.kaddo/` ya no se ignora entero.

## Acceptance Criteria

- Existe un helper puro en `packages/cli/src/core/gitignore.ts` que, dado el contenido actual de un `.gitignore` (o vacío), devuelve el contenido con un bloque gestionado de Kaddo entre marcadores que usa el patrón allowlist (`.kaddo/*` más negaciones `!.kaddo/config.yml`, `!.kaddo/modules.yml`, `!.kaddo/git.yml`, `!.kaddo/external.yml`), de forma idempotente (re-ejecutar no duplica el bloque).
- `kaddo init`, tras crear la config, aplica ese helper al `.gitignore` del proyecto (crea, añade o reemplaza el bloque gestionado) e informa por consola qué quedó versionado y qué ignorado.
- En un repo con el bloque gestionado, `git check-ignore` reporta como ignorados los artefactos derivados (context-pack, scan, graph, audits) y NO reporta como ignorados los archivos de config durables (`.kaddo/config.yml`, `.kaddo/modules.yml`).
- Un unit test cubre el helper: creación desde vacío, idempotencia (doble aplicación da el mismo resultado) y preservación del contenido previo del `.gitignore` ajeno a Kaddo.
- La convención queda documentada en `CLAUDE.md` reflejando que la config durable se versiona y solo lo derivado/runtime se ignora.

## Validation (cómo probarlo)

- `pnpm --filter @kaddo/cli build` en verde.
- `pnpm exec vitest run packages/cli/tests/gitignore.test.ts` (nuevo) en verde.
- Prueba manual: `kaddo init` en un repo temporal → inspeccionar `.gitignore` generado y
  correr `git check-ignore .kaddo/config.yml .kaddo/scan.json`.

## Out of scope

- Reescribir dónde el MCP/CLI guardan los artefactos derivados.
- Un comando de migración automática para repos existentes (ver Open Questions #3).
- Cambiar el formato o esquema de `config.yml` / `modules.yml`.

## Open Questions

1. **`telemetry.consent` dentro de `config.yml`.** Versionar `config.yml` compartiría la
   elección de telemetría del autor a todos los clones. Opciones: (a) aceptarlo como
   default de repo (hoy `disabled`, bajo impacto); (b) mover el consentimiento a un archivo
   ignorado (`.kaddo/telemetry/consent.json`) y dejar `config.yml` sin ese campo.
   **Propuesta:** (b) a mediano plazo; para este WI, (a) y anotarlo, para no ampliar scope.
2. **¿`init` modifica el `.gitignore` del usuario o solo imprime la sugerencia?**
   **Propuesta:** modificar idempotentemente con bloque marcado (seguro y reversible) +
   imprimirlo. Alternativa conservadora: solo imprimir y que el usuario lo pegue.
3. **Migración de repos existentes** que ya ignoran `.kaddo/` entero (no empezarán a
   trackear `config.yml` hasta actualizar `.gitignore` + `git add -f`). ¿Docs, o un
   `kaddo doctor`/subcomando que regenere el bloque? **Propuesta:** docs ahora; subcomando
   como follow-up si hay demanda.
4. **Dogfooding en el propio repo de Kaddo:** ¿aplicamos el nuevo patrón al `.gitignore`
   de este repo y versionamos su `.kaddo/config.yml` + `modules.yml`? **Propuesta:** sí,
   como parte de la implementación, atendiendo el caveat #1.

## Decisiones confirmadas (2026-12-27)

El usuario aprobó las 4 propuestas:

1. `telemetry.consent` se **acepta** dentro de `config.yml` por ahora (default `disabled`,
   bajo impacto); mover a archivo ignorado queda como follow-up.
2. `kaddo init` **modifica idempotentemente** el `.gitignore` (bloque entre marcadores) e
   imprime el resultado.
3. Migración de repos existentes: **documentación** ahora; subcomando `kaddo doctor` como
   follow-up si hay demanda.
4. **Dogfooding sí**: se aplica el patrón al `.gitignore` de este mismo repo y se versiona
   su `.kaddo/config.yml` + `modules.yml`.

## Dependencies

- Ninguna externa. Solo el CLI y la documentación de convención.

## Learning

El origen fue una fricción concreta de multirepo (oferti): como `.kaddo/` se ignoraba entero, cada clon/CI tenía que re-ejecutar `kaddo init` para reconstruir `config.yml` y `modules.yml`. La causa raíz no era el ignore en sí, sino que la convención mezclaba **config durable** (compartible, estable) con **estado derivado/runtime** (regenerable, local) bajo un único patrón de exclusión — y `kaddo init` ni siquiera gestionaba el `.gitignore`, así que la regla vivía solo en CLAUDE.md y se aplicaba a mano.

- **Allowlist > denylist:** ignorar `.kaddo/*` y des-ignorar por nombre solo los 4 archivos de config durables es más robusto que enumerar cada artefacto derivado. Los artefactos nuevos quedan ignorados por defecto; no hay que mantener la lista cuando el CLI/MCP generan algo nuevo bajo `.kaddo/`.
- **Bloque gestionado idempotente con marcadores:** `kaddo init` puede escribir en el `.gitignore` del usuario de forma segura y reversible si delimita su bloque (`# --- kaddo (managed) … --- end kaddo ---`) y lo reemplaza en sitio. Extraer esa lógica a una función pura (`core/gitignore.ts`) la hace testeable sin tocar el filesystem — patrón `core/` + `tests/` del CLI. El caso que importa: begin marker sin end marker (defensivo → re-append).
- **Decisión de producto, no ajuste local:** la convención la impone Kaddo a todos sus usuarios, así que el cambio se dogfoodea en este mismo repo (su `.gitignore` pasó al patrón allowlist; `config.yml`/`modules.yml` ahora versionables).
- **Caveat pendiente ([[follow-up]]):** `telemetry.consent` vive dentro de `config.yml`; versionarlo comparte la elección del autor. Se aceptó por ahora (default `disabled`); moverlo a un archivo ignorado (`.kaddo/telemetry/consent.json`) queda como follow-up, junto a un posible `kaddo doctor` para migrar repos existentes que ya ignoran `.kaddo/` entero.
