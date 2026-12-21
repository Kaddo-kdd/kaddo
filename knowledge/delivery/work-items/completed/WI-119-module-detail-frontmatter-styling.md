---
type: bugfix
id: WI-119
title: Module detail — render doc frontmatter as a tidy metadata row
knowledge_level: K1
status: completed
phase: now
priority: low
domains:
  - Tech
code:
  - packages/admin/src/lib/markdown-frontmatter.ts
  - packages/admin/src/routes/ModuleDetail.tsx
  - packages/admin/tests/markdown-frontmatter.test.ts
created_at: '2026-12-21'
source: manual
affected_modules:
  - admin
source_signals:
  - >-
    Feedback de usuario (multirepo oferti): en la vista de detalle de módulo
    (WI-118), el frontmatter YAML de cada doc (type/scope/module_id/…) se ve
    desordenado, renderizado como un párrafo amontonado al inicio.
scope_confidence:
  level: high
  reasons:
    - >-
      Defecto visual localizado y de causa raíz clara: los docs de módulo
      (`module-context.md`, `current-state.md`, `codebase.md`) empiezan con un
      bloque de frontmatter YAML (`---`…`---`); `MarkdownRenderer` no lo separa,
      así que react-markdown pinta `---` como regla horizontal y las líneas
      `key: value` como un párrafo corrido ("type: module-context scope: module
      module_id: …").
    - >-
      Cambio aislado al frontend (admin), aditivo: una función pura
      `splitFrontmatter` en `src/lib/` + su uso en `ModuleDetail.tsx` (WI-118).
      Sin backend, sin tocar el endpoint ni el contenido de los docs.
    - >-
      Testeable: la lógica de parseo se extrae a
      `src/lib/markdown-frontmatter.ts` y se cubre con un unit test, siguiendo
      el patrón `src/lib` + `tests/` de admin.
surfaces:
  product-ui: affected
  frontend: affected
  backend: not-applicable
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
    admin:
      role: primary
      status: completed
      changed_paths:
        - packages/admin/src/lib/markdown-frontmatter.ts
        - packages/admin/src/routes/ModuleDetail.tsx
        - packages/admin/tests/markdown-frontmatter.test.ts
      validations:
        - command: pnpm exec vitest run packages/admin/tests/markdown-frontmatter.test.ts
          status: passed
          reason: '4/4: split+orden+cuerpo limpio; sin frontmatter; BOM/CRLF; líneas sin ":".'
        - command: pnpm --filter @kaddo/admin build
          status: passed
          reason: 'tsc -b estricto + vite en verde.'
  ac_verifications:
    - criterion: 'El frontmatter YAML inicial de un doc de módulo se separa del cuerpo con `splitFrontmatter`, que devuelve los pares `key: value` en orden y el cuerpo restante; ya no se renderiza como párrafo amontonado.'
      status: passed
      evidence: 'splitFrontmatter (src/lib/markdown-frontmatter.ts) matchea el bloque ^---\n…\n--- y devuelve {meta: [k,v] en orden, body}. Test "splits a leading frontmatter block..." afirma meta ordenado y body que empieza en "# Module Context" y no contiene "type: module-context".'
      reference: 'packages/admin/src/lib/markdown-frontmatter.ts'
      method: automated
    - criterion: 'En la vista de detalle, el frontmatter se muestra como una fila compacta de metadatos (clave atenuada + valor en mono) y el cuerpo del doc se renderiza limpio desde su encabezado, en los tres docs (module-context, current-state, codebase).'
      status: passed
      evidence: 'ModuleDetail.tsx: DocSection llama splitFrontmatter(doc.content) y renderiza <Frontmatter meta> (chips: clave en --foreground-muted + valor .font-mono) + <MarkdownRenderer content={body}>. Aplica a los 3 DocSection (module-context/current-state/codebase). admin build (tsc -b estricto) en verde.'
      reference: 'packages/admin/src/routes/ModuleDetail.tsx'
      method: manual
    - criterion: 'Un doc sin frontmatter se renderiza sin cambios; `splitFrontmatter` tolera BOM inicial, finales de línea CRLF, y descarta líneas sin `:`.'
      status: passed
      evidence: 'Tests "returns the content unchanged when there is no frontmatter", "tolerates a leading BOM and CRLF line endings", "ignores frontmatter lines without a colon and trims whitespace" — todos verdes.'
      reference: 'packages/admin/tests/markdown-frontmatter.test.ts'
      method: automated
    - criterion: 'Cobertura de prueba: unit test de `splitFrontmatter` (con frontmatter, sin frontmatter, BOM/CRLF, líneas inválidas) y build de admin (tsc -b estricto + vite) en verde; cambio aislado al frontend.'
      status: passed
      evidence: 'markdown-frontmatter.test.ts (4 tests) verde; pnpm --filter @kaddo/admin build verde. Solo cambia frontend (admin); sin backend ni endpoint.'
      reference: 'packages/admin/tests/markdown-frontmatter.test.ts'
      method: automated
---

# Module detail — render doc frontmatter as a tidy metadata row

> En la vista de detalle de módulo (WI-118), probada en el multirepo real `oferti`, el frontmatter YAML al inicio de cada doc (`type: module-context scope: module module_id: oferti_scraping …`) se renderiza como un párrafo amontonado y se ve desordenado.

## Outcome

- **Actor:** usuario que ve el contexto/arquitectura de un módulo en Kaddo Admin.
- **Outcome observable:** el frontmatter de cada doc se muestra como una **fila compacta y legible de metadatos**, y el cuerpo del doc arranca limpio en su encabezado — sin el bloque amontonado.

## Problem

_Expected value:_ El detalle de módulo se lee ordenado: los metadatos del doc son identificables de un vistazo y el contenido empieza en su título.

Los docs de módulo (`knowledge/tech/module/module-context.md`, `current-state.md`, `codebase.md`) empiezan con frontmatter YAML. `MarkdownRenderer` lo pasa tal cual a react-markdown, que interpreta `---` como regla horizontal y el resto como un párrafo corrido de `key: value`, dando una cabecera desordenada.

## Current behavior

- `ModuleDetail.tsx` (WI-118) pasa `doc.content` completo a `MarkdownRenderer`.
- El frontmatter se renderiza como texto plano amontonado al inicio de cada sección de doc.

## Target behavior

- Una función pura `splitFrontmatter(md)` (`src/lib/markdown-frontmatter.ts`) separa el bloque `---`…`---` inicial en pares `key: value` (orden preservado) + el cuerpo restante.
- `ModuleDetail.tsx` renderiza el frontmatter como una **fila de chips de metadatos** (clave en `--foreground-muted` + valor en mono) y pasa solo el cuerpo a `MarkdownRenderer`.
- Docs sin frontmatter se renderizan sin cambios; el parseo tolera BOM inicial, CRLF y líneas sin `:`.

## Entry points & end-to-end flow

- `ModuleDetail.tsx` → `DocSection` → `splitFrontmatter(doc.content)` → `<Frontmatter meta={…} />` + `<MarkdownRenderer content={body} />`.

## Impact & module coverage

- `admin` (affected): nueva `src/lib/markdown-frontmatter.ts`, uso en `ModuleDetail.tsx`, test nuevo.
- Sin impacto en backend, endpoint ni contenido de los docs.

## Acceptance Criteria

- [ ] El frontmatter YAML inicial de un doc de módulo se separa del cuerpo con `splitFrontmatter`, que devuelve los pares `key: value` en orden y el cuerpo restante; ya no se renderiza como párrafo amontonado.
- [ ] En la vista de detalle, el frontmatter se muestra como una fila compacta de metadatos (clave atenuada + valor en mono) y el cuerpo del doc se renderiza limpio desde su encabezado, en los tres docs (module-context, current-state, codebase).
- [ ] Un doc sin frontmatter se renderiza sin cambios; `splitFrontmatter` tolera BOM inicial, finales de línea CRLF, y descarta líneas sin `:`.
- [ ] Cobertura de prueba: unit test de `splitFrontmatter` (con frontmatter, sin frontmatter, BOM/CRLF, líneas inválidas) y build de admin (tsc -b estricto + vite) en verde; cambio aislado al frontend.

## Validation (cómo probar)

- **Unit:** `packages/admin/tests/markdown-frontmatter.test.ts` — 4 casos (split + orden + cuerpo limpio; sin frontmatter; BOM/CRLF; líneas sin `:`).
- **Manual (oferti):** detalle de `oferti_scraping` → el bloque `type/scope/module_id/…` se ve como chips de metadatos y el cuerpo arranca en `# Module Context`.
- **Global:** `pnpm --filter @kaddo/admin build` (tsc -b estricto), `pnpm test`.

## Definition of Done

- Las 4 ACs verificadas con evidencia; unit test verde; build de admin en verde; Learning capturado al completar.

## Resolved decisions

- **Mostrar vs. ocultar el frontmatter:** se **muestra** como metadatos (no se descarta), para no perder la procedencia (`generated_by`, `refined_by`, `template_version`), pero en formato compacto y legible.
- **Dónde parsear:** en el frontend (`src/lib`), no en el backend, porque el endpoint debe seguir devolviendo el contenido completo del doc; la presentación es responsabilidad de la UI.

## Out of scope

- Parsear YAML completo (anidado, listas): basta el bloque plano `key: value` de estos docs.
- Cambiar `MarkdownRenderer` para todos los usos (otros consumidores no tienen frontmatter).
- Generar o editar el frontmatter de los docs.

## Dependencies

- Construye sobre la vista de detalle de [[WI-118]].

## Learning

Pulido de bajo riesgo sobre lo recién salido en [[WI-118]]: `MarkdownRenderer` no separa frontmatter, así que cualquier markdown con bloque `---`…`---` lo pinta como párrafo corrido. La solución correcta vive en la **presentación** (frontend), no en el backend: el endpoint sigue devolviendo el doc completo; la UI decide cómo mostrar los metadatos.

- **Función pura testeable:** extraer `splitFrontmatter` a `src/lib/markdown-frontmatter.ts` (en vez de dejarla inline en el componente) permite cubrirla con unit test — patrón `src/lib` + `tests/` de admin. Casos que importan: BOM inicial, CRLF, líneas sin `:`.
- **No descartar metadatos:** mostrar el frontmatter como chips (en vez de ocultarlo) conserva procedencia (`generated_by`, `refined_by`, `template_version`) sin ensuciar la lectura.
- **Seguimiento posible:** si más vistas renderizan docs con frontmatter, valdría centralizar el split en `MarkdownRenderer` (hoy fuera de alcance porque otros consumidores no tienen frontmatter).
