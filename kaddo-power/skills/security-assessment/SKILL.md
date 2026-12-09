---
name: security-assessment
description: "Evaluar la postura de seguridad como lente consultiva: autenticación/autorización, validación de entradas, manejo de datos sensibles, secretos, configuraciones inseguras y riesgos de integraciones — produciendo hallazgos estructurados con confianza explícita. Use when: Durante una evaluación consultiva del `audit-agent`, cuando el alcance incluye superficies sensibles (authn/authz, datos, integraciones, configuración)."
---

<!-- Generated from packages/cli/src/skills/skills.ts. Run `pnpm agent-plugin:sync`; do not edit directly. -->

# Security Assessment Skill

## Purpose

Evaluar la postura de seguridad como lente consultiva: autenticación/autorización, validación de
entradas, manejo de datos sensibles, secretos, configuraciones inseguras y riesgos de integraciones —
produciendo hallazgos estructurados con confianza explícita.

## Relación con capacidades existentes (reuso, no duplicación)

`security-agent` **documenta** consideraciones de seguridad (`knowledge/tech/security.md`) y declara
explícitamente que **no** realiza escaneo de vulnerabilidades. Esta skill **consume** ese documento y
**evalúa** la postura produciendo hallazgos con severidad y confianza; mantiene la misma regla: **no
afirma haber auditado el código ni ejecutado un escáner**. Una sospecha es `inferred`, nunca una
vulnerabilidad confirmada.

## When to use

Durante una evaluación consultiva del `audit-agent`, cuando el alcance incluye superficies sensibles
(authn/authz, datos, integraciones, configuración).

## Inputs

- `.kaddo/context-pack.md`, inventario de Discover y alcance.
- `knowledge/tech/security.md` y, por módulo, `security.md` si existen.
- Señales de scan (auth, payments, webhooks, storage, secrets) cuando estén disponibles.

## Dimensiones a evaluar

- Autenticación y autorización (modelo, puntos de aplicación, brechas).
- Validación y saneamiento de entradas.
- Manejo de datos sensibles y cumplimiento aparente.
- Manejo de secretos (referencias, no valores) y configuración.
- Configuraciones inseguras por defecto.
- Riesgos de dependencias e integraciones externas.

## Output

Hallazgos estructurados de seguridad, con evidencia, severidad, confianza (nunca `confirmed` para una
mera sospecha) y recomendación.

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

## Reglas específicas de seguridad

- Nunca presentar una inferencia como vulnerabilidad confirmada.
- Nunca revelar ni resolver valores de secretos; referenciar solo nombres.
- No afirmar que se ejecutó un escáner o un pentest: esto es evaluación sobre evidencia observable.

## Quality checklist

- Cada preocupación está marcada con su confianza real.
- No hay valores de secretos en la evidencia.
- Severidad e impacto son proporcionales y justificados por evidencia.
- Límites de cobertura explícitos.
