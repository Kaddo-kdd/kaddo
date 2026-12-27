---
type: feature
id: WI-121
title: kaddo doctor — extensible convention checks with idempotent fixes
knowledge_level: K2
status: completed
phase: now
priority: medium
domains:
  - Tech
code:
  - packages/cli/src/core/doctor.ts
  - packages/cli/src/commands/doctor.ts
  - packages/cli/src/index.ts
  - packages/cli/tests/doctor.test.ts
created_at: '2026-12-27'
source: manual
affected_modules:
  - cli
source_signals:
  - >-
    Follow-up directo de [[WI-120]]: al cambiar la convención de `.gitignore`
    (versionar config durable, ignorar lo derivado), los proyectos NUEVOS la
    reciben vía `kaddo init`, pero los EXISTENTES tienen que migrar a mano
    (editar `.gitignore` + `git add` la config). El usuario quiere aplicar este
    tipo de migraciones de convención de forma automatizada, no manual.
  - >-
    `kaddo init` solo aplica el bloque de `.gitignore` al crear/overwrite la
    config, así que no sirve para migrar un proyecto ya inicializado sin
    re-inicializarlo. No existe hoy ningún comando `doctor`/`check`/`migrate`
    (sí un `drift` de conocimiento, que sirve de patrón de comando read+report).
  - >-
    El helper `mergeKaddoGitignore` (packages/cli/src/core/gitignore.ts, WI-120)
    ya es idempotente y puro, así que un check de doctor puede reutilizarlo tal
    cual para detectar y corregir.
scope_confidence:
  level: medium
  reasons:
    - >-
      Alcance decidido con el usuario: `kaddo doctor` extensible (framework de
      checks con fix idempotente), v1 con el check de `.gitignore` que reusa
      `mergeKaddoGitignore`. Patrón de comando ya existe (`drift`): read +
      report + opciones.
    - >-
      El diseño del "check" como interfaz (id/title/detect/fix) es aditivo y no
      toca la lógica existente; registrar `kaddo doctor [--fix] [--json]` en
      `index.ts` sigue el patrón de `init`/`drift`.
    - >-
      Incertidumbres reales (ver Open Questions): (1) si `doctor --fix` también
      debe `git add` la config ahora versionable o solo arreglar `.gitignore` e
      informar; (2) semántica de exit code para CI; (3) hasta dónde llega v1 en
      número de checks (solo gitignore vs. añadir un segundo check de ejemplo).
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
        - packages/cli/src/core/doctor.ts
        - packages/cli/src/commands/doctor.ts
        - packages/cli/src/index.ts
        - packages/cli/src/core/gitignore.ts
        - packages/cli/tests/doctor.test.ts
      validations:
        - command: >-
            pnpm exec vitest run packages/cli/tests/doctor.test.ts
            packages/cli/tests/gitignore.test.ts
          status: passed
          reason: >-
            10/10 (doctor 5 + gitignore 5). Incluye detect ok/needs-fix, fix
            idempotente, migración que elimina `.kaddo/` suelto, recorrido del
            registro.
        - command: pnpm --filter @kaddo/cli test
          status: passed
          reason: >-
            1957 passed, 1 skipped (156 archivos). Sin regresiones tras tocar
            index.ts y gitignore.ts.
        - command: pnpm --filter @kaddo/cli build
          status: passed
          reason: tsup build success; eslint de archivos nuevos exit 0.
        - command: 'e2e: node dist/index.js doctor[ --fix] en repo temporal'
          status: passed
          reason: >-
            doctor detecta drift (exit 1), --fix escribe el bloque y elimina
            `.kaddo/` viejo (exit 0), repo ya sano exit 0; git check-ignore
            confirma config.yml VERSIONABLE tras el fix.
  ac_verifications:
    - criterion: >-
        Existe en `packages/cli/src/core/doctor.ts` una interfaz de check (`id`,
        `title`, `detect(dir)`, `fix(dir)`) y un registro `DOCTOR_CHECKS`, con
        una función `runDoctorChecks(dir, opts)` que ejecuta todos los checks y,
        si `opts.fix` es verdadero, aplica el fix de los que están en
        `needs-fix`.
      status: passed
      evidence: >-
        core/doctor.ts define DoctorCheck, DOCTOR_CHECKS y
        runDoctorChecks(dir,{fix}); test "runDoctorChecks walks every registered
        check" verifica el recorrido.
      reference: packages/cli/src/core/doctor.ts
      method: automated
    - criterion: >-
        El registro incluye un check `gitignore-convention` cuyo `detect` marca
        `needs-fix` cuando el `.gitignore` del proyecto difiere de
        `mergeKaddoGitignore` del contenido actual, y cuyo `fix` escribe el
        resultado de `mergeKaddoGitignore` (idempotente: re-ejecutar no vuelve a
        cambiar nada).
      status: passed
      evidence: >-
        gitignoreConventionCheck en core/doctor.ts. Tests "detects needs-fix…" e
        "is idempotent…". mergeKaddoGitignore ahora además elimina una línea
        `.kaddo/` suelta para que la migración re-incluya la config.
      reference: packages/cli/src/core/doctor.ts
      method: automated
    - criterion: >-
        `kaddo doctor` (sin `--fix`) es de solo lectura: reporta cada check con
        estado ok o needs-fix y su detalle, sin modificar archivos.
      status: passed
      evidence: >-
        runDoctor solo llama fix si opts.fix; test afirma que el archivo queda
        intacto antes del fix; e2e: exit 1 con drift sin tocar archivos.
      reference: packages/cli/src/commands/doctor.ts
      method: automated
    - criterion: >-
        `kaddo doctor --fix` aplica los fixes idempotentemente e informa por
        check si hubo cambios; una segunda ejecución de `kaddo doctor --fix` no
        reporta más cambios.
      status: passed
      evidence: >-
        Test "is idempotent: a second --fix run reports no change and stays
        healthy" (segunda corrida: status ok, sin fix, archivo igual).
      reference: packages/cli/tests/doctor.test.ts
      method: automated
    - criterion: >-
        El comando `kaddo doctor [--fix] [--json]` queda registrado en
        `index.ts` y un unit test cubre el check de gitignore (detect ok vs
        needs-fix, fix idempotente) y el recorrido del registro.
      status: passed
      evidence: >-
        index.ts registra
        `program.command("doctor").option("--fix").option("--json")`; e2e invoca
        el comando real desde el dist; doctor.test.ts cubre los casos.
      reference: packages/cli/src/index.ts
      method: automated
implementation_status: completed
validation_status: passed
verified_at: '2026-12-27'
completed_at: '2026-12-27'
telemetry_work_item_id: 1fecfe56-9610-4273-ad72-764d98ab08d2
---

# WI-121 — `kaddo doctor`: checks de convención extensibles con fix idempotente

## Actor y outcome

- **Actor:** desarrollador que mantiene un proyecto ya inicializado con Kaddo (mono o multirepo).
- **Outcome observable:** ejecutar `kaddo doctor` **detecta** desviaciones entre el proyecto y
  las convenciones que la versión instalada del CLI espera; `kaddo doctor --fix` las **corrige
  de forma idempotente** sin edición manual y reporta qué cambió. El primer check cubre la
  convención de `.gitignore` del [[WI-120]].

## Comportamiento actual

- No existe comando de migración/diagnóstico de convención. Un proyecto existente solo puede
  adoptar la convención nueva editando `.gitignore` a mano (o re-ejecutando `kaddo init` con
  overwrite, que re-pregunta todo y regenera la config).

## Comportamiento objetivo

- `kaddo doctor` recorre un **registro de checks**. Cada check reporta `ok` o `needs-fix` con
  un detalle legible.
- `kaddo doctor --fix` aplica el fix idempotente de cada check con `needs-fix` y reporta el
  resultado (`changed`/sin cambios) por check.
- v1 incluye el check **`gitignore-convention`**: detecta si el `.gitignore` difiere del
  resultado de `mergeKaddoGitignore(actual)`; el fix escribe el bloque gestionado (allowlist).
- `--json` emite salida máquina-legible (para CI/automatización).

## Entry points / flujo

1. `kaddo doctor [--fix] [--json]` (registrado en `index.ts`, patrón de `init`/`drift`).
2. `runDoctor` carga config (`requireConfig`), corre `runDoctorChecks(dir, { fix })` de
   `core/doctor.ts`, y renderiza el reporte.
3. `core/doctor.ts` define `DoctorCheck { id; title; detect(dir); fix(dir) }` y un registro
   `DOCTOR_CHECKS`. El check de gitignore reusa `mergeKaddoGitignore`.

## Impact analysis / módulos

- **cli** (primary): nuevo `core/doctor.ts` + `commands/doctor.ts` + registro en `index.ts` + test.
- Resto de módulos: no afectados.
- **Documentación:** `CLAUDE.md` / ayuda del comando: cómo migrar un proyecto existente con
  `kaddo doctor --fix` (reemplaza la nota "manual" del WI-120).

## Acceptance Criteria

- Existe en `packages/cli/src/core/doctor.ts` una interfaz de check (`id`, `title`, `detect(dir)`, `fix(dir)`) y un registro `DOCTOR_CHECKS`, con una función `runDoctorChecks(dir, opts)` que ejecuta todos los checks y, si `opts.fix` es verdadero, aplica el fix de los que están en `needs-fix`.
- El registro incluye un check `gitignore-convention` cuyo `detect` marca `needs-fix` cuando el `.gitignore` del proyecto difiere de `mergeKaddoGitignore` del contenido actual, y cuyo `fix` escribe el resultado de `mergeKaddoGitignore` (idempotente: re-ejecutar no vuelve a cambiar nada).
- `kaddo doctor` (sin `--fix`) es de solo lectura: reporta cada check con estado ok o needs-fix y su detalle, sin modificar archivos.
- `kaddo doctor --fix` aplica los fixes idempotentemente e informa por check si hubo cambios; una segunda ejecución de `kaddo doctor --fix` no reporta más cambios.
- El comando `kaddo doctor [--fix] [--json]` queda registrado en `index.ts` y un unit test cubre el check de gitignore (detect ok vs needs-fix, fix idempotente) y el recorrido del registro.

## Validation (cómo probarlo)

- `pnpm --filter @kaddo/cli build` en verde.
- `pnpm exec vitest run packages/cli/tests/doctor.test.ts` (nuevo) en verde.
- Prueba manual: en un repo temporal con `.gitignore` que ignora `.kaddo/` entero → `kaddo doctor`
  reporta `needs-fix`; `kaddo doctor --fix` escribe el bloque allowlist; segunda corrida = sin cambios.

## Out of scope

- Mover `telemetry.consent` fuera de `config.yml` (otro follow-up del WI-120; podría ser un
  futuro check de doctor, pero no en v1).
- Ejecutar operaciones de git (`git add`/commit) desde doctor — ver Open Questions #1.
- Checks de salud no relacionados con convención (dependencias, versiones, etc.).

## Open Questions

1. **¿`doctor --fix` hace `git add` de la config ahora versionable, o solo arregla `.gitignore`
   e informa?** **Propuesta:** solo arreglar `.gitignore` e informar qué archivos quedaron
   versionables (sin mutar el índice de git; el usuario revisa y commitea). Mantiene doctor como
   operación de archivos, predecible y segura.
2. **Exit code para CI.** **Propuesta:** `kaddo doctor` (sin fix) sale con código ≠0 si algún
   check está en `needs-fix` (útil para CI); `--fix` sale 0 si todo quedó corregido.
3. **Tamaño de v1.** **Propuesta:** un solo check real (`gitignore-convention`) bien hecho +
   el framework; no inventar checks adicionales sin necesidad (evitar mega-WI).

## Decisiones confirmadas (2026-12-27)

El usuario aprobó las 3 propuestas:

1. `doctor --fix` **solo arregla `.gitignore`** e informa qué archivos quedaron versionables; no
   ejecuta `git add`/commit (el usuario revisa y commitea).
2. **Exit code:** `kaddo doctor` (sin fix) sale ≠0 si algún check está en `needs-fix`; `--fix`
   sale 0 cuando todo quedó corregido.
3. **v1 acotado:** un solo check real (`gitignore-convention`) + el framework extensible.

## Dependencies

- Reusa `mergeKaddoGitignore` de [[WI-120]] (`packages/cli/src/core/gitignore.ts`). Sin deps externas.

## Learning

El valor de `kaddo doctor` es convertir una migración de convención en un comando idempotente en vez de una edición manual. El patrón que lo hace extensible: un **registro de checks** (`DoctorCheck { id, title, detect, fix }`) que la capa de comando recorre a ciegas — sumar una migración futura (p. ej. mover `telemetry.consent`) es añadir un objeto al array, sin tocar `commands/doctor.ts` ni `index.ts`.

- **El test destapó un bug de [[WI-120]]:** `mergeKaddoGitignore` solo añadía su bloque, pero no eliminaba una línea `.kaddo/` previa. En `.gitignore`, excluir el directorio entero (`.kaddo/`) impide que las negaciones `!.kaddo/config.yml` re-incluyan nada. Sin arreglarlo, `doctor --fix` habría dejado la config igual de ignorada. El fix: el helper ahora elimina líneas sueltas `^\s*\.kaddo/?\s*
# WI-121 — `kaddo doctor`: checks de convención extensibles con fix idempotente

## Actor y outcome

- **Actor:** desarrollador que mantiene un proyecto ya inicializado con Kaddo (mono o multirepo).
- **Outcome observable:** ejecutar `kaddo doctor` **detecta** desviaciones entre el proyecto y
  las convenciones que la versión instalada del CLI espera; `kaddo doctor --fix` las **corrige
  de forma idempotente** sin edición manual y reporta qué cambió. El primer check cubre la
  convención de `.gitignore` del [[WI-120]].

## Comportamiento actual

- No existe comando de migración/diagnóstico de convención. Un proyecto existente solo puede
  adoptar la convención nueva editando `.gitignore` a mano (o re-ejecutando `kaddo init` con
  overwrite, que re-pregunta todo y regenera la config).

## Comportamiento objetivo

- `kaddo doctor` recorre un **registro de checks**. Cada check reporta `ok` o `needs-fix` con
  un detalle legible.
- `kaddo doctor --fix` aplica el fix idempotente de cada check con `needs-fix` y reporta el
  resultado (`changed`/sin cambios) por check.
- v1 incluye el check **`gitignore-convention`**: detecta si el `.gitignore` difiere del
  resultado de `mergeKaddoGitignore(actual)`; el fix escribe el bloque gestionado (allowlist).
- `--json` emite salida máquina-legible (para CI/automatización).

## Entry points / flujo

1. `kaddo doctor [--fix] [--json]` (registrado en `index.ts`, patrón de `init`/`drift`).
2. `runDoctor` carga config (`requireConfig`), corre `runDoctorChecks(dir, { fix })` de
   `core/doctor.ts`, y renderiza el reporte.
3. `core/doctor.ts` define `DoctorCheck { id; title; detect(dir); fix(dir) }` y un registro
   `DOCTOR_CHECKS`. El check de gitignore reusa `mergeKaddoGitignore`.

## Impact analysis / módulos

- **cli** (primary): nuevo `core/doctor.ts` + `commands/doctor.ts` + registro en `index.ts` + test.
- Resto de módulos: no afectados.
- **Documentación:** `CLAUDE.md` / ayuda del comando: cómo migrar un proyecto existente con
  `kaddo doctor --fix` (reemplaza la nota "manual" del WI-120).

## Acceptance Criteria

- Existe en `packages/cli/src/core/doctor.ts` una interfaz de check (`id`, `title`, `detect(dir)`, `fix(dir)`) y un registro `DOCTOR_CHECKS`, con una función `runDoctorChecks(dir, opts)` que ejecuta todos los checks y, si `opts.fix` es verdadero, aplica el fix de los que están en `needs-fix`.
- El registro incluye un check `gitignore-convention` cuyo `detect` marca `needs-fix` cuando el `.gitignore` del proyecto difiere de `mergeKaddoGitignore` del contenido actual, y cuyo `fix` escribe el resultado de `mergeKaddoGitignore` (idempotente: re-ejecutar no vuelve a cambiar nada).
- `kaddo doctor` (sin `--fix`) es de solo lectura: reporta cada check con estado ok o needs-fix y su detalle, sin modificar archivos.
- `kaddo doctor --fix` aplica los fixes idempotentemente e informa por check si hubo cambios; una segunda ejecución de `kaddo doctor --fix` no reporta más cambios.
- El comando `kaddo doctor [--fix] [--json]` queda registrado en `index.ts` y un unit test cubre el check de gitignore (detect ok vs needs-fix, fix idempotente) y el recorrido del registro.

## Validation (cómo probarlo)

- `pnpm --filter @kaddo/cli build` en verde.
- `pnpm exec vitest run packages/cli/tests/doctor.test.ts` (nuevo) en verde.
- Prueba manual: en un repo temporal con `.gitignore` que ignora `.kaddo/` entero → `kaddo doctor`
  reporta `needs-fix`; `kaddo doctor --fix` escribe el bloque allowlist; segunda corrida = sin cambios.

## Out of scope

- Mover `telemetry.consent` fuera de `config.yml` (otro follow-up del WI-120; podría ser un
  futuro check de doctor, pero no en v1).
- Ejecutar operaciones de git (`git add`/commit) desde doctor — ver Open Questions #1.
- Checks de salud no relacionados con convención (dependencias, versiones, etc.).

## Open Questions

1. **¿`doctor --fix` hace `git add` de la config ahora versionable, o solo arregla `.gitignore`
   e informa?** **Propuesta:** solo arreglar `.gitignore` e informar qué archivos quedaron
   versionables (sin mutar el índice de git; el usuario revisa y commitea). Mantiene doctor como
   operación de archivos, predecible y segura.
2. **Exit code para CI.** **Propuesta:** `kaddo doctor` (sin fix) sale con código ≠0 si algún
   check está en `needs-fix` (útil para CI); `--fix` sale 0 si todo quedó corregido.
3. **Tamaño de v1.** **Propuesta:** un solo check real (`gitignore-convention`) bien hecho +
   el framework; no inventar checks adicionales sin necesidad (evitar mega-WI).

## Decisiones confirmadas (2026-12-27)

El usuario aprobó las 3 propuestas:

1. `doctor --fix` **solo arregla `.gitignore`** e informa qué archivos quedaron versionables; no
   ejecuta `git add`/commit (el usuario revisa y commitea).
2. **Exit code:** `kaddo doctor` (sin fix) sale ≠0 si algún check está en `needs-fix`; `--fix`
   sale 0 cuando todo quedó corregido.
3. **v1 acotado:** un solo check real (`gitignore-convention`) + el framework extensible.

## Dependencies

- Reusa `mergeKaddoGitignore` de [[WI-120]] (`packages/cli/src/core/gitignore.ts`). Sin deps externas.

 (sin tocar `.kaddo/*` ni `!.kaddo/...`) al mezclar. Lección: el caso de migración (no solo el de init desde cero) es el que valida de verdad la convención.
- **doctor no muta git:** `--fix` escribe `.gitignore` e informa qué quedó versionable, pero NO hace `git add`. Mantiene el comando como operación de archivos predecible; el usuario revisa y commitea.
- **Exit codes pensados para CI:** `doctor` sin fix sale 1 si hay drift; `--fix` sale 0 si todo quedó sano. Permite usarlo como gate.
- **Follow-up:** mover `telemetry.consent` fuera de `config.yml` encaja natural como un segundo check de doctor.
