---
type: feature
id: WI-122
title: 'AI-Assisted Onboarding: One-Prompt Kaddo & MCP Setup'
status: completed
work_type: feature
knowledge_level: K2
priority: high
created_at: '2026-12-27'
domains:
  - Product
  - Tech
source:
  type: external
  imported_at: '2026-12-27'
  source_format: markdown
  source_hash: e49440098f34f215f765a68efa335069ec08863709cc018c6335a9dcf87c6cf9
  inferred: false
generated_by: kaddo-admin
affected_modules: []
code:
  - apps/docs/src/data/onboarding-prompt.ts
  - apps/docs/src/content/docs/index.mdx
  - apps/docs/src/content/docs/getting-started.md
  - apps/docs/src/content/docs/es/getting-started.md
  - apps/docs/src/components/Analytics.astro
  - apps/docs/src/styles/landing.css
  - apps/docs/tests/onboarding-prompt.test.ts
  - vitest.config.ts
resources: []
summary: >-
  Añade un camino de onboarding "Start with AI" en el landing y en Getting
  Started: un prompt provider-agnóstico y copiable que guía al agente para
  inicializar Kaddo, generar contexto, instalar agents/skills, configurar
  @kaddo/mcp contra el mismo proyecto y verificar la conexión. Conserva el
  onboarding manual por CLI como alternativa. Fuente única del prompt compartida
  entre landing y docs, analytics sin datos sensibles, y tests.
surfaces:
  product-ui: affected
  frontend: affected
  backend: not-applicable
  database: not-applicable
  configuration: affected
  feature-flags: not-applicable
  content-copy: affected
  auth: not-applicable
  notifications: not-applicable
  analytics: affected
  documentation: affected
  operations-release: reviewed-not-affected
scope_confidence:
  level: medium
  reasons:
    - >-
      El cambio es aditivo y está acotado al sitio (`apps/docs`): una sección
      nueva en el landing (`index.mdx`), una fuente única del prompt
      (`src/data/onboarding-prompt.ts`), secciones EN/ES en Getting Started,
      extensión del listener de analytics ya existente (`Analytics.astro`,
      WI-028) y estilos en `landing.css`. No toca CLI, MCP, admin ni backend.
    - >-
      Convenciones ya establecidas que reutilizamos: analytics GA4 con listener
      delegado que solo envía `link_url` (nunca PII/proyecto); patrón de bloque
      "terminal"/tarjetas del landing; i18n root(EN)/es de Starlight. El prompt
      no autoriza edición de código ni commits (alineado con que el MCP es
      read-only salvo transiciones de ciclo de vida y escrituras derivadas).
    - >-
      Incertidumbres reales que requieren criterio humano (ver Open Questions):
      (1) infraestructura de tests del sitio — hoy vitest solo cubre
      `packages/**`, hay que ampliar `include` a `apps/**/tests/**`; (2) alcance
      real de "cubrir el copiado" sin DOM harness para componentes `.astro` (se
      testea un helper puro + consistencia de fuente única); (3) AC-14 exige
      validación manual en 2 clientes MCP externos (VS Code/Cursor/Claude
      Code/OpenCode), que no es automatizable desde el repo.
ready_at: '2026-12-27'
implementation_evidence:
  repositories:
    core:
      role: core
      status: in-progress
      changed_paths:
        - apps/docs/src/components/Analytics.astro
        - apps/docs/src/content/docs/es/getting-started.md
        - apps/docs/src/content/docs/getting-started.md
        - apps/docs/src/content/docs/index.mdx
        - apps/docs/src/styles/landing.css
        - vitest.config.ts
      validations: []
  ac_verifications:
    - criterion: >-
        **AC-01:** El landing presenta de forma prominente "Start with AI" y
        "Start with CLI".
      status: not-verified
    - criterion: '**AC-02:** El prompt completo se copia con una sola interacción.'
      status: not-verified
    - criterion: >-
        **AC-03:** El prompt funciona con un proyecto existente y evita
        reinicialización innecesaria.
      status: not-verified
    - criterion: >-
        **AC-04:** El agente detecta el estado del proyecto y usa comandos de
        onboarding soportados por Kaddo.
      status: not-verified
    - criterion: >-
        **AC-05:** El prompt configura explícitamente `@kaddo/mcp` en el cliente
        compatible activo.
      status: not-verified
    - criterion: >-
        **AC-06:** MCP se configura contra el mismo project root usado en la
        inicialización.
      status: not-verified
    - criterion: '**AC-07:** Se preserva la configuración MCP existente.'
      status: not-verified
    - criterion: >-
        **AC-08:** El onboarding intenta verificación real de MCP y reporta con
        precisión éxito, fallo o "verificación manual requerida".
      status: not-verified
    - criterion: >-
        **AC-09:** El prompt no autoriza modificar código fuente, cambios
        destructivos ni commits.
      status: not-verified
    - criterion: >-
        **AC-10:** La documentación EN y ES ofrece orientación de onboarding
        equivalente.
      status: not-verified
    - criterion: >-
        **AC-11:** El nuevo camino es responsive y visualmente consistente con
        el sitio.
      status: not-verified
    - criterion: >-
        **AC-12:** Analytics mide el interés sin recolectar datos sensibles del
        proyecto.
      status: not-verified
    - criterion: >-
        **AC-13:** Tests automatizados cubren el comportamiento de copia del
        prompt y la consistencia de la fuente única.
      status: not-verified
    - criterion: >-
        **AC-14 (end-to-end, validación humana):** Validación manual de setup
        exitoso en al menos dos configuraciones de cliente MCP distintas,
        incluyendo un proyecto existente y uno nuevo.
      status: not-verified
implementation_status: in-progress
validation_status: in-progress
verified_at: '2026-12-27'
completed_at: '2026-12-27'
telemetry_work_item_id: 7df9f301-7053-4c68-8f0f-45bcf40fc74f
---

# AI-Assisted Onboarding: One-Prompt Kaddo & MCP Setup

> Importado como draft externo. El snapshot original (inglés) se conserva en
> `original_snapshot`. Esta refinación está en español (CLAUDE.md: los
> artefactos de conocimiento se redactan en español; los identificadores,
> rutas y comandos permanecen en inglés).

## Actor y resultado

- **Actor:** un desarrollador que ya trabaja dentro de un IDE/agente con IA
  (VS Code + Copilot, Cursor, Claude Code, OpenCode u otro compatible con MCP).
- **Comportamiento actual:** al llegar a kaddo.org, el único camino claro es la
  instalación manual por CLI (bloque "terminal" del landing + guía Getting
  Started), que asume que la persona entiende varios comandos, decisiones de
  init, instalación de agents/skills y configuración de MCP antes de obtener
  valor.
- **Comportamiento objetivo:** la persona puede copiar un prompt único y
  pegarlo en su agente; el agente inicializa Kaddo (si hace falta), prepara
  contexto, instala agents/skills, configura `@kaddo/mcp` contra el mismo
  proyecto, verifica la conexión y reporta el siguiente paso. El camino manual
  por CLI se conserva como alternativa de primera clase.
- **Finalización observable:** en el landing conviven "Start with AI"
  (recomendado) y "Start with CLI"; el prompt se copia con una sola
  interacción con confirmación visible; las secciones EN/ES de Getting Started
  describen setup con IA, setup manual, requisitos, configuración y
  verificación de MCP, y troubleshooting.

## Problema

El landing y la guía Getting Started presentan sobre todo un flujo de
instalación manual. Aunque Kaddo está diseñado para desarrollo asistido por
agentes, el onboarding sigue exigiendo entender comandos del CLI, decisiones de
inicialización, instalación de agents/skills y configuración de MCP antes de
obtener valor. Esto añade fricción innecesaria a quien ya trabaja en un IDE o
agente con IA.

## Resultado esperado

Una persona en un entorno de desarrollo con IA visita kaddo.org, copia un
prompt, lo pega en su agente y recibe la inicialización guiada de Kaddo —
incluida la conexión MCP al proyecto actual. Se reduce la fricción de setup y
puede empezar a usar Kaddo desde las herramientas que ya usa.

## Recorrido (journey)

1. **Entry point:** sección "Getting Started" del landing, junto al bloque de
   instalación actual.
2. **Interacción:** la persona elige "Start with AI", lee la propuesta de valor
   y pulsa "Copy prompt" (confirmación "Copied!").
3. **Fuera del sitio:** pega el prompt en su agente; el agente ejecuta los pasos
   (inspección → detección de estado → prerequisitos → init si procede →
   contexto → agents/skills → configuración MCP → verificación → reporte).
4. **Cambio de estado:** en el proyecto del usuario se crea/actualiza
   `.kaddo/` y la configuración MCP del cliente activo (preservando la previa).
5. **Respuesta:** el agente reporta éxito, fallo o "verificación manual
   requerida" sin afirmar éxito si la verificación no está disponible.
6. **Alternativa:** "Start with CLI" mantiene el comando `npx @kaddo/cli init`
   y enlaza a la guía manual.

## Alcance (scope)

### 1. Landing
Sección "Getting Started" prominente junto al ejemplo de instalación actual, con
dos alternativas: **Start with AI — Recommended** (propuesta de valor, prompt
copiable, confirmación de copia, enlace a la guía completa) y **Start with CLI**
(comando de instalación actual, enlace a la guía manual). El camino con IA debe
ser fácil de descubrir sin tapar la explicación de producto.

### 2. Documentación Getting Started (EN/ES)
Secciones equivalentes en inglés y español: setup asistido por IA, setup manual
por CLI, requisitos, configuración y verificación de MCP, troubleshooting. El
prompt se mantiene consistente entre landing y docs mediante una **fuente
única** en lugar de duplicarlo.

### 3. Prompt de onboarding provider-agnóstico (versionado)
Un prompt versionado que instruye al agente a: inspeccionar el proyecto;
detectar estado y configuración Kaddo existente; verificar prerequisitos;
inicializar Kaddo si hace falta; generar el contexto técnico inicial; instalar
agents/skills relevantes; configurar Kaddo MCP en el cliente activo; verificar
la conexión; reportar resultados y siguientes pasos. Compatible con distintos
agentes, sin asumir un formato común de configuración MCP.

### 4. Configuración MCP
El prompt exige configurar la conexión MCP. Soporta descubrimiento de
configuración para clientes comunes (VS Code/Copilot, Cursor, Claude Code,
OpenCode y otros compatibles). No se hardcodean rutas específicas de cliente en
un bloque genérico. El project root de MCP debe coincidir con el proyecto
inicializado.

### 5. Manejo de fallos
Prompt y documentación contemplan: versión de Node no soportada; fallo de
instalación del CLI; configuración Kaddo existente; permisos faltantes; clientes
MCP que requieren reinicio; configuración MCP inválida; project root ausente;
configuración MCP existente a preservar; fallo de conexión MCP. El setup no
afirma éxito si la verificación no está disponible o no es exitosa.

### 6. Analytics de onboarding
Reutiliza las convenciones GA4 del sitio (listener delegado, solo `link_url`)
para medir: copia del prompt de IA; interacción con el onboarding por CLI;
navegación a la guía detallada. No transmite nombres de repos, rutas de
proyecto, contenido del prompt ni otra información potencialmente sensible.

## Superficies evaluadas

- **product-ui / frontend:** affected — nueva sección y botón de copia en el landing.
- **content-copy:** affected — copy EN/ES del prompt y las secciones.
- **configuration:** affected — `vitest.config.ts` amplía `include` a `apps/**/tests/**`.
- **analytics:** affected — eventos nuevos en `Analytics.astro` sin datos sensibles.
- **documentation:** affected — Getting Started EN/ES.
- **backend / database / auth / notifications / feature-flags:** not-applicable.
- **operations-release:** reviewed-not-affected — el sitio se despliega por Netlify (sin cambios de pipeline).

## Criterios de aceptación

- **AC-01:** El landing presenta de forma prominente "Start with AI" y "Start with CLI".
- **AC-02:** El prompt completo se copia con una sola interacción.
- **AC-03:** El prompt funciona con un proyecto existente y evita reinicialización innecesaria.
- **AC-04:** El agente detecta el estado del proyecto y usa comandos de onboarding soportados por Kaddo.
- **AC-05:** El prompt configura explícitamente `@kaddo/mcp` en el cliente compatible activo.
- **AC-06:** MCP se configura contra el mismo project root usado en la inicialización.
- **AC-07:** Se preserva la configuración MCP existente.
- **AC-08:** El onboarding intenta verificación real de MCP y reporta con precisión éxito, fallo o "verificación manual requerida".
- **AC-09:** El prompt no autoriza modificar código fuente, cambios destructivos ni commits.
- **AC-10:** La documentación EN y ES ofrece orientación de onboarding equivalente.
- **AC-11:** El nuevo camino es responsive y visualmente consistente con el sitio.
- **AC-12:** Analytics mide el interés sin recolectar datos sensibles del proyecto.
- **AC-13:** Tests automatizados cubren el comportamiento de copia del prompt y la consistencia de la fuente única.
- **AC-14 (end-to-end, validación humana):** Validación manual de setup exitoso en al menos dos configuraciones de cliente MCP distintas, incluyendo un proyecto existente y uno nuevo.

## Validación (cómo se prueba)

- `pnpm test` (vitest) ejecuta `apps/docs/tests/onboarding-prompt.test.ts`:
  la fuente única del prompt contiene todos los pasos requeridos y la cláusula
  de "no editar código / no commits"; EN y ES embeben el mismo prompt
  (consistencia); el helper de payload de copia no incluye contenido sensible.
- `pnpm --filter @kaddo/docs build` compila el sitio sin errores.
- Evidencia visual: capturas del landing (desktop y móvil) mostrando las dos
  tarjetas y la confirmación "Copied!".
- AC-14 se valida manualmente (no automatizable en el repo); el WI entrega los
  bloques de configuración MCP por cliente y el método de verificación.

## Out of scope

- Un CLI que configure MCP automáticamente.
- Un nuevo servicio backend de Kaddo.
- Embeber un LLM en el sitio.
- Reemplazar el onboarding manual.
- Prompts separados por cada proveedor LLM.
- Generar conocimiento de negocio sin revisión.
- Materializar Work Items durante el onboarding.
- Hacer MCP obligatorio para quien prefiere solo CLI.

## Definition of Done

- El landing presenta ambos métodos de onboarding.
- El prompt copiable es accesible y funcional.
- Prompt y documentación son consistentes (fuente única + test).
- El setup MCP se valida con dos clientes distintos (manual, AC-14).
- Las configuraciones de proyecto existentes permanecen intactas.
- El build del sitio y los tests relevantes pasan.
- La documentación EN/ES está actualizada.
- Una revisión visual confirma que la sección es comprensible.
- Los eventos de analytics quedan verificados.

Antes de commitear o pushear, presentar implementación, evidencia visual,
resultados de validación MCP, tests y diff para aprobación humana.

## Open Questions

- **OQ-1 (infra de tests):** Se amplía `vitest.config.ts` `include` a
  `apps/**/tests/**/*.test.ts` para alojar el test del sitio. ¿Correcto, o se
  prefiere un proyecto vitest aparte en `apps/docs`? — Propuesta: ampliar el
  include raíz (mínimo, sin nuevas dependencias).
- **OQ-2 (alcance de "cubrir copia"):** Los componentes `.astro` no tienen DOM
  harness. Se prueba un helper puro (`buildCopyPayload`) + consistencia de
  fuente única, no `navigator.clipboard` en un navegador real. ¿Suficiente para
  AC-13?
- **OQ-3 (AC-14):** La validación en 2 clientes MCP externos es manual. El WI
  entrega los bloques de config y el método; la ejecución la hace una persona.
- **OQ-4 (fuente única en Markdown):** El landing (`index.mdx`) importa el
  prompt como string; las páginas `.md` no pueden importar, así que embeben el
  prompt y un test garantiza que no haya drift. ¿Aceptable?

## Dependencias

- Analytics del sitio (WI-028) — se extiende su listener, no se reemplaza.
- i18n Starlight root(EN)/es — las secciones nuevas siguen ese esquema.

## Learning

La **fuente única del prompt** fue la decisión de diseño más acertada: un módulo TS (`onboarding-prompt.ts`) importado por el landing y embebido verbatim en los docs EN/ES, con un test de consistencia que impide el *drift*. Permitió cambiar el prompt en un solo lugar (del detallado de 8 pasos al mínimo de una frase, v1.0.0 → v2.0.0) sin tocar tres sitios a mano.

Lección de producto: un prompt largo cubría más AC por sí mismo (AC-03, AC-07, AC-08, AC-09), pero el usuario prefirió un prompt mínimo ("Set up Kaddo in this project and configure its MCP server in your current AI client."). Al simplificarlo, **AC-08 (verificación honesta) y AC-09 (no editar código / no commits) dejan de estar garantizados por el texto del prompt y pasan a depender del agente**. Es un trade-off consciente entre fricción de copia y garantías explícitas.

Lección de UI: un botón de copia posicionado en `absolute` sobre el bloque del prompt funcionaba con texto largo (gracias a `padding-top`), pero **tapaba el texto cuando el prompt se acortó**. Evitar fijar controles encima de contenido de longitud variable; moverlo a un flujo propio (arriba del `pre`, alineado a la derecha con flex `order`) lo hizo robusto para cualquier longitud.

Lección de infraestructura de tests: el `vitest.config.ts` raíz solo incluía `packages/**`; el sitio `apps/docs` no tenía tests. Se amplió `include` a `apps/**/tests/**` y se añadió `esbuild.tsconfigRaw: '{}'` para que Vite no intente resolver el `tsconfig` del sitio (que extiende `astro/tsconfigs/strict`, no resoluble desde la raíz). Efecto colateral positivo: ese ajuste además arregló 3 tests pre-existentes que fallaban por la misma resolución de tsconfig.

Lección de portapapeles: `navigator.clipboard.writeText` puede **rechazar** (sin permiso / sin gesto confiable), no solo faltar; encadenar el fallback `execCommand` tras el rechazo (no solo cuando la API no existe) hace el botón resiliente.

Limitaciones confirmadas: el build estático local del sitio falla por un bug ambiental de `nanoid/non-secure` en el pipeline de Astro (reproducible también en baseline, ajeno a este WI); el dev server renderiza correctamente. **AC-14** (validación en 2 clientes MCP reales, proyecto existente + nuevo) es manual y no automatizable desde el repo; queda pendiente de ejecución humana.
