---
type: initiative
id: INI-004
title: 'Codebase Maintainability: SonarQube Audit Remediation (#8)'
status: completed
knowledge_level: K2
domains:
  - cli
  - admin
related_capabilities: []
created_at: '2026-12-31'
external_links:
  - 'https://github.com/Kaddo-kdd/kaddo/issues/8'
  - 'https://jnzader.github.io/kaddo/'
candidates:
  - id: MAINT-C1
    title: Refactor renderExplanationHuman (cognitive complexity 210)
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Reduce el hotspot de complejidad más alto del CLI a un nivel mantenible, sin cambiar la salida.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Medium

      **Dependencies:** —


      `renderExplanationHuman` en `packages/cli/src/core/project-explain.ts`
      tiene complejidad cognitiva ~210 (S3776). Extraer helpers por sección del
      explain, preservando exactamente la salida determinista.


      **AC:** función principal < 100 de complejidad; snapshot/salida idéntica;
      suite verde; cobertura del archivo no baja.


      **Validación:** tests existentes de explain + comparación de salida antes/después.
    source_signals:
      - 'issue #8 §6.2 (F09)'
    dependencies: []
  - id: MAINT-C2
    title: Refactor resolveNextStep (cognitive complexity 132)
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Hace mantenible la lógica de "siguiente paso" sin alterar las decisiones de estado.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Medium

      **Dependencies:** —


      `resolveNextStep` en `packages/cli/src/core/next-step.ts` (~132, S3776).
      Extraer la resolución por estado a funciones puras pequeñas.


      **AC:** función principal < 100; mismas decisiones para cada estado;
      suite verde.


      **Validación:** tests de next-step cubriendo cada rama de estado.
    source_signals:
      - 'issue #8 §6.2 (F10)'
    dependencies: []
  - id: MAINT-C3
    title: Refactor renderUnderstand (cognitive complexity 129)
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Simplifica el render del understand sin cambiar el documento generado.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Medium

      **Dependencies:** —


      `renderUnderstand` en `packages/cli/src/templates/understand-template.ts`
      (~129, S3776). Extraer secciones del template a helpers.


      **AC:** función principal < 100; salida idéntica; suite verde.


      **Validación:** tests del template understand + diff de salida.
    source_signals:
      - 'issue #8 §6.2 (F11)'
    dependencies: []
  - id: MAINT-C4
    title: Refactor remaining complexity hotspots (guard, context-pack, understand command)
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Cierra el resto de funciones > 100 de complejidad reportadas por el audit.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Low

      **Dependencies:** —


      Resto de hotspots > 100: `commands/guard.ts` (~113),
      `templates/context-pack-template.ts` (~112), `commands/understand.ts`
      (~106). Agrupados por ser menores y similares.


      **AC:** cada función < 100; comportamiento idéntico; suite verde.


      **Validación:** tests de guard / context-pack / understand.
    source_signals:
      - 'issue #8 §6.2'
    dependencies: []
  - id: MAINT-C5
    title: Admin accessibility — shared Drawer + stable list keys
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Accesibilidad consistente en Admin y listas con keys estables (sin warnings de React).'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Medium

      **Dependencies:** —


      Componente Drawer accesible compartido (S1082/S6819/S6847) reutilizado por
      las vistas de Admin, keys estables en ~45 listas, y `jsx-a11y` como gate de
      lint. Solo `packages/admin`.


      **AC:** reglas a11y S1082/S6819/S6847 resueltas; keys estables; `jsx-a11y`
      pasa en lint; sin regresión visual/funcional; suite verde.


      **Validación:** lint con jsx-a11y + tests de componentes de Admin.
    source_signals:
      - 'issue #8 Ola 4'
    dependencies: []
  - id: MAINT-C6
    title: Explicit sort() comparators (S2871), determinism-preserving
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Comparadores explícitos para claridad/lint, sin cambiar el orden determinista actual.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Low

      **Dependencies:** —


      Añadir comparadores explícitos a los `sort()` sin comparador (S2871). Hoy
      son sorts de strings (ya deterministas), así que esto es claridad/lint, NO
      un fix de determinismo. **Cuidado:** casos como `[...map.entries()].sort()`
      o `[a, b].sort()` ordenan tuplas/arrays — un comparador ingenuo cambiaría
      el comportamiento; deben ser tuple-aware y preservar el orden actual.


      **AC:** S2871 resuelto; orden de salida idéntico (verificado por tests de
      IDs/exports/MCP listings); suite verde.


      **Validación:** tests de audit-report / okf export / discovery / mcp project.
    source_signals:
      - 'issue #8 §5 (S2871)'
    dependencies: []
  - id: MAINT-C7
    title: Mechanical style codemods (S7778, S6759, S7781, S3358, S4624, S1128)
    type: chore
    suggested_knowledge_level: K1
    expected_value: 'Elimina ~1.000 issues mecánicos de estilo que inflan el conteo sin riesgo estructural.'
    notes: >-
      **Type:** Chore

      **Knowledge Level:** K1

      **Priority:** Low

      **Dependencies:** —


      Codemods por lotes: S7778 (push consecutivos, ~568), S6759 (~165), S7781
      (~85), S3358 (ternarios anidados, ~124), S4624 (~62), S1128 (~24). Aplicar
      por batches pequeños y verificables.


      **AC:** reglas resueltas; sin cambio de comportamiento; suite verde por batch.


      **Validación:** suite completa + lint tras cada batch.
    source_signals:
      - 'issue #8 Ola 5'
    dependencies: []
  - id: MAINT-C8
    title: defineModule factory to remove modules/*.ts duplication
    type: refactor
    suggested_knowledge_level: K2
    expected_value: 'Reduce duplicación en los módulos sin cambiar el registro ni su comportamiento.'
    notes: >-
      **Type:** Refactor

      **Knowledge Level:** K2

      **Priority:** Low

      **Dependencies:** —


      Factory `defineModule` para la duplicación repetida en
      `packages/cli/src/modules/*.ts`, manteniendo el registry como fuente de verdad.


      **AC:** módulos definidos vía factory; registry y comportamiento idénticos;
      suite verde.


      **Validación:** tests de módulos + discovery.
    source_signals:
      - 'issue #8 Ola 5'
    dependencies: []
horizon: next
priority: medium
---

# Codebase Maintainability: SonarQube Audit Remediation (#8)

## Goal

Atender las **olas 4 y 5** de la auditoría estática externa de SonarQube (issue
#8): reducir la complejidad cognitiva de los hotspots del CLI, mejorar la
accesibilidad de Admin, y aplicar los codemods mecánicos — todo **sin cambiar el
comportamiento observable** del toolkit.

## Expected Value

Mejor mantenibilidad y legibilidad del código, menos ruido en el análisis
estático, y accesibilidad consistente en Admin, preservando el determinismo y la
cobertura actuales (~71% statements / 78% branches, medidos tras la Ola 2).

## Scope

- **Ola 4 — Complejidad y a11y:** refactor de las funciones con complejidad
  cognitiva > 100 (`renderExplanationHuman` 210, `resolveNextStep` 132,
  `renderUnderstand` 129, y el resto en `guard`, `context-pack`, `understand`);
  Drawer accesible compartido y keys estables en Admin (MAINT-C1..C5).
- **Ola 5 — Codemods y dedup:** comparadores `sort()` explícitos
  (determinism-preserving), codemods mecánicos de estilo, y factory
  `defineModule` (MAINT-C6..C8).

## Out of Scope

- **Ola 1** (CI modular reusable + branch protection) — toca el pipeline y es
  config de admin; se decidirá aparte.
- **Ola 2 → SonarCloud** — la subida de lcov y el quality gate de código nuevo
  requieren crear la org/proyecto SonarCloud + `SONAR_TOKEN` (acción del dueño).
  El tooling de coverage local ya se entregó.
- **Ola 3** (CodeQL + Trivy + dependency-review) — **ya entregada** y en verde en
  `main`. El triage ReDoS de los 76 regex (S8786) queda como seguimiento aparte.
- Reescritura de la lógica de negocio: estos son refactors de forma, no de
  comportamiento.

## Success Criteria

- **SC-01:** todas las funciones objetivo quedan por debajo de 100 de complejidad
  cognitiva (S3776), con salida idéntica verificada por tests.
- **SC-02:** las reglas a11y de Admin (S1082/S6819/S6847) resueltas y `jsx-a11y`
  activo como gate de lint.
- **SC-03:** S2871 (`sort()`) resuelto con comparadores explícitos que preservan
  el orden determinista actual (verificado en IDs/exports/MCP listings).
- **SC-04:** las reglas mecánicas (S7778/S6759/S7781/S3358/S4624/S1128) resueltas.
- **SC-05:** sin regresión — suite completa verde y cobertura no inferior a la
  línea base en cada Work Item.

## Dependencies

- Olas 2 (coverage local) y 3 (security CI) ya entregadas en `main` — dan la red
  de seguridad (cobertura medible + SAST/SCA) para refactorizar con confianza.
- Origen: issue #8 (auditoría SonarQube de @JNZader) — ver `external_links`.

## Work Item Candidates

| ID | Ola | Candidato | Tipo | KL |
|---|---|---|---|---|
| MAINT-C1 | 4 | Refactor `renderExplanationHuman` (210) | refactor | K2 |
| MAINT-C2 | 4 | Refactor `resolveNextStep` (132) | refactor | K2 |
| MAINT-C3 | 4 | Refactor `renderUnderstand` (129) | refactor | K2 |
| MAINT-C4 | 4 | Resto de hotspots > 100 (guard/context-pack/understand) | refactor | K2 |
| MAINT-C5 | 4 | Admin a11y — Drawer compartido + keys estables | refactor | K2 |
| MAINT-C6 | 5 | Comparadores `sort()` explícitos (determinism-preserving) | refactor | K2 |
| MAINT-C7 | 5 | Codemods mecánicos de estilo | chore | K1 |
| MAINT-C8 | 5 | Factory `defineModule` (dedup módulos) | refactor | K2 |

Cada candidato tiene ACs independientes y se materializa como un Work Item por
separado (evitar mega-WIs). Los refactors de complejidad son independientes entre
sí; los codemods se aplican por lotes verificables.

## Open Questions

- ¿Objetivo de complejidad exacto por función (umbral < 100, o más estricto)?
- ¿`jsx-a11y` como gate bloqueante en CI desde ya, o primero en modo aviso?
- ¿Se agrupan los codemods mecánicos (MAINT-C7) en un solo WI por lotes, o uno
  por regla?

## Implementation Status (2026-12-31)

**Entregado** (branch `feat/ini-004-waves-4-5`, verificado byte-a-byte + suite
completa 2497 tests verde):

| ID | Commit | Resultado |
|---|---|---|
| MAINT-C1 | `0bc0f98` | `renderExplanationHuman` (210) → ~24 helpers de sección; `kaddo explain --for human` byte-idéntico. |
| MAINT-C2 | `542b947` | `resolveNextStep` (132) → 3 resolvers por fase (poc/module/delivery); explain+understand byte-idénticos. |
| MAINT-C3 | `70ca7a6` | `renderUnderstand` (129) → 13 helpers de sección; `.kaddo/understand.md` byte-idéntico. |
| MAINT-C4 | `0c2637a` | Resto de hotspots: `context-pack-template`, `runUnderstand` (`printPhaseGuidance`) y `runGuard` (4 helpers extraídos); salidas byte-idénticas. |
| MAINT-C6 | `93a2903` | Comparador explícito determinism-preserving en los 51 `sort()` (S2871) de cli/mcp/admin; replica `String(x)` por code-units — orden idéntico. |
| MAINT-C8 | `9ee5498` | Factory `defineModule` deriva `configKey` de `name`; 14 módulos dejan de repetir la línea; configKeys idénticos. |

**MAINT-C5 y MAINT-C7 — entregados posteriormente** en sus propios PRs (#25 y
#27). Ya no queda nada diferido de esta iniciativa; el detalle de cada uno sigue
abajo.

**Entregado** (MAINT-C7, PR #27, branch `chore/ini-004-maint-c7-sonarjs-codemods`;
suite completa 2497 passed / 7 skipped verde por lote, sin nuevos errores `tsc`):

| Regla | Commit | Resultado |
|---|---|---|
| deps | `6f599a3` | `eslint-plugin-sonarjs` añadido como devDependency (detección). |
| S7778 | `dd14624` | 586 `push()` consecutivos fusionados vía codemod AST (receptor Identifier/`this`/cadena; preserva orden de evaluación). |
| S7781 | `b0bc3f2` | `replace(/…/g, …)` → `replaceAll` donde el patrón es global literal. |
| S1128 | `fd504eb` | Imports/código muerto sin usar eliminados. |
| S4624 | `fb910e7` | 71 template literals anidados → concatenación de strings (valor idéntico). |
| S3358 | `2c2b2fa`, `7c0cbe1` | Ternarios anidados genuinos → `if/else`/helpers preservando valor y laziness; los 46 comparadores `sort()` de MAINT-C6 se dejan intactos (determinismo publicado). |

Alcance acotado a `cli`/`mcp`/`admin-server`/`integrations` (`src`). **S6759**
(`prefer-read-only-props`) es solo-React/`.tsx` → territorio de Admin (MAINT-C5),
fuera de este PR. Reglas S7778/S7781 viven en `eslint-plugin-unicorn` (ESLint 9
flat), aplicadas con tooling aislado no comiteado; S3358/S4624/S1128 vía
`eslint-plugin-sonarjs`. No se bumpeó versión ni se publicó release.

### MAINT-C5 (Admin a11y) — Entregado (2026-12-31)

Entregado en su propio PR (rama `feat/maint-c5-admin-a11y`), alcance **solo
`packages/admin`**. Verificado con `pnpm --filter @kaddo/admin build`
(`tsc -b && vite build`, typecheck incluido) + 97 tests unitarios de Admin verdes
+ el gate `jsx-a11y` limpio. Sin cambios de dependencias de runtime.

**1. `Drawer` accesible compartido.** Nuevo `src/components/Drawer.tsx`:
`role="dialog"` + `aria-modal` + nombre accesible (`aria-label`/`aria-labelledby`),
focus-trap sobre los focusables del panel (foco al montar, restaurado al
desmontar), cierre con Escape, y cierre por clic-fuera mediante un `<button>` de
backdrop real (`tabIndex=-1`, fuera del orden de tabulación) en lugar de un
`<div>` con `onClick`. Así ninguna interacción recae sobre un elemento no
interactivo — resuelve S1082 (eventos de ratón sin teclado), S6847 (handlers en
no interactivos) y mantiene un `role` de diálogo correcto y no redundante (S6819).
Migrados a `Drawer`: `EvidenceDrawer`, `AssignmentDialog`, `ConfirmDialog`, los
diálogos de `InitiativeCandidates` (3), `InitiativeCompletion` (2),
`PlanningCompletion`, `PlanningInsights` (AttentionExplorer), `PlanningManage`
(primitiva local `Drawer` + `ConfirmBox`), `MermaidDiagram` (overlay fullscreen,
conservando su `createPortal`) y el diálogo de edición de `InitiativeDetail`
(descubierto por grep, no estaba en la lista original). Se eliminaron los
`overlay`/focus-trap/Escape duplicados en cada sitio.

**2. Gate de lint `jsx-a11y` — decisión de alcance.** El lint raíz
(`eslint packages --ext .ts`) nunca cubrió `.tsx`, así que el Admin jamás se había
lint-eado; activar el config raíz sobre `.tsx` expondría cientos de hallazgos NO
a11y de golpe. Decisión: **gate a11y-only y aislado**. Se añade
`packages/admin/.eslintrc.a11y.cjs` que extiende **solo** `plugin:jsx-a11y/recommended`,
y el script `pnpm --filter @kaddo/admin lint:a11y` lo corre con
`--no-eslintrc --config` sobre `src/**/*.tsx`. Al estar aislado: (a) no hereda las
reglas TypeScript del raíz, (b) no cambia cómo el lint raíz trata los `.ts` de
Admin. `eslint-plugin-react-hooks` se registra con **todas sus reglas apagadas**,
solo para que resuelvan las directivas `// eslint-disable-next-line
react-hooks/exhaustive-deps` ya presentes en el árbol. Ampliar el lint de `.tsx`
al conjunto completo de reglas es un esfuerzo aparte (junto a MAINT-C7). DevDeps
de Admin añadidas: `eslint`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`,
`@typescript-eslint/parser`. Hallazgos a11y fuera de los drawers también resueltos
para dejar el gate verde: `<a onClick>`/`<div onClick>` → `<button>`
(MilestonesTracking, Overview, Planning), `label` sin control asociado
(`htmlFor`/`id` en AuditCompare, Integrations), `autoFocus` eliminado
(PlanningManage, Deprecations, Initiatives), `tabIndex` no interactivo
(ConsolidationReport).

**3. Keys estables — solo donde hay id único claro.** Reemplazados `key={i}` por
una identidad real donde existe: `c.criterion` (criterios de outcome en
InitiativeCompletion, MilestonesTracking, PlanningCompletion), `c.text` (ACs),
`${m.id}:${m.environment}` (migraciones), `${n.rel}-${n.id}` (nodos de
SystemDetails), `${l.integration}:${l.externalId}` (external links). **No se
forzaron keys inventadas:** los arrays de primitivos (reasons/warnings/blockers/
changedPaths/evidence/notEvaluated/scopeUnknowns…), los hallazgos sin id
(level + mensaje libre) y las filas reordenables con id editable de
`PlanningManage` conservan `key={i}` — anotado inline en los casos de objetos y
aquí para los de primitivos.

## Learning

**Entregado (2026-12-31).** Los 8 candidatos (MAINT-C1..C8) quedaron entregados,
verificados y publicados en npm, en dos releases:

- **v3.167.0** — C1-C4 (hotspots de complejidad cognitiva S3776 descompuestos en
  helpers por sección/fase), C6 (51 comparadores `sort()` explícitos
  determinism-preserving, S2871) y C8 (factory `defineModule` que deriva
  `configKey`).
- **v3.168.0** — C5 (Drawer accesible compartido + gate `jsx-a11y` + keys
  estables en Admin) y C7 (codemods mecánicos SonarJS: S7778/S7781/S1128/S4624 y
  los ternarios S3358 genuinos).

**Verificación clave:** todos los refactors se validaron **byte-a-byte** (salida
de `kaddo explain/understand/context` idéntica) y/o con la suite completa estable
en **2497 passed / 7 skipped** en cada lote. El triage **ReDoS (S8786)** se cerró
aparte con **0 vulnerabilidades** (ver `../../tech/security/redos-triage-s8786.md`).

**Qué funcionó.** Dividir las olas en candidatos independientes materializados
como Work Items/PRs separados (C5 y C7 en paralelo, en sesiones propias) evitó
mega-cambios y mantuvo cada diff revisable. El comparador universal
`String(x)`-based para C6 permitió un codemod de 51 sitios provablemente
equivalente al orden por defecto.

**Fricciones / aprendizajes.**
- **Checkout compartido entre sesiones paralelas:** C5 y C7 compartieron el mismo
  working tree; las ediciones de C5 se "filtraron" como strays al árbol de C7,
  contaminando su `pnpm-lock.yaml` (incluyó devDeps de Admin que no estaban en su
  `package.json`) y rompiendo toda la CI con `ERR_PNPM_OUTDATED_LOCKFILE`. Lección:
  trabajo paralelo que toca dependencias necesita **worktrees aislados**. Se
  resolvió integrando ambos PRs en un worktree limpio y **regenerando el lockfile
  una sola vez**.
- **`eslint-plugin-jsx-a11y` / `.tsx` nunca se lint-eaban** (el lint raíz es
  `eslint packages --ext .ts`); C5 añadió un gate a11y-only **aislado** en vez de
  activar el lint completo de Admin de golpe.
- **`dependency-review` fallaba por el Dependency graph apagado** (ambiental); se
  hizo no bloqueante (PR #26) en vez de bloquear PRs por un ajuste de owner.

**Out of scope (acciones de owner) → seguimiento en issue #29:** branch
protection, CI modular reusable, subida a SonarCloud (`SONAR_TOKEN`) y activar el
Dependency graph. No son código; requieren acceso de admin/cuenta.
