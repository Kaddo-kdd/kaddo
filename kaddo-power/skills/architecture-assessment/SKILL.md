---
name: architecture-assessment
description: "Evaluar la arquitectura del proyecto como lente consultiva y producir hallazgos estructurados sobre separación de responsabilidades, cohesión/acoplamiento, límites entre módulos, patrones/antipatrones, escalabilidad y consistencia entre lo documentado y lo implementado. Use when: Durante una evaluación técnica consultiva del `audit-agent`, cuando hay evidencia de estructura (módulos, dependencias, context pack, diagramas) suficiente para razonar sobre la arquitectura."
---

<!-- Generated from packages/cli/src/skills/skills.ts. Run `pnpm agent-plugin:sync`; do not edit directly. -->

# Architecture Assessment Skill

## Purpose

Evaluar la arquitectura del proyecto como lente consultiva y producir hallazgos estructurados sobre
separación de responsabilidades, cohesión/acoplamiento, límites entre módulos, patrones/antipatrones,
escalabilidad y consistencia entre lo documentado y lo implementado.

## Relación con capacidades existentes (reuso, no duplicación)

Esta skill **no reconstruye** la línea base de arquitectura: esa es responsabilidad de
`architecture-agent` (`knowledge/tech/current-state.md`). Aquí se **consume** esa línea base (y el
Context Pack / Discover) y se **evalúa** con severidad y confianza. Si no existe línea base, se marca
como límite y se evalúa solo lo observable.

## When to use

Durante una evaluación técnica consultiva del `audit-agent`, cuando hay evidencia de estructura
(módulos, dependencias, context pack, diagramas) suficiente para razonar sobre la arquitectura.

## Inputs

- `.kaddo/context-pack.md`, inventario de Discover (módulos, dependencias) y alcance de la auditoría.
- `knowledge/tech/current-state.md` y notas de `architecture-agent` si existen.
- Diagramas, configuración de infraestructura y manifiestos de dependencias cuando estén disponibles.

## Dimensiones a evaluar

- Separación de responsabilidades y cohesión por módulo.
- Acoplamiento entre módulos y dependencias direccionales/ciclos.
- Límites y contratos entre componentes.
- Patrones y antipatrones arquitectónicos observables.
- Escalabilidad y puntos únicos de fallo estructurales.
- Consistencia entre lo documentado (ADRs, current-state) y lo implementado.

## Output

Una lista de hallazgos estructurados (ver forma más abajo), cada uno con evidencia, severidad,
confianza y recomendación — consumibles por el contrato Core (AUD-AI-C2).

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

- Cada hallazgo cita evidencia concreta del proyecto.
- Se distinguen hechos (observados) de inferencias; la confianza es explícita.
- Se reconocen límites de cobertura.
- No se duplica la línea base de `architecture-agent`: se referencia y se evalúa.
