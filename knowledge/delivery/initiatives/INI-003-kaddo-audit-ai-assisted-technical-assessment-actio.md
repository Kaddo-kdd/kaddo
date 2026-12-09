---
type: initiative
id: INI-003
title: 'Kaddo Audit: AI-Assisted Technical Assessment & Actionable Remediation'
status: completed
knowledge_level: K3
epic: EP-001
domains:
  - Tech
  - Architecture
  - Delivery
  - Product Experience
related_capabilities: []
created_at: '2026-12-07'
external_links: []
dependencies:
  - INI-001
candidates:
  - id: AUD-AI-C1
    title: Audit Agent & Specialized Assessment Skills
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Evaluaciones interpretativas y fundamentadas en el contexto real del
      proyecto.
    notes: >-
      Crear un `audit-agent` especializado en evaluaciones técnicas consultivas
      y skills reutilizables para arquitectura, calidad, seguridad,
      confiabilidad y legacy. Debe aprovechar el conocimiento y las capacidades
      existentes sin duplicar otros agentes de Kaddo. Agent-native y
      provider-agnostic.
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-4
    dependencies:
      - INI-001
    materialized_as: WI-107
  - id: AUD-AI-C2
    title: AI Findings & Evidence Integration
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Integrar resultados de IA y herramientas especializadas dentro de un
      modelo compartido.
    notes: >-
      Extender los contratos de Audit (de forma compatible) para recibir,
      validar y persistir hallazgos estructurados producidos por agentes,
      preservando procedencia, evidencia, confianza, cobertura y deduplicación.
      Un hallazgo de IA no adquiere automáticamente el estado de vulnerabilidad
      confirmada.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-5
    dependencies:
      - AUD-AI-C1
    materialized_as: WI-108
  - id: AUD-AI-C3
    title: Baseline Audit for Pre-AI & Legacy Projects
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Convertir Audit en una capacidad de diagnóstico inicial y adopción de
      Kaddo.
    notes: >-
      Permitir una primera auditoría en proyectos recién configurados, incluso
      sin documentación suficiente. Adaptar la evaluación a los estados new /
      pre-AI / legacy, registrando desconocidos y riesgos. La ausencia de
      ADRs/Initiatives/ Work Items no debe impedir iniciar.
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-2
    dependencies:
      - AUD-AI-C1
      - AUD-AI-C2
    materialized_as: WI-109
  - id: AUD-AI-C4
    title: Multi-Language Analyzer Architecture
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Eliminar la dependencia conceptual de TypeScript sin construir un nuevo
      motor de análisis.
    notes: >-
      Revisar y extender los adaptadores existentes para analizadores
      independientes del lenguaje, seleccionando herramientas según el stack
      (ESLint, Ruff, Bandit, Semgrep, Clippy, go vet, SpotBugs… como
      adaptadores). Al menos una validación real fuera de TypeScript. No
      ejecutar ni instalar herramientas ausentes; registrar áreas no evaluadas.
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-2
    dependencies:
      - INI-001
    materialized_as: WI-111
  - id: AUD-AI-C5
    title: Audit Agent Handoff via CLI & MCP
    type: feature
    suggested_knowledge_level: K3
    expected_value: Utilizar capacidades de IA sin incorporar un proveedor obligatorio.
    notes: >-
      Exponer un flujo guiado para iniciar la evaluación asistida desde entornos
      LLM: ensamblaje de contexto, instrucciones, alcance, criterios,
      importación/ recepción de resultados y revisión de evidencias. No requiere
      ejecutar un LLM dentro del CLI o Admin. (Relación con AUD-ADMIN-C3 de
      INI-002: la ejecución desde Admin consumirá este handoff.)
    source_signals:
      - EP-001 AC-9
    dependencies:
      - AUD-AI-C1
      - AUD-AI-C2
    materialized_as: WI-110
  - id: AUD-AI-C6
    title: Consultative Technical Assessment Report
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Entregar un informe útil para arquitectos, líderes técnicos y responsables
      de decisiones.
    notes: >-
      Extender el reporte actual (de forma compatible) para incorporar resumen
      ejecutivo, evaluación por dimensiones (Architecture, Code Quality,
      Security, Dependencies, Reliability & Testing, Maintainability, Legacy &
      Modernization, Knowledge & Documentation), riesgos, fortalezas,
      oportunidades, cobertura y recomendaciones. Sin calificación global
      arbitraria ni certificación.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-5
    dependencies:
      - AUD-AI-C2
      - AUD-AI-C3
    materialized_as: WI-112
  - id: AUD-AI-C7
    title: Evidence-Based Remediation Recommendations
    type: feature
    suggested_knowledge_level: K3
    expected_value: Pasar del diagnóstico a un plan de mejora fundamentado.
    notes: >-
      Convertir hallazgos validados en recomendaciones priorizadas, conservando
      la evidencia y justificando impacto, riesgo y esfuerzo. Diferenciar
      recomendaciones de implementación de acciones de investigación cuando la
      evidencia sea insuficiente.
    source_signals:
      - EP-001 AC-6
      - EP-001 AC-7
    dependencies:
      - AUD-AI-C2
      - AUD-AI-C6
    materialized_as: WI-113
  - id: AUD-AI-C8
    title: Progressive Planning Integration
    type: feature
    suggested_knowledge_level: K3
    expected_value: Conectar los resultados de la auditoría con trabajo ejecutable.
    notes: >-
      Proponer asociaciones con Planning y generar Work Item Candidates
      revisables, reutilizando la jerarquía recomendada (Epic/Initiative →
      Candidates → Work Items) y las operaciones canónicas. No crear ni
      modificar automáticamente artefactos canónicos de Planning. Priority:
      Medium–High.
    source_signals:
      - EP-001 AC-7
      - EP-001 AC-10
    dependencies:
      - AUD-AI-C7
    materialized_as: WI-114
  - id: AUD-AI-C9
    title: Unified Audit Experience & End-to-End Validation
    type: feature
    suggested_knowledge_level: K3
    expected_value: 'Una evaluación consultiva verificable, integrada y reutilizable.'
    notes: >-
      Validar el flujo consultivo completo y su integración con las interfaces
      existentes (CLI, MCP, Admin), con escenarios TypeScript, otro lenguaje,
      pre-AI y legacy. Actualizar documentación, pruebas y UX según lo
      entregado. Absorbe la validación end-to-end consultiva (se solapa con
      AUD-ADMIN-C7 de INI-002, que queda aparcado en favor de este candidato).
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-9
    dependencies:
      - AUD-AI-C1
      - AUD-AI-C2
      - AUD-AI-C3
      - AUD-AI-C4
      - AUD-AI-C5
      - AUD-AI-C6
      - AUD-AI-C7
      - AUD-AI-C8
    materialized_as: WI-115
outcome_verifications:
  - criterion: >-
      **SC-01 AI-Assisted Assessment** — proceso asistido por IA que examina
      código y arquitectura, produce
    status: passed
    evidence: >-
      Agente de auditoría y skills especializadas (AUD-AI-C1) + ingesta de
      hallazgos estructurados con evidencia (AUD-AI-C2) + auditoría baseline
      (AUD-AI-C3). El agente produce hallazgos estructurados; el contrato
      conserva evidencias verificables.
    reference: 'WI-107, WI-108, WI-109'
    method: manual
  - criterion: >-
      **SC-02 Complementary Analysis** — resultados determinísticos y de IA se
      consolidan sin perder procedencia ni
    status: passed
    evidence: >-
      La ingesta (AUD-AI-C2) consolida hallazgos de analizadores deterministas y
      de agente conservando procedencia (tool/agent) y sin promover inferencias
      a hechos; severidad y confianza son dimensiones independientes.
    reference: WI-108
    method: manual
  - criterion: >-
      **SC-03 Project State Compatibility** — la evaluación puede iniciar en
      proyectos new / pre-AI / legacy sin
    status: passed
    evidence: >-
      La auditoría baseline (AUD-AI-C3) opera sin conocimiento completo; la
      validación E2E (AUD-AI-C9) cubre escenarios new/pre-ai/legacy con
      cobertura honesta por escenario.
    reference: 'WI-109, WI-115'
    method: manual
  - criterion: >-
      **SC-04 Multi-Language Extensibility** — la arquitectura de analizadores
      no depende de TypeScript y demuestra
    status: passed
    evidence: >-
      Capa de selección multi-lenguaje + analizador Python/Ruff
      availability-gated (AUD-AI-C4); la selección por ecosistemas y el caso
      Python se validan en la prueba E2E.
    reference: 'WI-111, WI-115'
    method: manual
  - criterion: >-
      **SC-05 Evidence Integrity** — cada hallazgo conserva origen, evidencia,
      confianza, severidad y límites, con
    status: passed
    evidence: >-
      El contrato de hallazgo (INI-001 + AUD-AI-C2) conserva
      origen/evidencia/confianza/severidad/límites, con stableFindingId
      (anti-duplicación) y cobertura honesta (anti-afirmaciones sin sustento).
    reference: 'WI-108, WI-109'
    method: manual
  - criterion: >-
      **SC-06 Consultative Report** — resumen ejecutivo, análisis por
      dimensiones, hallazgos, riesgos,
    status: passed
    evidence: >-
      Reporte consultivo (AUD-AI-C6): resumen ejecutivo, evaluación por 8
      dimensiones, hechos vs inferencias, riesgos, fortalezas y limitaciones;
      sin calificación global.
    reference: WI-112
    method: manual
  - criterion: >-
      **SC-07 Actionable Recommendations** — acciones con trazabilidad a
      hallazgos y justificación de prioridad/
    status: passed
    evidence: >-
      Recomendaciones (AUD-AI-C7): una por hallazgo con trazabilidad al
      findingId, prioridad (severidad), tipo (confianza), impacto/riesgo y
      esfuerzo pass-through o "no estimado".
    reference: WI-113
    method: manual
  - criterion: >-
      **SC-08 Progressive Planning** — recomendaciones convertibles en
      propuestas de Initiatives y Work Item
    status: passed
    evidence: >-
      Integración progresiva con Planning (AUD-AI-C8): propuestas de Work Item
      Candidates revisables y enlaces humano-gated, con handoff canónico; nada
      se materializa automáticamente.
    reference: WI-114
    method: manual
  - criterion: >-
      **SC-09 Provider Independence** — análisis asistido usable mediante
      entornos LLM compatibles sin proveedor
    status: passed
    evidence: >-
      El análisis asistido se consume vía skills/agente en entornos LLM
      compatibles; Kaddo no incrusta proveedor ni credencial LLM propia. La
      gobernanza (sin herramientas externas instaladas) se respetó en toda la
      iniciativa.
    reference: WI-107
    method: manual
  - criterion: >-
      **SC-10 Non-Destructive Operation** — las evaluaciones no modifican código
      ni conocimiento canónico sin
    status: passed
    evidence: >-
      Los builders consultivos (C6/C7/C8) son de solo lectura con pruebas de
      no-mutación; Admin expone el flujo de solo lectura (C9) y no materializa
      ni enlaza; el enlace sigue humano-gated vía audit link.
    reference: 'WI-113, WI-114, WI-115'
    method: manual
  - criterion: >-
      **SC-11 Existing Capability Compatibility** — permanecen funcionales los
      contratos, comandos y operaciones
    status: passed
    evidence: >-
      Todos los cambios fueron aditivos; las suites de INI-001 (Audit) e INI-002
      (Admin) permanecen en verde (pnpm test 2455 passed, pnpm build verde,
      smoke MCP PASSED) en el cierre (AUD-AI-C9).
    reference: WI-115
    method: manual
  - criterion: >-
      **SC-12 Real-World Validation** — prueba end-to-end documentada sobre
      proyectos representativos (incluido uno
    status: passed
    evidence: >-
      Prueba E2E determinista (AUD-AI-C9) sobre TypeScript, otro lenguaje
      (Python/Ruff), pre-AI y legacy, afirmando las invariantes de honestidad
      extremo a extremo; documentada en apps/docs.
    reference: WI-115
    method: manual
completed_at: '2026-12-09'
completion_decision:
  readiness: READY_TO_COMPLETE
  decided_at: '2026-12-09'
  reasons:
    - >-
      All success criteria are verified and committed scope is delivered. Human
      approval is still required to close.
---

# Kaddo Audit: AI-Assisted Technical Assessment & Actionable Remediation

> Capa de **motor/agente**. Evoluciona Kaddo Audit de un motor de hallazgos técnicos a una capacidad de
> evaluación consultiva asistida por IA. Es independiente de INI-002 (Admin Experience, capa de UI): cuando
> esta Initiative entregue contratos y capacidades, Admin los adopta por sus adaptadores existentes, sin
> detener ni reiniciar el trabajo de interfaz.

## Goal

Implementar un flujo de **AI-Assisted Technical Assessment** que evalúe proyectos desde una perspectiva
consultiva: comprender su estructura y arquitectura, evaluar código/seguridad/arquitectura/buenas prácticas/
mantenibilidad/pruebas/dependencias/riesgos combinando herramientas determinísticas con evaluación asistida
por agentes, verificar y clasificar hallazgos por evidencia/procedencia/severidad/confianza, generar un reporte
técnico y ejecutivo, proponer acciones priorizadas e integrarlas con Planning mediante aprobación humana, y
permitir reevaluaciones posteriores. El resultado no es un escáner adicional, sino una experiencia de
diagnóstico comparable en estructura y profundidad a una consultoría profesional, limitada a la evidencia y
cobertura realmente disponibles.

## Expected Value

El usuario recibe un diagnóstico consultivo del estado de su sistema, comprende los riesgos y problemas más
importantes y obtiene recomendaciones concretas para mejorar arquitectura, seguridad, calidad y
mantenibilidad, conectables con Planning como trabajo trazable y verificable. Soporta proyectos new, pre-AI y
legacy sin exigir conocimiento completo previo.

## Scope

Flujo funcional en seis fases sobre el **Shared Audit Core** existente, extendido de forma compatible:

1. **Discover** — comprender el proyecto (lenguajes, dependencias, módulos, arquitectura, interfaces,
   persistencia, config/infra/deploy, pruebas, docs, contexto Kaddo). Reutiliza `kaddo scan`, Discover y
   conocimiento existente. Distingue observado / documentado / hipótesis / desconocido.
2. **Assess** — (A) análisis determinístico orquestando analizadores según el stack; (B) evaluación asistida
   por un `audit-agent` con skills (Architecture, Code Quality, Security, Reliability & Testing, Legacy &
   Modernization), explicando conclusiones con evidencia y reconociendo límites.
3. **Validate** — consolidar hallazgos de herramientas y agentes con identidad, evidencia, procedencia,
   severidad, confianza, impacto, estado de verificación y límites. Separar hechos / sustentados / inferencias
   / no evaluados / posibles falsos positivos. Deduplicar sin perder procedencia.
4. **Report** — reporte consultivo con Executive Summary, Technical Assessment por dimensiones, Findings, Risk
   & Priority Overview (criterios explícitos, sin calificación global arbitraria), Recommendations y Assessment
   Limitations.
5. **Recommend** — transformar hallazgos validados en acciones priorizadas (problema, hallazgos, valor,
   impacto, riesgo de no actuar, esfuerzo, prioridad, dependencias, módulos, evidencia), identificando trabajo
   equivalente existente antes de proponer entidades nuevas.
6. **Plan & Track** — conectar con Delivery Planning (Hallazgos → Recomendaciones → Epic/Initiative →
   Candidates → Work Items aprobados), materializando solo lo aprobado y conservando trazabilidad. Continuous
   Assessment distingue hallazgos persistentes / nuevos / resueltos / no verificables / cambios de severidad.

### Principios de arquitectura

- **Shared Audit Core** como fuente común (CLI, MCP, Admin, agentes/skills, reportes, Planning), extendido de
  forma compatible.
- **Agent-Native, Provider-Agnostic** — sin proveedor LLM fijo; el `audit-agent` es instalable y reutilizable;
  no es requisito ejecutar un LLM dentro del CLI o Admin.
- **Evidence-Driven**, **Incremental & Non-Destructive**, **Multi-Language & Extensible**, **Progressive
  Knowledge**, y **No Parallel Implementations** (reutilizar y extender el Audit existente, no un motor nuevo).

## Out of Scope

Sustituir analizadores especializados; SAST propio; soportar todos los lenguajes desde el primer release;
pentesting activo; explotación de vulnerabilidades; certificación de seguridad/cumplimiento; corrección o
refactorización automática de código; integración obligatoria con IA comercial; creación automática de Epics/
Initiatives/Work Items; reescritura de la implementación actual de Audit; rediseño completo de Kaddo Admin;
ejecución autónoma y permanente de agentes.

## Success Criteria

- **SC-01 AI-Assisted Assessment** — proceso asistido por IA que examina código y arquitectura, produce
  hallazgos estructurados y conserva evidencias verificables.
- **SC-02 Complementary Analysis** — resultados determinísticos y de IA se consolidan sin perder procedencia ni
  confundir inferencias con hechos.
- **SC-03 Project State Compatibility** — la evaluación puede iniciar en proyectos new / pre-AI / legacy sin
  conocimiento completo.
- **SC-04 Multi-Language Extensibility** — la arquitectura de analizadores no depende de TypeScript y demuestra
  soporte para al menos un lenguaje adicional.
- **SC-05 Evidence Integrity** — cada hallazgo conserva origen, evidencia, confianza, severidad y límites, con
  controles anti-duplicación y anti-afirmaciones sin sustento.
- **SC-06 Consultative Report** — resumen ejecutivo, análisis por dimensiones, hallazgos, riesgos,
  recomendaciones y limitaciones.
- **SC-07 Actionable Recommendations** — acciones con trazabilidad a hallazgos y justificación de prioridad/
  impacto/esfuerzo cuando sea estimable.
- **SC-08 Progressive Planning** — recomendaciones convertibles en propuestas de Initiatives y Work Item
  Candidates, revisables antes de materializar.
- **SC-09 Provider Independence** — análisis asistido usable mediante entornos LLM compatibles sin proveedor
  fijo ni credencial LLM propia de Kaddo.
- **SC-10 Non-Destructive Operation** — las evaluaciones no modifican código ni conocimiento canónico sin
  acción autorizada; consultas y recomendaciones no generan mutaciones automáticas.
- **SC-11 Existing Capability Compatibility** — permanecen funcionales los contratos, comandos y operaciones
  existentes de Audit y sus consumidores de Core/MCP/Admin.
- **SC-12 Real-World Validation** — prueba end-to-end documentada sobre proyectos representativos (incluido uno
  legacy o pre-AI) con contraste entre hallazgos reportados y evidencia real.

## Dependencies

- **INI-001** — Kaddo Audit MVP (contratos, Discover, orquestador, analizadores, correlación, reporte).
- Capacidades existentes de **Audit Compare**, **Remediation Planning** y **Kaddo Knowledge**.
- **Relación con INI-002 (Admin Experience):** separación de capas. INI-002 implementa la UI sobre capacidades
  actuales; INI-003 amplía el motor. Admin incorporará las nuevas capacidades por sus adaptadores. Dos puntos
  de solape se gestionan explícitamente: **AUD-ADMIN-C3** (ejecución en Admin) consumirá **AUD-AI-C5**
  (handoff); **AUD-ADMIN-C7** (E2E de Admin) se absorbe en **AUD-AI-C9** (validación consultiva end-to-end).

## Work Item Candidates

Nueve candidatos (frontmatter `candidates`), **sin materializar**. Deben refinarse por el Initiative Agent
antes de materializar, determinando dependencias y entregas incrementales. Priorización inicial sugerida:
**C1 → C2 → C3** (agente, integración de hallazgos IA, baseline legacy/pre-AI) para probar cuanto antes la
experiencia objetivo; luego C4 (multilenguaje), C5 (handoff), C6 (reporte), C7 (recomendaciones), C8 (Planning)
y C9 (unificación + E2E). No materializar los nueve de golpe.

## Open Questions

- Alcance del primer conjunto de adaptadores multilenguaje (C4) y cuál es el "al menos un lenguaje adicional"
  de validación real.
- Forma exacta del contrato de handoff del agente (C5) y cómo lo consume `AUD-ADMIN-C3` de INI-002.
- Hasta qué punto el reporte consultivo (C6) extiende vs reescribe el reporte actual, manteniendo
  compatibilidad (SC-11).

## Validation Strategy

Escenarios: **A** TypeScript existente · **B** otro lenguaje · **C** pre-AI · **D** legacy · **E** evidencia
insuficiente (el agente registra incertidumbre y no concluye sin verificar) · **F** Planning (asociación o
candidatos, sin materialización automática) · **G** auditoría posterior (comparación, conservando límites del
motor) · **H** interfaces (CLI/MCP/Admin coherentes sobre el mismo contrato Core).

## Governance

Antes de materializar candidatos: analizar capacidades existentes (evitar duplicación), revisar contratos y
dependencias reales de Core, identificar lo reutilizable por agentes/skills, refinar candidatos y criterios, y
seleccionar el primer trabajo materializable. Durante la implementación: no reestructurar sin justificar,
preservar compatibilidad, no instalar/ejecutar herramientas externas sin autorización, no compartir código o
secretos con proveedores externos de forma implícita, ejecutar las pruebas de las superficies afectadas,
registrar evidencia por criterio de aceptación, y no alterar el alcance de otras Initiatives en curso. **Antes
de cualquier commit o push: presentar cambios, pruebas y evidencias para autorización humana explícita.** El
cierre sigue los mecanismos canónicos de verificación y aprobación de Kaddo.

## Learning

_Captured on completion._
