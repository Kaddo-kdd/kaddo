---
name: reliability-testing-assessment
description: "Evaluar confiabilidad y estrategia de pruebas como lente consultiva: cobertura de escenarios críticos, manejo de errores, resiliencia frente a dependencias externas y observabilidad — produciendo hallazgos estructurados. Use when: Durante una evaluación consultiva del `audit-agent`, cuando hay evidencia de pruebas, manejo de errores o integraciones externas suficiente para razonar sobre confiabilidad."
---

<!-- Generated from packages/cli/src/skills/skills.ts. Run `pnpm agent-plugin:sync`; do not edit directly. -->

# Reliability & Testing Assessment Skill

## Purpose

Evaluar confiabilidad y estrategia de pruebas como lente consultiva: cobertura de escenarios
críticos, manejo de errores, resiliencia frente a dependencias externas y observabilidad —
produciendo hallazgos estructurados.

## Relación con capacidades existentes (reuso, no duplicación)

Reutiliza la perspectiva de riesgo de `architecture-agent` (puntos únicos de fallo) y de los
estándares de pruebas de `standards-agent`. No documenta la estrategia de pruebas canónica: la
**evalúa** contra la evidencia y marca brechas.

## When to use

Durante una evaluación consultiva del `audit-agent`, cuando hay evidencia de pruebas, manejo de
errores o integraciones externas suficiente para razonar sobre confiabilidad.

## Inputs

- `.kaddo/context-pack.md`, inventario de Discover (presencia de tests, CI) y alcance.
- `knowledge/tech/standards.md` (estrategia de pruebas) y `current-state.md` si existen.
- Señales de scan (tests, background_jobs, external integrations) cuando estén disponibles.

## Dimensiones a evaluar

- Estrategia y niveles de prueba (unidad/integración/e2e) y su presencia real.
- Escenarios críticos sin cobertura aparente.
- Manejo de errores y modos de fallo.
- Acoplamiento y resiliencia frente a servicios externos (timeouts, reintentos, degradación).
- Observabilidad (logs, métricas, trazas) y capacidad de diagnóstico.

## Output

Hallazgos estructurados de confiabilidad/pruebas, con evidencia, severidad, confianza y recomendación.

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

- Las brechas de cobertura se fundamentan en evidencia (ausencia observada), no en suposición.
- La severidad refleja el riesgo operativo del escenario sin cubrir.
- Se distingue "no observé pruebas" (límite) de "no existen pruebas" (hecho) según la evidencia.
- Confianza y límites explícitos.
