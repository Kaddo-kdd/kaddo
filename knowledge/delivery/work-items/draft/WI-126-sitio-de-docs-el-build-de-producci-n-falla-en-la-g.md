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
affected_modules: []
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

- **Afectado:** `apps/docs` (config de build / árbol de dependencias de Astro + Starlight; posible
  `pnpm.overrides` / resolución de `nanoid`).
- **Revisar (no necesariamente afectado):** `pnpm-workspace.yaml` / `package.json` raíz (overrides,
  versión de Node), dado que es un proyecto pnpm workspace y el problema es de resolución.
- **No aplicable:** el contenido de las páginas (valida con `astro sync`).

## Nivel de Conocimiento

K2 — contenido a nivel de módulo/build: resolución de dependencias y configuración de Astro/Starlight;
no requiere rediseño de sistema.

## Alcance Técnico / Hipótesis a investigar (no prescriptivo)

Durante el refinamiento/implementación, verificar empíricamente (no asumir la causa):

1. Qué paquete del grafo importa `nanoid/non-secure` como `default` (¿Astro, Starlight, o un dep
   transitivo?) y qué versión de `nanoid` está resuelta por pnpm.
2. Si se trata de un desajuste de versión de `nanoid` (p. ej. un major que cambió la forma del export)
   o de un problema de hoisting/duplicados bajo pnpm.
3. Opciones de arreglo candidatas (elegir la mínima y mantenible): `pnpm.overrides` fijando una
   versión compatible de `nanoid`; actualizar Astro/Starlight a una versión que resuelva el interop;
   o ajustar la resolución del workspace. Evitar parches frágiles.
4. Confirmar compatibilidad con la versión de Node usada en CI y en local.

## Criterios de Aceptación

- **AC-01:** `astro build` en `apps/docs` finaliza con éxito (exit 0, sin el error de `nanoid`).
- **AC-02:** `dist/` contiene las páginas esperadas, incluidas `desktop/` (EN) y `es/desktop/` (ES).
- **AC-03:** `astro sync` sigue pasando (sin regresión de contenido/tipos).
- **AC-04:** No se debilita ninguna política de seguridad/supply-chain para lograrlo; cualquier
  `override` queda justificado y documentado.
- **AC-05:** Si hay pipeline de deploy del sitio, queda verde (o se documenta el paso manual).

## Cómo Reproducir

1. `cd apps/docs`
2. `astro build` → falla en "generating static routes" con el error de `nanoid/non-secure`.
3. `find dist -name index.html | wc -l` → 0.
4. `astro sync` → pasa (aísla el fallo al render de rutas, no al contenido).

## Fuera de Alcance

- Cambios de contenido de la documentación.
- Migraciones mayores de framework no necesarias para el arreglo.

## Relación

- Detectado al publicar el apartado **Kaddo Desktop** en el sitio (WI-123 AC-18). Independiente de la
  app Desktop; es un fallo de build del sitio de docs.
