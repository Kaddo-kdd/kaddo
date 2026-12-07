---
name: legacy-modernization-assessment
description: "Evaluar fragilidad y oportunidades de modernización como lente consultiva: componentes frágiles, dependencias obsoletas, riesgos de cambio, brechas de conocimiento y oportunidades de modernización — produciendo hallazgos estructurados. Use when: Durante una evaluación consultiva del `audit-agent`, especialmente en proyectos `pre-ai`/`legacy` o cuando el alcance incluye componentes antiguos o de alto riesgo de cambio."
---

<!-- Generated from packages/cli/src/skills/skills.ts. Run `pnpm agent-plugin:sync`; do not edit directly. -->

# Legacy Modernization Assessment Skill

## Purpose

Evaluar fragilidad y oportunidades de modernización como lente consultiva: componentes frágiles,
dependencias obsoletas, riesgos de cambio, brechas de conocimiento y oportunidades de modernización —
produciendo hallazgos estructurados.

## Relación con capacidades existentes (reuso, no duplicación)

Existe ya un `legacy-agent` (produce `knowledge/legacy/risks.md`, `unknowns.md`,
`modernization-candidates.md`) y una skill `legacy-risk-assessment` (evalúa un **cambio planificado**
contra riesgos legacy conocidos). Esta skill es distinta: evalúa el **estado legacy del sistema** como
parte de una auditoría consultiva y emite hallazgos con la forma `AuditFinding`. **Consume** los
artefactos de `legacy-agent` como insumo cuando existen; no los reescribe. Para evaluar un cambio
concreto ya planificado, usar `legacy-risk-assessment`.

## When to use

Durante una evaluación consultiva del `audit-agent`, especialmente en proyectos `pre-ai`/`legacy`
o cuando el alcance incluye componentes antiguos o de alto riesgo de cambio.

## Inputs

- `.kaddo/context-pack.md`, inventario de Discover (dependencias, versiones) y alcance.
- `knowledge/legacy/*` si existen; `current-state.md`; manifiestos de dependencias.
- Señales de scan e historial de incidentes/puntos de dolor si los aporta el usuario.

## Dimensiones a evaluar

- Componentes frágiles o de alto riesgo de cambio.
- Dependencias obsoletas o sin soporte.
- Brechas de conocimiento (áreas sin dueño/documentación).
- Riesgos de modernización y acoplamientos que la dificultan.
- Oportunidades de modernización de alto valor / bajo riesgo.

## Output

Hallazgos estructurados sobre estado legacy y modernización, con evidencia, severidad, confianza y
recomendación.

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

- Cada hallazgo de fragilidad cita la evidencia (versión, componente, señal).
- Se reutilizan los artefactos de `legacy-agent` cuando existen (no se reinventan).
- Se distingue claramente de `legacy-risk-assessment` (cambio planificado) por su enfoque de estado.
- Confianza y límites explícitos.
