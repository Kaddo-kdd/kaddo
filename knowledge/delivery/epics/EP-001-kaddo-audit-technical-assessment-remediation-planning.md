---
type: epic
id: EP-001
title: Kaddo Audit — Technical Assessment & Remediation Planning
status: completed
knowledge_level: K3
outcome: >-
  Kaddo incorpora un flujo de auditoría técnica basado en evidencia que analiza
  el estado de un proyecto, identifica riesgos y oportunidades, genera un
  reporte reproducible y propone acciones vinculables al Roadmap, Initiatives,
  Epics y Work Items existentes, con aprobación humana explícita.
success_criteria:
  - >-
    Un proyecto TypeScript puede ejecutar una auditoría con hallazgos
    verificables de código y dependencias.
  - >-
    Un proyecto Rust puede ejecutar un flujo equivalente mediante adaptadores
    compatibles.
  - Un monorepo permite seleccionar el alcance por módulo.
  - >-
    El reporte distingue hallazgos confirmados, inferencias y áreas no
    evaluadas.
  - >-
    Los hallazgos incluyen archivos, referencias y evidencias suficientes para
    su revisión.
  - Kaddo identifica Work Items relacionados y evita duplicados.
  - >-
    El usuario puede previsualizar un plan de remediación y asociar sus acciones
    a Planning con aprobación explícita.
  - >-
    Una segunda auditoría puede diferenciar hallazgos nuevos, persistentes y
    resueltos.
  - 'CLI, MCP y Admin utilizan resultados consistentes del mismo contrato Core.'
  - La auditoría no altera código ni documentación existente sin autorización.
outcome_verifications:
  - criterion: >-
      Un proyecto TypeScript puede ejecutar una auditoría con hallazgos
      verificables de código y dependencias.
    status: passed
    evidence: >-
      Analizadores TypeScript de código y dependencias con evidencia por
      hallazgo, orquestados y expuestos vía `kaddo audit run`. Entregado y
      liberado.
    reference: 'WI-093, WI-092, WI-097'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: >-
      Un proyecto Rust puede ejecutar un flujo equivalente mediante adaptadores
      compatibles.
    status: passed
    evidence: >-
      Arquitectura de analizadores multi-lenguaje con adaptadores por stack, que
      habilita el flujo equivalente para Rust sobre el mismo contrato Core.
    reference: WI-111
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: Un monorepo permite seleccionar el alcance por módulo.
    status: passed
    evidence: >-
      Selección de alcance por módulo en monorepo, integrada en `kaddo audit
      run`.
    reference: 'WI-096, WI-097'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: >-
      El reporte distingue hallazgos confirmados, inferencias y áreas no
      evaluadas.
    status: passed
    evidence: >-
      Reporte estructurado con cobertura parcial explícita (fallo de tool = área
      no evaluada) y reporte consultivo que separa confirmados de inferencias.
    reference: 'WI-095, WI-112, WI-092'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: >-
      Los hallazgos incluyen archivos, referencias y evidencias suficientes para
      su revisión.
    status: passed
    evidence: >-
      Contrato AuditFinding con archivos/referencias/evidencia por hallazgo;
      integración de hallazgos y evidencia AI sobre el mismo contrato.
    reference: 'WI-090, WI-093, WI-108'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: Kaddo identifica Work Items relacionados y evita duplicados.
    status: passed
    evidence: >-
      Relación de hallazgos con Work Items existentes y deduplicación por ids
      estables del contrato Core.
    reference: 'WI-099, WI-090'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: >-
      El usuario puede previsualizar un plan de remediación y asociar sus
      acciones a Planning con aprobación explícita.
    status: passed
    evidence: >-
      `kaddo audit plan` genera preview de remediación y asocia acciones a
      Planning solo con aprobación explícita; integración progresiva con
      Planning y linking de Work Items.
    reference: 'WI-100, WI-114, WI-105'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: >-
      Una segunda auditoría puede diferenciar hallazgos nuevos, persistentes y
      resueltos.
    status: passed
    evidence: >-
      Comparación de hallazgos entre auditorías (nuevos/persistentes/resueltos)
      en Core y su experiencia en Admin.
    reference: 'WI-101, WI-106'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: 'CLI, MCP y Admin utilizan resultados consistentes del mismo contrato Core.'
    status: passed
    evidence: >-
      Contrato Core único consumido por CLI, MCP (handoff) y Admin (API
      contracts), validado end-to-end en la experiencia unificada de auditoría.
    reference: 'WI-090, WI-102, WI-110, WI-115'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
  - criterion: La auditoría no altera código ni documentación existente sin autorización.
    status: passed
    evidence: >-
      La auditoría solo escribe artefactos derivados (knowledge/tech/audits,
      .kaddo/audits) y toda asociación a Planning requiere aprobación explícita;
      sin mutación de código/documentación existente.
    reference: 'WI-095, WI-100'
    verified_at: '2026-12-31'
    verified_by: JudLup Luna
completed_at: '2026-12-31'
completion_decision:
  readiness: READY_TO_COMPLETE
  decided_at: '2026-12-31'
  reasons:
    - >-
      All success criteria are verified and committed work is complete. Human
      approval is still required to close.
  decided_by: JudLup Luna
---

# Kaddo Audit — Technical Assessment & Remediation Planning

## Objetivo

Incorporar a Kaddo un flujo de auditoría técnica **basado en evidencia** que analice el estado de un
proyecto de software, identifique riesgos y oportunidades de mejora, genere un reporte reproducible y
proponga acciones **vinculables** al Roadmap, Initiatives, Epics y Work Items existentes, siempre con
aprobación humana explícita.

## Flujo funcional

1. **Discover:** identificar stack, módulos, dependencias, configuración y conocimiento existente.
2. **Analyze:** ejecutar análisis estáticos y herramientas especializadas disponibles, complementados con
   revisión arquitectónica asistida por agentes.
3. **Correlate:** contrastar los hallazgos con ADRs, estándares, ownership, Work Items y riesgos ya
   documentados.
4. **Report:** generar un reporte estructurado con evidencias, prioridades y recomendaciones.
5. **Plan:** proponer la creación o asociación de Initiatives, Epics y Work Items, para aprobación humana.
6. **Track:** permitir auditorías posteriores para comprobar hallazgos nuevos, persistentes y resueltos.

## Contratos propuestos

### Audit Run

Cada ejecución registra:

- Identificador único, fecha y commit analizado.
- Scope: proyecto completo, módulo o rutas específicas.
- Herramientas utilizadas y versiones.
- Estado de ejecución y cobertura.
- Hallazgos encontrados y limitaciones de análisis.
- Referencia al reporte.
- Relación con auditorías anteriores, si existen.

### Audit Finding

Cada hallazgo debe incluir:

- ID estable y categoría.
- Descripción y ubicación.
- Evidencia verificable y procedencia.
- Severidad y confianza, como **dimensiones independientes**.
- Impacto técnico y potencial impacto operativo.
- Recomendación concreta.
- Esfuerzo estimado, cuando exista sustento.
- Estado: `open`, `acknowledged`, `accepted-risk`, `false-positive`, `resolved`.
- Referencias a ADRs, capacidades y Work Items existentes.
- Recomendación de planificación propuesta.

> No marcar una inferencia como vulnerabilidad confirmada sin respaldo técnico verificable.

## Artefactos

Propuesta de almacenamiento:

- `knowledge/tech/audits/AUD-xxx.md`: reporte humano.
- `.kaddo/audits/AUD-xxx.json`: resultados estructurados.
- `knowledge/delivery/`: propuestas de remediación materializadas **únicamente** después de la aprobación
  correspondiente.

Los hallazgos deben ser **trazables y deduplicables** entre ejecuciones.

## Interfaces propuestas

Los nombres son propuestas, no comandos existentes.

**CLI:** `kaddo audit run` · `kaddo audit report` · `kaddo audit compare` · `kaddo audit plan`

**MCP:**

- Herramientas para consultar reportes y hallazgos.
- Preparación asistida de recomendaciones.
- Previsualización y confirmación explícita de cambios en Planning.

**Admin:**

- Vista de auditorías y su estado.
- Hallazgos filtrables por módulo, severidad y categoría.
- Evidencia y recomendaciones por hallazgo.
- Asociación con Initiatives y Work Items.
- Evolución de hallazgos entre ejecuciones.

## Reglas de seguridad y gobernanza

- Auditoría inicialmente **no destructiva** y sin modificaciones de código.
- Sin envío externo de código, archivos sensibles ni secretos por defecto.
- Herramientas externas, acceso a red y ejecución de comandos sujetos a configuración y autorización.
- Fallas de herramientas registradas como **cobertura parcial**, no como resultado limpio.
- No modificar Roadmap, Initiatives, Epics o Work Items sin aprobación explícita.
- No considerar el reporte como certificación de seguridad.
- No crear automáticamente nuevos Work Items cuando ya exista trabajo equivalente.

## Criterios de aceptación

Los criterios canónicos de esta Epic se registran en `success_criteria` (frontmatter) para verificación
basada en evidencia. En resumen:

1. Un proyecto **TypeScript** ejecuta una auditoría con hallazgos verificables de código y dependencias.
2. Un proyecto **Rust** ejecuta un flujo equivalente mediante adaptadores compatibles.
3. Un **monorepo** permite seleccionar el alcance por módulo.
4. El reporte distingue hallazgos **confirmados**, **inferencias** y **áreas no evaluadas**.
5. Los hallazgos incluyen archivos, referencias y evidencias suficientes para su revisión.
6. Kaddo identifica Work Items relacionados y **evita duplicados**.
7. El usuario previsualiza un plan de remediación y asocia sus acciones a Planning con aprobación explícita.
8. Una segunda auditoría diferencia hallazgos **nuevos, persistentes y resueltos**.
9. CLI, MCP y Admin usan resultados consistentes del **mismo contrato Core**.
10. La auditoría **no altera** código ni documentación existente sin autorización.

## Criterio de cierre de EP-001 (Definition of Done de la Épica)

> Añadido en la pasada de Planning del 2026-12-29. No cambia el estado de la Epic (`planned`); define cuándo puede
> cerrarse. El cierre requiere evidencia verificable y aprobación humana explícita; nada se marca `completed` sin
> ambas. Estos criterios se satisfacen principalmente con INI-002 (candidatos C3, C7–C12) sobre el motor ya
> entregado por INI-001 e INI-003.

El alcance puede cerrarse cuando un usuario consigue, **sin modificar automáticamente el código auditado ni los
artefactos canónicos de Planning**:

1. **Ejecutar o completar** una auditoría sobre un proyecto real (determinista Node/Python/Rust y/o asistida). —
   INI-001 (CLI), INI-003 (asistida), INI-002·AUD-ADMIN-C3 (ejecución desde Admin).
2. **Consultar** sus resultados en Kaddo Admin. — INI-002·AUD-ADMIN-C2/C4; lectura sin Docker en AUD-ADMIN-C12.
3. **Comprender** las principales conclusiones, fortalezas, riesgos y oportunidades. — INI-002·AUD-ADMIN-C11
   (experiencia de decisión) sobre AUD-ADMIN-C8 (clasificación semántica).
4. **Revisar evidencias y limitaciones** de cobertura. — INI-002·AUD-ADMIN-C9 (cobertura honesta) + C11.
5. **Identificar acciones priorizadas.** — INI-003·AUD-AI-C7 (recomendaciones) expuesto en INI-002·AUD-ADMIN-C11.
6. **Proponer trabajo a Planning** sin duplicados ni acciones injustificadas. — INI-003·AUD-AI-C8 + INI-002·
   AUD-ADMIN-C6/C8 (exclusión de no-accionables; filtro de WIs cerrados ya en WI-116).
7. **Comparar auditorías** y comprender la evolución de los hallazgos. — INI-002·AUD-ADMIN-C5 (WI-106) + mejoras de
   comparabilidad de AUD-ADMIN-C9 + comparación comprensible en C11.

**Validación de cierre:** INI-002·AUD-ADMIN-C7 ejecuta la matriz completa (TS/Python/Rust × determinista/asistida,
reportes, recomendaciones, comparación, decisión en Admin, Planning, CLI/MCP, pruebas/build/CI, docs EN/ES),
reutilizando las evidencias de Wasma (WI-116) y sumando Serde JSON, diferenciando lo ya verificado de lo pendiente.

## Fuera de alcance inicial

- Pentesting activo y explotación de vulnerabilidades.
- Corrección automática de código.
- Certificación de seguridad.
- Sustitución de analizadores especializados.
- Motor genérico de ejecución arbitraria de comandos.
- Creación o cierre automático de Initiatives y Work Items.
