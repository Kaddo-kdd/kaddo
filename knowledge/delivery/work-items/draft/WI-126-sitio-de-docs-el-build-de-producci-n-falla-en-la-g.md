---
type: bugfix
id: WI-126
title: >-
  Sitio de docs: el build de producción falla en la generación estática
  (nanoid/non-secure sin export default)
status: draft
work_type: bugfix
knowledge_level: K2
created_at: '2027-01-02'
source:
  type: chat
  imported_at: '2027-01-02'
  source_format: kaddo-frontmatter
  source_hash: 88da262328932c0ee3063172b77343b39c349dc6bbe836700b1b0a5091c47f09
  inferred: false
generated_by: kaddo-admin
affected_modules:
  - docs
refined_by: work-item-agent
refined_at: '2027-01-02'
code:
  - apps/docs/**
  - pnpm-workspace.yaml
  - package.json
scope_confidence:
  level: high
  reasons:
    - >-
      Causa raíz confirmada por inspección: postcss importa
      `nanoid/non-secure` (require con named), la build ESM de
      `nanoid/non-secure` solo exporta nombres (sin default) y el bundle SSR de
      cada página la importa estilo-default.
    - >-
      El único dependiente de `nanoid` es `postcss`; hay dos versiones
      (3.3.12 y 3.3.19) por dos `postcss` (8.5.15 vía expressive-code/starlight,
      8.5.28 vía vite6/astro).
    - >-
      El arreglo mínimo exacto (override / dedupe / ssr.noExternal / upgrade)
      debe validarse dejando `astro build` en verde sin regresión.
summary: >-
  **Problema:** `astro build` en `apps/docs` (Astro 5.18.2 + Starlight) **falla
  en la fase "generating static routes"** con el error:
telemetry_work_item_id: 788426d9-3153-48cc-b998-95f9792a46cf
original_snapshot:
  title: >-
    Sitio de docs: el build de producción falla en la generación estática
    (nanoid/non-secure sin export default)
  description: >-
    **Problema:** `astro build` en `apps/docs` (Astro 5.18.2 + Starlight)
    **falla en la fase "generating static routes"** con el error:
  type: bugfix
  status: draft
---

# Sitio de docs: el build de producción falla en la generación estática (nanoid/non-secure sin export default)

## Problema y Resultado Esperado

**Problema:** `astro build` en `apps/docs` (Astro 5.18.2 + Starlight) **falla en la fase "generating
static routes"** con el error:

```
The requested module 'nanoid/non-secure' does not provide an export named 'default'
  Location: node_modules/.pnpm/astro@5.18.2_.../astro/dist/core/build/pipeline.js:221:15
```

El paso de Vite (client build) **sí** compila; el crash ocurre al renderizar las rutas estáticas y
tumba la generación de **todas** las páginas por igual: `find dist -name index.html` → **0 páginas**.
Es un problema de resolución de dependencias (interop ESM/CJS: se importa `nanoid/non-secure` como
`default` pero el módulo instalado solo expone exports con nombre), **no** causado por el contenido.
`astro sync` (validación de colecciones + tipos) funciona sin error.

**Impacto:** el sitio de documentación **no se puede construir ni desplegar** en su estado actual.
Es pre-existente (no introducido por WI-123; se detectó al publicar el apartado de Kaddo Desktop).

**Resultado Esperado:** `astro build` en `apps/docs` completa sin errores y genera todas las páginas
(incluido el nuevo apartado de Kaddo Desktop), de modo que el sitio vuelve a ser desplegable.

## Comportamiento actual vs objetivo

- **Actual:** `astro build` aborta en "generating static routes"; `dist/` queda sin HTML de páginas.
- **Objetivo:** `astro build` termina en verde; `dist/` contiene las páginas esperadas (EN + ES).

## Superficies y Módulos

- **Afectado — `docs` (`apps/docs`):** cadena de dependencias de build (astro/vite SSR) y/o la
  resolución de `nanoid`/`postcss` del workspace. El arreglo aterriza aquí o en la resolución raíz.
- **Revisado (posible punto de arreglo) — raíz del workspace:** `pnpm-workspace.yaml` / `package.json`
  raíz, si el arreglo es un `pnpm.overrides`/dedupe de `nanoid` o `postcss`.
- **Revisado, no afectado:** el contenido de las páginas (valida con `astro sync`); el resto de
  paquetes del monorepo.
- **No aplicable:** la app Kaddo Desktop (WI-123) y los demás módulos de producto.

## Nivel de Conocimiento

K2 — contenido a nivel de módulo/build: resolución de dependencias e interop ESM/CJS bajo Astro/Vite;
no requiere rediseño de sistema.

## Causa Raíz (confirmada por inspección)

Cadena de evidencia en el árbol instalado:

1. El único dependiente de `nanoid` es **`postcss`**, que hace
   `let { nanoid } = require('nanoid/non-secure')` (CJS, named) en `postcss/lib/input.js`
   (confirmado en `postcss@8.5.15` y `postcss@8.5.28`).
2. `nanoid/non-secure` es **dual**; su build **ESM** (`nanoid/non-secure/index.js`) hace
   `export { nanoid, customAlphabet }` — **no exporta `default`**.
3. Al construir el **bundle SSR** de cada página, `nanoid` queda externalizado y el `require` de
   postcss se interopera como **import por defecto** (`import X from 'nanoid/non-secure'` → `X.nanoid`,
   estilo CJS). Cuando Node resuelve la **build ESM** (sin `default`), el `import()` dinámico de Astro
   (`core/build/pipeline.js:221`, que importa el entry SSR de cada ruta) lanza
   *"does not provide an export named 'default'"*, y aborta la generación de **todas** las rutas.
4. Agravante: hay **dos** versiones de `nanoid` (3.3.12 y 3.3.19) por dos `postcss` en el árbol
   (8.5.15 vía `expressive-code`/`@astrojs/starlight`; 8.5.28 vía `vite@6`/`astro`).

## Opciones de Arreglo (candidatas — la implementación elige la mínima y validada)

1. **`ssr.noExternal`** en `astro.config.mjs`/Vite para `postcss` (o `nanoid`), de modo que el interop
   se resuelva en build-time (CJS real) y no como import ESM en runtime.
2. **Unificar la resolución** vía `pnpm.overrides` a una sola versión de `postcss`/`nanoid` con interop
   sano (eliminando el duplicado), documentando el porqué.
3. **Actualizar** `astro`/`@astrojs/starlight` (y/o `postcss`) a versiones donde el interop ya esté
   resuelto.

Preferir la opción más mantenible que deje `astro build` en verde; evitar parches frágiles. No
debilitar la política de supply-chain (`blockExoticSubdeps`) para lograrlo.

## Criterios de Aceptación

- **AC-01:** `astro build` en `apps/docs` finaliza con éxito (exit 0), sin el error de
  `nanoid/non-secure`, y completa la fase "generating static routes".
- **AC-02 (end-to-end):** `dist/` contiene las páginas esperadas — incluidas `dist/desktop/index.html`
  (EN) y `dist/es/desktop/index.html` (ES) — y `find dist -name index.html` es > 0.
- **AC-03:** `astro sync` sigue pasando (sin regresión de contenido/tipos).
- **AC-04:** No se debilita ninguna política de seguridad/supply-chain (`blockExoticSubdeps`);
  cualquier `override`/cambio de resolución queda justificado y documentado.
- **AC-05:** Idealmente una sola versión de `nanoid` resuelta (sin el duplicado 3.3.12/3.3.19), o se
  documenta por qué se conserva el duplicado si el arreglo no lo requiere.
- **AC-06:** Si hay pipeline de deploy del sitio, queda verde (o se documenta el paso manual).

## Cómo Reproducir

1. `cd apps/docs`
2. `astro build` → falla en "generating static routes" con el error de `nanoid/non-secure`.
3. `find dist -name index.html | wc -l` → 0.
4. `astro sync` → pasa (aísla el fallo al render de rutas, no al contenido).

## Validación (cómo probar)

1. `cd apps/docs && astro build` → exit 0, sin el error; "generating static routes" completa.
2. `find dist -name index.html | wc -l` → > 0; existen `dist/desktop/index.html` y
   `dist/es/desktop/index.html`.
3. `astro sync` → sin errores (sin regresión de contenido/tipos).
4. `pnpm -C apps/docs why nanoid` → la resolución queda como se documentó en el arreglo (idealmente
   una sola versión).
5. Revisar que no se tocó la política `blockExoticSubdeps` ni otras protecciones de supply-chain.

## Definition of Done

- `astro build` del sitio en verde y reproducible (local y, si aplica, CI), con todas las páginas.
- Arreglo mínimo y documentado (qué se cambió y por qué: override/noExternal/upgrade/dedupe).
- Sin regresión de `astro sync`.
- Sin debilitar la política de supply-chain.

## Dependencias

- Árbol de dependencias de `apps/docs`: `astro@5.18.2`, `@astrojs/starlight@0.32.6`,
  `astro-mermaid@2.0.1`, `astro-expressive-code`/`expressive-code@0.40.2`, `postcss@8.5.x`,
  `nanoid@3.3.x`.
- Versión de Node usada en local/CI (confirmar que el arreglo funciona en ambas).

## Fuera de Alcance

- Cambios de contenido de la documentación.
- Migraciones mayores de framework no necesarias para el arreglo.

## Relación

- Detectado al publicar el apartado **Kaddo Desktop** en el sitio (WI-123 AC-18). Independiente de la
  app Desktop; es un fallo de build del sitio de docs.
