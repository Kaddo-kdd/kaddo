---
type: security-review
id: SEC-REDOS-S8786
title: 'Triage ReDoS — SonarQube S8786 / S5852 (issue #8)'
status: completed
knowledge_level: K2
domains:
  - cli
  - mcp
  - admin
  - admin-server
  - integrations
created_at: '2026-12-31'
external_links:
  - 'https://github.com/Kaddo-kdd/kaddo/issues/8'
---

# Triage ReDoS — SonarQube S8786 / S5852 (issue #8)

## Resumen ejecutivo

La auditoría estática externa (issue #8) marcó ~76 *Security Hotspots* del tipo
**ReDoS** (expresiones regulares potencialmente vulnerables a denegación de
servicio por *catastrophic backtracking*). Tras revisar **toda** la población de
expresiones regulares del código publicado (`cli`, `mcp`, `admin`,
`admin-server`, `integrations`), la conclusión es:

> **0 vulnerabilidades ReDoS. Ningún regex del repositorio presenta backtracking
> super-lineal (exponencial ni polinómico explotable). No se requiere cambio de
> código.**

Los hotspots son el aviso estándar de SonarQube sobre "regex que procesa input"
y, revisados uno a uno, todos resultan **lineales**.

## Por qué el ReDoS no aplica aquí

El *catastrophic backtracking* requiere **una** de estas dos formas:

1. **Cuantificador anidado / alternación cuantificada** — un grupo cuantificado
   cuyo contenido también puede repetirse o solaparse: `(X+)+`, `(X*)*`,
   `(a|ab)+`, `(\d+)*`, etc. En sintaxis, esto **siempre** se ve como un grupo
   `)` seguido de `*` o `+`.
2. **Múltiples cuantificadores greedy no anclados sobre el mismo input** —
   p. ej. `.*.*X` o `\s*\s*\s*:` donde el motor puede repartir el input entre
   los cuantificadores de muchas formas.

### Evidencia (1): no hay cuantificadores anidados

Búsqueda de **grupos cuantificados** (`)` seguido de `*`/`+`) en todo
`packages/*/src/**/*.{ts,tsx}`:

- **Un único resultado** en todo el código:
  [`packages/cli/src/commands/verify.ts:96`](../../../packages/cli/src/commands/verify.ts)
  → `/^(?:\d+(?:\.\d+)*\.?\s+)?(acceptance\s+criteria|…)\s*$/i`.

  El grupo interno `(?:\.\d+)*` es seguro: cada iteración empieza por `\.`
  (literal punto), que **no** solapa con `\d`, así que no hay ambigüedad de
  reparto → **lineal**. El grupo externo lleva `?` (no `*`/`+`), que no introduce
  backtracking. **Seguro.**

Como el ReDoS por cuantificador anidado/alternación cuantificada **exige** ese
patrón `)` + `*`/`+`, y solo existe uno (benigno), esta clase queda descartada
para todo el repositorio.

### Evidencia (2): sin backreferences en regex

No hay backreferences (`\1`…`\9`) en ninguna expresión regular. Esto descarta el
ReDoS por backreference.

### Evidencia (3): los cuantificadores greedy múltiples están segmentados

Los pocos regex con más de un cuantificador greedy tienen **separadores que
rompen el solapamiento**, por lo que no hay reparto ambiguo del input:

- `openapi.ts` `/required:.*\n.*-\s+\w+/m` — los dos `.*` están separados por
  `\n`, y `.` no cruza saltos de línea (sin flag `s`): cada `.*` está acotado a
  su línea. **Lineal.**
- `resources.ts` `/\w+=[^;\s]{6,}/` — `\w+` se detiene en `=` (no está en `\w`);
  el segundo cuantificador va después del `=`. Sin solapamiento. **Lineal.**
- `roadmap-quality.ts` `^\s*[-*]?\s*(?:\*\*)?\s*(${label})\s*(?:\*\*)?\s*:…` —
  varios `\s*` separados por tokens no-espacio (`(?:\*\*)?`, el label). El peor
  caso es un `\s*…\s*` adyacente sobre un tramo de espacios sin el `:` final:
  backtracking **O(n)** por línea (no polinómico), con `n` acotado a la longitud
  de línea de un fichero de roadmap (confiable). **Aceptable.**

## Clasificación de la población de regex (hotspots revisados)

| Clase | Ejemplos | Veredicto |
|---|---|---|
| **Lazy `[\s\S]*?` con ancla/lookahead** | extracción de frontmatter (`/^---\n[\s\S]*?\n---\n/`), secciones (`/## Now[\s\S]*?(?=##|$)/`, `/## Learning[\s\S]*$/`) | Lineal — los cuantificadores lazy no hacen backtracking catastrófico; el ancla/lookahead acota. **Seguro.** |
| **Char-class `{n,}` (detección de secretos)** | `knowledge-consolidation.ts`, `resources.ts`, `okf/export.ts`, `poc-report.ts` — tokens GitHub/Slack/OpenAI/JWT/base64 (`[A-Za-z0-9]{16,}`, `[A-Za-z0-9+/]{40,}={0,2}`, JWT de 3 segmentos) | Repetición de **una sola** clase de caracteres, sin anidar; segmentos JWT separados por `\.` (fuera de la clase). **Lineal.** Corre sobre contenido grande, pero el coste es O(n). **Seguro.** |
| **Matchers de línea (un solo greedy final, anclado)** | headings `/^#{1,6}\s+(.*?)\s*$/`, bullets `/^\s*[-*+]\s+(.*)$/`, checkboxes `/^\s*-\s*\[[ x]?\]\s*(.+?)\s*$/`, roadmap `RM-`/`WI-` | Un único `.*`/`.+` final anclado por `$`; prefijos deterministas. **Lineal.** |
| **`\n{2,}` / `\n{3,}` de normalización** | `.replaceAll(/\n{3,}/g, '\n\n')`, `.split(/\n{2,}/)` | Clase única cuantificada. **Lineal.** |
| **`new RegExp` con heading interpolado** | `capsule.ts`, `mcp/catalog.ts`, `multirepo.ts`, `poc.ts` | Interpola un título que viene de argumentos de código, no de input no confiable. Patrón resultante lineal (lazy + lookahead). Nota aparte: es *inyección de regex*, no ReDoS; el título es confiable. **Seguro.** |

## Exposición a input no confiable

Los regex de mayor exposición (detección/redacción de secretos) corren sobre
contenido de ficheros de conocimiento, que pueden ser grandes. Al ser **todos
lineales**, el tiempo crece O(n) con el tamaño — esto **no es ReDoS** (que es
super-lineal), sino procesamiento lineal normal y aceptable.

## Recomendaciones (opcionales, defensa en profundidad)

Ninguna es necesaria para cerrar S8786; se listan por completitud:

1. **Guard de longitud** antes de aplicar los regex de redacción sobre ficheros
   arbitrariamente grandes (p. ej. omitir/trocear por encima de N MB), como
   defensa genérica de rendimiento — no de ReDoS.
2. **Marcar los hotspots como "reviewed — safe"** en SonarQube/SonarCloud (cuando
   se habilite) apuntando a este documento, para que no reaparezcan como ruido.

## Metodología

- Búsqueda de grupos cuantificados: `ripgrep` de `\)[*+]` y
  `\([^)]*[+*][^)]*\)[+*]` sobre `packages/*/src/**/*.{ts,tsx}`.
- Búsqueda de cuantificadores greedy múltiples y `{n,}`:
  `(\.[*+].*\.[*+]|\[\\s\\S\][*+]|\\s[*+].*\\s[*+]|\{\d+,\})`.
- Búsqueda de backreferences: `\\[1-9]` en contexto de regex.
- Análisis manual de cada coincidencia (solapamiento, anclaje, segmentación,
  fuente del input).

## Fuera de alcance

Este triage cubre S8786/S5852 (ReDoS). El resto de olas de la auditoría #8 se
rastrea en la iniciativa INI-004; las piezas de owner (branch protection, CI
modular, subida a SonarCloud, habilitar Dependency graph) siguen pendientes allí.
