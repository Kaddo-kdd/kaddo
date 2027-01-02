---
type: chore
id: WI-131
title: 'End-to-End Validation, UX & Documentation'
knowledge_level: K2
status: draft
phase: now
initiative: INI-002
domains:
  - admin
  - admin-server
  - cli
  - docs
code:
  - apps/docs/src/content/docs/es/commands/audit.md
  - apps/docs/src/content/docs/en/commands/audit.md
  - packages/admin/src/routes/Audits.tsx
  - packages/admin/src/routes/AuditDetail.tsx
  - packages/admin-server/src/audit-adapter.ts
  - packages/cli/src/core/
created_at: '2027-01-02'
source: initiative
source_id: AUD-ADMIN-C7
source_initiative: INI-002
affected_modules:
  - admin
  - admin-server
  - cli
source_signals:
  - EP-001 AC-9
  - EP-001 AC-10
dependencies:
  - AUD-ADMIN-C3
  - AUD-ADMIN-C8
  - AUD-ADMIN-C9
  - AUD-ADMIN-C10
  - AUD-ADMIN-C11
  - AUD-ADMIN-C12
---

# End-to-End Validation, UX & Documentation

> Materialized from Initiative INI-002, candidate AUD-ADMIN-C7.

## Outcome

- **Actor:** el equipo de producto/QA que cierra EP-001 (Kaddo Audit).
- **Comportamiento actual:** la capacidad de auditoría está entregada y validada **por partes**:
  WI-115 validó el flujo consultivo E2E determinista (TypeScript, Python/Ruff, pre-AI, legacy) y las
  superficies consultivas de solo-lectura en Admin; WI-116 validó el carril determinista real sobre
  **Rust/Wasma**. Pero las **nuevas superficies** de INI-002 (ejecución desde Admin y C8–C12) aún no
  tienen una validación de cierre integrada, ni la documentación EN/ES cubre el flujo completo nuevo.
- **Comportamiento objetivo:** una validación **de cierre de EP-001** que, sin duplicar lo ya
  verificado, recorre la matriz completa (TypeScript / Python / Rust; determinista + asistida;
  reportes, recomendaciones, comparación; experiencia consultiva de decisión en Admin; integración
  con Planning; coherencia CLI/MCP/Admin), deja los tests/build/CI en verde y la documentación EN/ES
  al día.
- **Completitud observable:** existe evidencia reproducible de que cada superficie nueva (WI-130 y
  C8–C12) funciona end-to-end y es coherente entre interfaces; la doc EN/ES describe el flujo
  completo; y los criterios de cierre de EP-001 (AC-9, AC-10) quedan satisfechos.

## Problem

_Expected value:_ Entregar una experiencia integrada, verificable y consistente que satisfaga los
criterios de cierre de EP-001.

Este es el WI **capstone** de INI-002: consolida y valida el conjunto, no añade una superficie nueva.
Su riesgo principal es **duplicar** validación ya hecha o, al revés, **dejar huecos** entre lo que
WI-115/WI-116 cubrieron y las superficies nuevas C8–C12 + la ejecución desde Admin (WI-130).

## Non-duplication boundary (qué NO se revalida)

- **WI-115** — Unified Audit Experience & E2E validation: pipeline consultivo determinista completo
  (discover → analyzers → correlate → reporte técnico + consultivo → recomendaciones → propuesta de
  Planning) sobre la matriz **TypeScript / otro lenguaje (Python-Ruff) / pre-AI / legacy**, salida
  byte-idéntica, y superficies consultivas de **solo lectura** en Admin + doc del flujo consultivo.
- **WI-116** — carril determinista real validado sobre **Rust/Wasma**.

**Delta que SÍ cubre WI-131:** la ejecución desde Admin (WI-130), las superficies nuevas de Core y
Admin C8–C12, el caso **Rust con dependencias (Serde / `cargo audit`)** que quedó pendiente frente a
Wasma, la coherencia CLI/MCP/Admin de esas superficies nuevas, y la documentación EN/ES del flujo
completo (ejecución incluida).

## Acceptance Criteria

- [ ] **AC-01 (matriz de ecosistemas, delta):** existe validación reproducible de auditoría sobre
  **TypeScript, Python y Rust** que ejercita las superficies nuevas de INI-002, incluyendo el caso
  **Rust con dependencias (Serde / `cargo audit`)** no cubierto por WI-116, sin re-ejecutar lo ya
  validado en WI-115/WI-116.
- [ ] **AC-02 (ejecución desde Admin, end-to-end):** una auditoría lanzada desde Admin (WI-130)
  completa y su resultado queda visible y consistente con el mismo `AuditRun` que producen CLI/MCP.
- [ ] **AC-03 (superficies nuevas C8–C12):** clasificación semántica / action-needed (C8, WI-132),
  exactitud de cobertura y reporte (C9, WI-133), baseline ecosystem-aware (C10, WI-134), experiencia
  consultiva de decisión en Admin (C11, WI-135) y lectura histórica sin Docker (C12, WI-136) quedan
  validadas end-to-end en su interfaz correspondiente.
- [ ] **AC-04 (coherencia CLI/MCP/Admin):** para las superficies nuevas, las tres interfaces usan el
  mismo contrato Core / handoff canónico y presentan resultados consistentes (EP-001 AC-9).
- [ ] **AC-05 (no-mutación):** ninguna superficie nueva altera código ni documentación del proyecto
  auditado sin autorización explícita (EP-001 AC-10); nada se materializa desde la UI.
- [ ] **AC-06 (tests / build / CI):** las suites de `cli`, `admin`, `admin-server` y el build de
  `apps/docs` quedan en verde en CI, incluyendo las pruebas nuevas de este cierre.
- [ ] **AC-07 (documentación EN/ES):** `apps/docs` (es + en) documenta el flujo **completo** —
  incluida la ejecución desde Admin y las superficies C8–C12 — de forma paralela en ambos idiomas, y
  su build pasa.

## Out of scope

- **Re-validar** lo ya cubierto por WI-115 (flujo consultivo determinista TS/Python/pre-AI/legacy) y
  WI-116 (Rust/Wasma) — solo se referencia como evidencia previa.
- **Implementar** las superficies C8–C12 o la ejecución de WI-130: eso vive en sus WIs; aquí solo se
  valida y documenta el conjunto.
- Handoff AI-assisted desde Admin (**AUD-AI-C5**, CLI/MCP).
- Cambios funcionales de producto más allá de arreglos menores que la validación destape (se
  levantarían como follow-ups, no se amplía alcance aquí).

## Validation

- **Matriz E2E (delta):** pruebas deterministas reproducibles para TS/Python/Rust sobre las
  superficies nuevas, con el caso Rust+dependencias (Serde/`cargo audit`); salida estable para el
  mismo input.
- **Admin execution:** prueba E2E de lanzar→completar→ver una auditoría desde Admin (apoyada en WI-130).
- **Coherencia de interfaces:** aserciones de que CLI/MCP/Admin devuelven el mismo `AuditRun` /
  handoff para las superficies nuevas.
- **CI:** suites de `cli`/`admin`/`admin-server` + build de `apps/docs` en verde.
- **Docs:** revisión de paridad EN/ES del flujo completo en `apps/docs`.

## Definition of Done

- Las 7 ACs cumplidas y verificadas; CI verde (tests + docs build); documentación EN/ES al día;
  evidencia recogida (`kaddo verify WI-131`); y los criterios de cierre de EP-001 (AC-9, AC-10)
  marcados como satisfechos para la parte de INI-002.

## Scope confidence

**Media.** El trabajo está bien delimitado como validación+docs y la frontera de no-duplicación está
clara (WI-115/WI-116). La incertidumbre es de **secuenciación**: WI-131 es capstone y **no puede ir a
ready/implementación hasta que WI-130 y WI-132..136 estén entregados**; su alcance real depende del
estado final de esas superficies.

## Scope unknowns / Open questions

- ¿El caso **Rust con dependencias (Serde / `cargo audit`)** requiere un fixture nuevo o se apoya en
  uno existente del repo?
- ¿La validación de C8–C12 se hace en este WI de forma centralizada, o cada WI (132–136) ya trae su
  propia prueba E2E y aquí solo se verifica la **integración** entre ellas? (Preferencia: cada WI trae
  la suya; WI-131 valida la integración y el cierre.)
- ¿La doc EN/ES vive solo en `apps/docs/.../commands/audit.md` o hay que añadir páginas para la
  ejecución desde Admin?

## Dependencies (capstone — depende de todo INI-002)

- **AUD-ADMIN-C3 → WI-130** (Audit Execution Experience) — refinado, draft.
- **AUD-ADMIN-C8 → WI-132** (Finding Semantic Classification & Action-Needed) — draft.
- **AUD-ADMIN-C9 → WI-133** (Assessment Coverage & Reporting Accuracy) — draft.
- **AUD-ADMIN-C10 → WI-134** (Ecosystem-Aware Baseline) — draft.
- **AUD-ADMIN-C11 → WI-135** (Consultative Decision Experience) — draft.
- **AUD-ADMIN-C12 → WI-136** (Historical Audit Read Without Docker) — draft.
- Evidencia previa (no-duplicar): **WI-115**, **WI-116** — completados.

## Learning

_What did we learn? Update after completion._
