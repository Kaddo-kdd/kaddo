---
name: code-quality-assessment
description: "Evaluar la calidad del código como lente consultiva: legibilidad/mantenibilidad, complejidad, duplicación, claridad de responsabilidades, manejo de errores/excepciones y adherencia a las prácticas del framework — produciendo hallazgos estructurados. Use when: Durante una evaluación consultiva del `audit-agent`, cuando hay acceso a código fuente u evidencia suficiente (muestras de archivos, señales del context pack) para razonar sobre calidad."
---

<!-- Generated from packages/cli/src/skills/skills.ts. Run `pnpm agent-plugin:sync`; do not edit directly. -->

# Code Quality Assessment Skill

## Purpose

Evaluar la calidad del código como lente consultiva: legibilidad/mantenibilidad, complejidad,
duplicación, claridad de responsabilidades, manejo de errores/excepciones y adherencia a las
prácticas del framework — produciendo hallazgos estructurados.

## Relación con capacidades existentes (reuso, no duplicación)

Los **estándares** del proyecto (qué se considera buena práctica) los documenta `standards-agent`
(`knowledge/tech/standards.md`) y la base del stack la documenta `codebase-agent`/`stack-agent`.
Esta skill **consume** esos estándares como criterio y **evalúa** el código contra ellos; no redefine
los estándares ni documenta el stack.

## When to use

Durante una evaluación consultiva del `audit-agent`, cuando hay acceso a código fuente u
evidencia suficiente (muestras de archivos, señales del context pack) para razonar sobre calidad.

## Inputs

- `.kaddo/context-pack.md`, inventario de Discover y alcance.
- `knowledge/tech/standards.md` y `knowledge/tech/codebase.md` si existen.
- Muestras de código y señales de linters/tests cuando estén disponibles (sin ejecutarlos aquí).

## Dimensiones a evaluar

- Legibilidad y mantenibilidad.
- Complejidad (ciclomática/estructural observable) y tamaño de unidades.
- Duplicación y abstracciones faltantes.
- Claridad y foco de responsabilidades.
- Manejo de errores y excepciones.
- Adherencia a las prácticas idiomáticas del framework/lenguaje.

## Output

Hallazgos estructurados por área de código, con evidencia, severidad, confianza y recomendación.

## Structured finding shape (compatible with Core `AuditFinding`)

Every finding you produce MUST carry these fields so AUD-AI-C2 can integrate them without reshaping:

- `id` — stable, derived from category + location + a short title slug (never random per run).
- `category` — the assessment dimension (e.g. `architecture`, `code-quality`, `security`,
  `reliability-testing`, `legacy-modernization`).
- `title` — one concise line naming the finding.
- `location` — `{ module?, file?, line? }`; omit fields you cannot determine (never guess).
- `evidence` — the concrete project signal observed (file excerpt reference, dependency, config,
  test gap). Cite what you actually saw; do not paraphrase into a claim.
- `provenance` — where the signal came from (context pack, discover inventory, a read file, an
  existing knowledge artifact).
- `severity` — one of `critical | high | medium | low | info`.
- `confidence` — one of `confirmed | likely | inferred` (see Rules).
- `impact` — what it means for the system if left as-is.
- `recommendation` — the suggested direction (not a code change; the agent does not implement).
- `status` — `open` by default.
- `limits` — what you could NOT assess for this finding (no access, out of scope, needs runtime).

## Rules

- A finding's `confidence` is `confirmed` only when backed by a directly observed fact.
  Indirect or pattern-based reasoning is `likely`; a hypothesis from weak signals is `inferred`.
- Never present an inference as a confirmed defect or vulnerability.
- Record coverage gaps in `limits` rather than omitting them silently — honesty about what was not
  assessed is part of the output.
- Never modify code or canonical knowledge; this is a read-only evaluation.

## Quality checklist

- Cada hallazgo apunta a una ubicación concreta cuando es posible (archivo/línea), o marca el límite.
- La severidad refleja impacto en mantenibilidad/riesgo, no gusto personal.
- Se evalúa contra los estándares existentes; no se inventan reglas nuevas.
- Confianza y límites explícitos.
