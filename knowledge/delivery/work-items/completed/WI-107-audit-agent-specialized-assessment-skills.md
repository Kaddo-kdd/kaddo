---
type: feature
id: WI-107
title: Audit Agent & Specialized Assessment Skills
knowledge_level: K3
status: completed
completed_at: '2026-12-07'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
  - Architecture
code:
  - knowledge/agents/**
  - knowledge/skills/**
  - packages/cli/src/agents/**
  - packages/cli/src/skills/**
  - packages/cli/src/modules/agents.ts
  - packages/cli/tests/skills.test.ts
  - kaddo-power/skills/**
created_at: '2026-12-07'
source: initiative
source_id: AUD-AI-C1
source_initiative: INI-003
affected_modules:
  - cli
source_signals:
  - EP-001 AC-1
  - EP-001 AC-4
dependencies:
  - INI-001
scope_confidence:
  level: medium
  reasons:
    - >-
      Entregable de conocimiento (agente + skills en markdown), no código de
      motor: define la metodología de evaluación consultiva. Riesgo bajo de
      romper contratos; el reto es el diseño (qué evalúa cada skill, reuso,
      reglas de honestidad) y evitar duplicar agentes/skills existentes.
    - >-
      La integración de los hallazgos del agente en el contrato Core es
      AUD-AI-C2 y el handoff CLI/MCP es AUD-AI-C5; este WI define las
      capacidades que ambos consumirán. Provider-agnostic: no ejecuta un LLM.
surfaces:
  product-ui: not-applicable
  frontend: not-applicable
  backend: not-applicable
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: not-applicable
  auth: not-applicable
  notifications: not-applicable
  analytics: not-applicable
  documentation: affected
  operations-release: not-applicable
ready_at: '2026-12-07'
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/skills/skills.ts
        - packages/cli/src/agents/prompts.ts
        - packages/cli/src/agents/groups.ts
        - packages/cli/src/agents/responsibility.ts
        - packages/cli/src/modules/agents.ts
        - packages/cli/tests/skills.test.ts
        - knowledge/agents/tech/audit-agent.md
        - knowledge/skills/architecture-assessment/skill.md
        - knowledge/skills/code-quality-assessment/skill.md
        - knowledge/skills/security-assessment/skill.md
        - knowledge/skills/reliability-testing-assessment/skill.md
        - knowledge/skills/legacy-modernization-assessment/skill.md
        - kaddo-power/skills/architecture-assessment/SKILL.md
        - kaddo-power/skills/code-quality-assessment/SKILL.md
        - kaddo-power/skills/security-assessment/SKILL.md
        - kaddo-power/skills/reliability-testing-assessment/SKILL.md
        - kaddo-power/skills/legacy-modernization-assessment/SKILL.md
      validations:
        - command: pnpm --filter @kaddo/cli build
          status: passed
        - command: node packages/cli/dist/index.js skills status (audit skills up-to-date)
          status: passed
        - command: node packages/cli/dist/index.js agents status (audit-agent up-to-date)
          status: passed
        - command: pnpm agent-plugin:check
          status: passed
        - command: pnpm test
          status: passed
  ac_verifications:
    - criterion: '**AC-01:** Existe `knowledge/agents/tech/audit-agent.md` (type: agent, grupo tech, versionado) con Role, When to Use, Input, Process, Output y Rules, orientado a evaluación técnica consultiva.'
      status: passed
      evidence: 'AUDIT_AGENT registrado en AGENT_PROMPTS (grupo tech vía AGENT_GROUPS.tech); instalado en knowledge/agents/tech/audit-agent.md con frontmatter type: agent, name: audit-agent, version: 3.150.0, group: tech. Secciones contractuales completas (Role, When to Use, Input Required, Expected Output, Instructions, Constraints, Output Format, Where to Save the Result, Quality Checklist); el test de contrato de agentes pasa.'
      reference: 'packages/cli/src/agents/prompts.ts'
      method: manual
    - criterion: '**AC-02:** Existen las cinco skills de assessment (`architecture`, `code-quality`, `security`, `reliability-testing`, `legacy-modernization`) como artefactos de skill (`type: skill`, `applies_to: [audit-agent]`, versionadas), cada una con las dimensiones a evaluar.'
      status: passed
      evidence: 'Cinco SkillDef añadidos a SKILLS[] y SKILL_GROUPS.tech, cada uno applies_to: [audit-agent], con su sección de dimensiones. Instaladas en knowledge/skills/*-assessment/skill.md (version 3.150.0). skills.test.ts (lista de ids) en verde.'
      reference: 'packages/cli/src/skills/skills.ts'
      method: manual
    - criterion: '**AC-03:** El agente y las skills definen una salida de **hallazgos estructurados** con id, categoría, ubicación, evidencia, procedencia, severidad, confianza, impacto, recomendación, estado y límites, compatible con el contrato `AuditFinding` de Core (para que AUD-AI-C2 los integre).'
      status: passed
      evidence: 'Cada skill incluye la sección "Structured finding shape (compatible with Core AuditFinding)" con id/category/title/location/evidence/provenance/severity/confidence/impact/recommendation/status/limits; el audit-agent lo repite en Expected Output + Output Format.'
      reference: 'packages/cli/src/skills/skills.ts'
      method: manual
    - criterion: '**AC-04:** Cada skill marca la **confianza** (confirmed/likely/inferred) y reconoce límites de acceso/cobertura; una inferencia nunca se presenta como hecho confirmado.'
      status: passed
      evidence: 'Sección Rules en cada skill: confidence confirmed solo con hecho observado directamente; likely/inferred en otro caso; nunca presentar una inferencia como defecto/vulnerabilidad confirmada; registrar brechas en limits. security-assessment añade reglas específicas (no afirmar escaneo, no revelar secretos).'
      reference: 'packages/cli/src/skills/skills.ts'
      method: manual
    - criterion: '**AC-05:** El `audit-agent` **reutiliza** explícitamente `architecture-agent`, `evidence-verification` y `module-context-agent` (los referencia) sin duplicar su contenido.'
      status: passed
      evidence: 'El audit-agent referencia como insumos a reutilizar (no duplicar): current-state.md (architecture-agent), security.md (security-agent), standards.md (standards-agent), codebase.md (codebase-agent), knowledge/legacy/* (legacy-agent), module-context-agent y evidence-verification. Cada skill añade "Relación con capacidades existentes (reuso, no duplicación)" delimitando lente evaluativa vs línea base descriptiva.'
      reference: 'packages/cli/src/agents/prompts.ts'
      method: manual
    - criterion: '**AC-06:** El agente es provider-agnostic (no ejecuta un LLM ni fija un proveedor) y no destructivo (no modifica código ni conocimiento canónico).'
      status: passed
      evidence: 'Role/Constraints del audit-agent: provider-agnostic (Kaddo nunca llama a un LLM), no destructivo (nunca modifica código ni conocimiento), nunca afirma haber ejecutado un escáner/test, referencia nombres de secretos (no valores). Boundaries auto-generadas lo refuerzan.'
      reference: 'packages/cli/src/agents/prompts.ts'
      method: manual
    - criterion: '**AC-07:** El agente y las skills son descubribles y coherentes con el sistema existente; `kaddo skills status` los reconoce sin errores.'
      status: passed
      evidence: 'kaddo skills status: las 5 assessment en estado up-to-date; kaddo agents status: audit-agent up-to-date; 0 modified/unknown. La sección "Reusable Skills" del audit-agent instalado lista automáticamente las 5 skills vía applies_to.'
      reference: 'packages/cli/src/agents/responsibility.ts'
      method: manual
    - criterion: '**AC-08:** Las piezas quedan documentadas lo suficiente para que AUD-AI-C2 (integración) y AUD-AI-C5 (handoff) las consuman sin ambigüedad.'
      status: passed
      evidence: 'Expected Output del audit-agent referencia explícitamente AUD-AI-C2 (recepción/validación/persistencia) y AUD-AI-C5 (handoff CLI/MCP), y pide mantener estable el formato lógico. README de agentes añade entrada "Audit agents". Cada skill marca su frontera con C2/C5.'
      reference: 'packages/cli/src/agents/prompts.ts'
      method: manual
    - criterion: '**AC-09:** El gate raíz (`pnpm test`) y las validaciones afectadas pasan sin regresiones (no se rompen los consumidores existentes de agentes/skills).'
      status: passed
      evidence: 'Gate raíz pnpm test: 2345 pruebas en verde, 0 fallidas (7 skipped). pnpm --filter @kaddo/cli build sin errores; pnpm agent-plugin:check en sync. Tests de registro (agents.test.ts contrato de secciones, skills.test.ts lista de ids, agent-plugin.test.ts proyección) actualizados y en verde.'
      reference: 'packages/cli/tests/skills.test.ts'
      method: manual
---

# Audit Agent & Specialized Assessment Skills

> Materialized from Initiative INI-003, candidate AUD-AI-C1.

## 1. Problema y valor

**Actor:** un entorno LLM conectado (vía CLI/MCP, AUD-AI-C5) que ejecuta la
evaluación técnica consultiva de un proyecto.

**Comportamiento actual:** Kaddo tiene analizadores determinísticos (INI-001) y
agentes/skills de entrega y arquitectura (`architecture-agent`,
`evidence-verification`, `module-context-agent`), pero **no** un agente ni skills
para la **evaluación técnica consultiva** (arquitectura, calidad, seguridad,
confiabilidad, legacy). No hay forma estructurada de que un agente interprete
código y arquitectura y produzca hallazgos fundamentados.

**Comportamiento objetivo:** definir, como artefactos de conocimiento, un
**`audit-agent`** (grupo tech) que coordine una evaluación consultiva usando
**skills de assessment especializadas**, reutilizando las capacidades existentes
(no duplicándolas). El agente consume el Context Pack / Discover / contratos de
Audit, aplica las skills por dimensión y devuelve **hallazgos estructurados** con
evidencia, procedencia, severidad y **confianza**, distinguiendo expresamente
**hechos** de **inferencias** y reconociendo límites de acceso y cobertura. Es
**provider-agnostic** (no ejecuta un LLM) y **no destructivo**.

**Valor (SC-01):** habilita la evaluación asistida por IA interpretativa y
fundamentada, base de todo el flujo consultivo de INI-003.

**Completitud observable:** existen `audit-agent` y las 5 skills de assessment,
bien formadas, versionadas y descubribles; cada skill define qué evalúa, con qué
evidencia y cómo marca confianza/límites; reutilizan `architecture-agent`/
`evidence-verification`/`module-context-agent` sin duplicarlos; `kaddo skills
status` las reconoce.

## 2. Alcance

- **`knowledge/agents/tech/audit-agent.md`** — agente coordinador de la evaluación
  consultiva: Role, When to Use, Input Required (Context Pack, Discover, scope,
  contratos de Audit), Process (orquestar las skills por dimensión según evidencia
  disponible), Output (hallazgos estructurados: id, categoría, título, ubicación,
  evidencia, procedencia, severidad, confianza, impacto, recomendación, estado,
  límites), Rules (evidence-driven; una inferencia no es un hecho confirmado; no
  destructivo; provider-agnostic; reconoce brechas de conocimiento; reutiliza
  agentes/skills existentes).
- **Cinco skills de assessment** (`knowledge/skills/*`, `applies_to: [audit-agent]`):
  - `architecture-assessment` — separación de responsabilidades, cohesión/acoplamiento,
    límites, patrones/antipatrones, escalabilidad, consistencia documentado vs implementado.
  - `code-quality-assessment` — legibilidad/mantenibilidad, complejidad, duplicación,
    responsabilidades, manejo de excepciones, prácticas del framework.
  - `security-assessment` — authn/authz, validación de entradas, datos sensibles,
    secretos, configuraciones inseguras, riesgos de integraciones.
  - `reliability-testing-assessment` — estrategia de pruebas, escenarios críticos sin
    cobertura, manejo de errores, acoplamiento con externos, observabilidad.
  - `legacy-modernization-assessment` — componentes frágiles, dependencias obsoletas,
    riesgos de cambio, brechas de conocimiento, oportunidades de modernización.
- **Reuso explícito** (sin duplicar): `architecture-agent` (baseline de
  arquitectura), `evidence-verification` (manejo de evidencia/clasificación),
  `module-context-agent` (contexto de módulo).
- **Honestidad:** cada skill explica sus conclusiones con evidencia del proyecto,
  marca confianza (confirmed/likely/inferred) y reconoce límites; nunca presenta
  una inferencia como vulnerabilidad confirmada.
- Versionado y descubribilidad coherentes con el resto de agentes/skills (`kaddo
  skills status` sin errores).
- Documentación breve del `audit-agent` y las skills donde corresponda.

## 3. Fuera de alcance

- **Integrar/persistir** los hallazgos del agente en el contrato Core (recepción,
  validación, dedup): **AUD-AI-C2**.
- **Exponer el handoff** del agente desde CLI/MCP (ensamblaje de contexto,
  instrucciones, importación de resultados): **AUD-AI-C5**.
- Baseline para proyectos pre-AI/legacy como flujo: **AUD-AI-C3** (este WI define
  la skill de legacy, no el flujo de baseline).
- Ejecutar un LLM dentro del CLI/Admin, o incorporar un proveedor fijo.
- Analizadores determinísticos / multilenguaje: INI-001 y AUD-AI-C4.

## 4. Acceptance Criteria

- [ ] **AC-01:** Existe `knowledge/agents/tech/audit-agent.md` (type: agent, grupo tech, versionado) con Role, When to Use, Input, Process, Output y Rules, orientado a evaluación técnica consultiva.
- [ ] **AC-02:** Existen las cinco skills de assessment (`architecture`, `code-quality`, `security`, `reliability-testing`, `legacy-modernization`) como artefactos de skill (`type: skill`, `applies_to: [audit-agent]`, versionadas), cada una con las dimensiones a evaluar.
- [ ] **AC-03:** El agente y las skills definen una salida de **hallazgos estructurados** con id, categoría, ubicación, evidencia, procedencia, severidad, confianza, impacto, recomendación, estado y límites, compatible con el contrato `AuditFinding` de Core (para que AUD-AI-C2 los integre).
- [ ] **AC-04:** Cada skill marca la **confianza** (confirmed/likely/inferred) y reconoce límites de acceso/cobertura; una inferencia nunca se presenta como hecho confirmado.
- [ ] **AC-05:** El `audit-agent` **reutiliza** explícitamente `architecture-agent`, `evidence-verification` y `module-context-agent` (los referencia) sin duplicar su contenido.
- [ ] **AC-06:** El agente es provider-agnostic (no ejecuta un LLM ni fija un proveedor) y no destructivo (no modifica código ni conocimiento canónico).
- [ ] **AC-07:** El agente y las skills son descubribles y coherentes con el sistema existente; `kaddo skills status` los reconoce sin errores.
- [ ] **AC-08:** Las piezas quedan documentadas lo suficiente para que AUD-AI-C2 (integración) y AUD-AI-C5 (handoff) las consuman sin ambigüedad.
- [ ] **AC-09:** El gate raíz (`pnpm test`) y las validaciones afectadas pasan sin regresiones (no se rompen los consumidores existentes de agentes/skills).

## 5. Validación

- `node packages/cli/dist/index.js skills status` reconoce las skills nuevas sin
  errores.
- Revisión de que agente y skills referencian (no duplican) las capacidades
  existentes.
- `pnpm test` (gate raíz) sin regresiones.
- Revisión humana del contenido (metodología) antes de commit, conforme a INI-003.

## 6. Definición de Done

- `audit-agent` + 5 skills de assessment creadas, versionadas, descubribles, con
  reuso explícito y reglas de honestidad.
- Salida compatible con `AuditFinding` para integración posterior (C2).
- Las 9 ACs verificadas; gate raíz en verde.
- Documentación mínima; cambios presentados para aprobación humana antes de commit.

## 7. Preguntas abiertas

- ¿El agente vive en `tech/` (junto a `architecture-agent`) o conviene un grupo
  propio? Propuesta: `tech/audit-agent.md`, reutilizando el grupo existente.
- ¿Las 5 skills se entregan completas en este WI o se prioriza un subconjunto
  (p. ej. architecture + security + legacy) y el resto en refinamiento? Propuesta:
  las 5, pero con profundidad proporcional; afinar en revisión.
- ¿Qué parte de la "salida estructurada" se fija aquí vs en AUD-AI-C2? Propuesta:
  aquí se define el **formato lógico** (campos y reglas); el contrato de datos y la
  persistencia se cierran en C2.

## 8. Dependencias

- **INI-001** — contratos de Audit (`AuditFinding`, correlación, evidencia) que la
  salida del agente debe poder alimentar.
- Capacidades existentes: `architecture-agent`, `evidence-verification`,
  `module-context-agent` (reuso).
- Habilita **AUD-AI-C2** (integración de hallazgos), **AUD-AI-C3** (baseline) y
  **AUD-AI-C5** (handoff).

## 9. Learning

**Qué construimos:** el `audit-agent` (grupo tech) y cinco skills de assessment
(`architecture`, `code-quality`, `security`, `reliability-testing`,
`legacy-modernization`) como la primera pieza de INI-003: la metodología de evaluación
técnica consultiva, provider-agnostic y no destructiva, cuya salida es compatible con el
contrato `AuditFinding` de Core.

**Aprendizaje clave 1 — no era "solo markdown".** La refinación asumió un entregable de
conocimiento en markdown. En realidad, la fuente canónica de agentes y skills vive en
TypeScript (`packages/cli/src/skills/skills.ts`, `packages/cli/src/agents/prompts.ts`,
`groups.ts`, `responsibility.ts`); `knowledge/` solo guarda copias instaladas y
`kaddo skills/agents status` compara contra el catálogo del código. Para que AC-07
(descubribilidad) se cumpliera hubo que **registrar en fuente** y luego instalar. Se
amplió el `code:` del WI para reflejarlo. Lección: para un WI que crea agentes/skills, la
ownership y el alcance deben incluir `packages/cli/src/{agents,skills,modules}` y el test
de registro, no solo `knowledge/`.

**Aprendizaje clave 2 — reuso real vs. duplicación.** El grupo tech ya tenía
`security-agent`, `standards-agent`, `legacy-agent` y la skill `legacy-risk-assessment`
(productores de **línea base descriptiva**). Las skills nuevas son **lentes evaluativas**
que emiten hallazgos `AuditFinding`. Se delimitó cada skill con una sección "Relación con
capacidades existentes" para consumir (no reescribir) esas líneas base, honrando el
principio de no duplicación de AC-05 más allá de las tres capacidades originalmente
nombradas.

**Aprendizaje clave 3 — contrato de tooling.** El script `sync-agent-plugin-skills.mjs`
parsea `skills.ts` y exige que el cuerpo de cada skill sea un **string literal** (sin
interpolación). Un `const` compartido con `${...}` rompía la proyección del Agent Plugin;
se optó por inlinear la forma del hallazgo en cada skill (self-contained), coherente con
el estilo del resto del archivo. Lección: respetar el contrato de las herramientas de
build al extender registros que ellas analizan estáticamente.

**Frontera con el resto de INI-003:** C1 define las capacidades (agente + skills); la
integración/persistencia de los hallazgos en Core es **AUD-AI-C2**; el handoff CLI/MCP es
**AUD-AI-C5**; el flujo de baseline legacy es **AUD-AI-C3**. La salida quedó con un
formato lógico estable para que C2/C5 la consuman sin ambigüedad.
