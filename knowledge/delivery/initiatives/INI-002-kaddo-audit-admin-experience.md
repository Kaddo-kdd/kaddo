---
type: initiative
id: INI-002
title: 'Kaddo Audit: Admin Experience'
status: planned
knowledge_level: K3
domains:
  - Tech
  - Delivery
  - Product Experience
related_capabilities: []
created_at: '2026-11-27'
external_links: []
candidates:
  - id: AUD-ADMIN-C1
    title: Audit API Contracts & Core Integration
    type: feature
    suggested_knowledge_level: K3
    expected_value: 'Una API coherente sobre el motor existente, sin duplicación de lógica.'
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** INI-001, WI-101


      Implementar los adaptadores de Admin Server para consulta de ejecuciones,
      hallazgos, comparaciones y previews, reutilizando Core.


      Incluye definir las operaciones controladas de ejecución y asociación, sus
      validaciones y los contratos que consumirá el frontend.


      **Expected value:** Una API coherente sobre el motor existente, sin
      duplicación de lógica.


      **Source signals:** EP-001 AC-9, AC-10.
    source_signals:
      - EP-001 AC-9
      - EP-001 AC-10
    dependencies:
      - INI-001
      - WI-101
    materialized_as: WI-102
  - id: AUD-ADMIN-C2
    title: Audit Explorer & Navigation
    type: feature
    suggested_knowledge_level: K2
    expected_value: Centralizar la consulta de auditorías dentro de Kaddo Admin.
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K2  

      **Priority:** High  

      **Dependencies:** AUD-ADMIN-C1


      Incorporar la sección Audit a Admin, con listado de ejecuciones, métricas,
      estados, empty states y navegación al detalle.


      **Expected value:** Centralizar la consulta de auditorías dentro de Kaddo
      Admin.


      **Source signals:** EP-001 AC-4, AC-9.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-9
    dependencies:
      - AUD-ADMIN-C1
    materialized_as: WI-103
  - id: AUD-ADMIN-C3
    title: Audit Execution Experience
    type: feature
    suggested_knowledge_level: K3
    expected_value: Ejecutar auditorías desde Admin sin utilizar manualmente el CLI.
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Status:** Desaparcado y re-acotado (2026-12-29) al **carril
      determinista**.

      **Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2, AUD-ADMIN-C10


      Construir el flujo visual para seleccionar el alcance, iniciar auditorías
      y presentar su resultado. La ruta `POST /api/v1/admin/audits/run` y el
      adaptador `runAuditAdmin` **ya existen** (server.ts, audit-adapter.ts);
      las brechas confirmadas son (a) **no hay UI** que las consuma y (b)
      `runAuditAdmin` **sólo admite package managers Node**
      (`npm/pnpm/yarn/bun`), así que no ejecuta Python ni Rust pese a que Core
      ya los soporta (`selectAnalyzers`, Ruff/cargo-audit).


      Reutilizar la ejecución de Core y el sandbox aislado existentes, con
      manejo explícito de errores, estados, recuperación y confirmaciones;
      conservar las garantías de aislamiento. El handoff AI-assisted desde Admin
      queda **fuera de alcance** (es CLI/MCP, AUD-AI-C5).


      **Expected value:** Ejecutar auditorías deterministas (Node/Python/Rust)
      desde Admin sin utilizar manualmente el CLI.


      **Source signals:** EP-001 AC-1, AC-3, AC-9, AC-10; validación real
      WI-116.
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-3
      - EP-001 AC-9
      - EP-001 AC-10
    dependencies:
      - AUD-ADMIN-C1
      - AUD-ADMIN-C2
      - AUD-ADMIN-C10
    materialized_as: WI-130
  - id: AUD-ADMIN-C4
    title: Findings & Evidence Explorer
    type: feature
    suggested_knowledge_level: K2
    expected_value: Facilitar el análisis técnico y la interpretación de riesgos.
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K2  

      **Priority:** High  

      **Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2


      Implementar filtros, detalle de hallazgos, evidencia, procedencia,
      recomendaciones y referencias a conocimiento existente.


      Diferenciar severidad y confianza, y visualizar cobertura parcial.


      **Expected value:** Facilitar el análisis técnico y la interpretación de
      riesgos.


      **Source signals:** EP-001 AC-4, AC-5, AC-9.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-5
      - EP-001 AC-9
    dependencies:
      - AUD-ADMIN-C1
      - AUD-ADMIN-C2
    materialized_as: WI-104
  - id: AUD-ADMIN-C5
    title: Audit Comparison Experience
    type: feature
    suggested_knowledge_level: K2
    expected_value: Visualizar la evolución de hallazgos entre ejecuciones.
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K2  

      **Priority:** Medium  

      **Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2, WI-101


      Implementar la selección y comparación de dos auditorías, utilizando las
      clasificaciones calculadas por `compareAuditRuns`.


      Mostrar advertencias de comparabilidad, diferencias y hallazgos no
      verificables.


      **Expected value:** Visualizar la evolución de hallazgos entre
      ejecuciones.


      **Source signals:** EP-001 AC-8, AC-9.
    source_signals:
      - EP-001 AC-8
      - EP-001 AC-9
    dependencies:
      - AUD-ADMIN-C1
      - AUD-ADMIN-C2
      - WI-101
    materialized_as: WI-106
  - id: AUD-ADMIN-C6
    title: Remediation Planning & Work Item Linking
    type: feature
    suggested_knowledge_level: K3
    expected_value: Convertir los hallazgos en acciones trazables sin crear trabajo duplicado.
    notes: >-
      **Type:** Feature  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C4, WI-099, WI-100


      Integrar previews de remediación y permitir vincular hallazgos con Work
      Items existentes mediante aprobación explícita.


      Preservar asociaciones, evidencias y navegación contextual hacia Planning.


      **Expected value:** Convertir los hallazgos en acciones trazables sin
      crear trabajo duplicado.


      **Source signals:** EP-001 AC-6, AC-7, AC-9, AC-10.
    source_signals:
      - EP-001 AC-6
      - EP-001 AC-7
      - EP-001 AC-9
      - EP-001 AC-10
    dependencies:
      - AUD-ADMIN-C1
      - AUD-ADMIN-C4
      - WI-099
      - WI-100
    materialized_as: WI-105
  - id: AUD-ADMIN-C7
    title: 'End-to-End Validation, UX & Documentation'
    type: chore
    suggested_knowledge_level: K2
    expected_value: >-
      Entregar una experiencia integrada, verificable y consistente con el
      producto.
    notes: >-
      **Type:** Chore  

      **Knowledge Level:** K2  

      **Priority:** High  

      **Status:** Desaparcado y reconciliado (2026-12-29) como **validación
      final de cierre de EP-001**.

      **Dependencies:** AUD-ADMIN-C3, C8, C9, C10, C11, C12


      Validación end-to-end de cierre de EP-001, **sin duplicar** lo ya
      verificado: WI-115 (E2E consultivo determinista sobre
      TS/Python/pre-AI/legacy) y WI-116 (validación real Rust/Wasma). Cubre la
      matriz completa: TypeScript, Python y Rust; auditorías deterministas y
      asistidas; reportes y recomendaciones; comparación de ejecuciones;
      experiencia consultiva de decisión en Admin; integración con Planning;
      coherencia CLI/MCP; pruebas, build y CI; documentación EN/ES. Diferencia
      explícitamente verificaciones ya realizadas (Wasma) de pruebas pendientes
      (Serde JSON y las superficies nuevas C8–C12).


      **Expected value:** Entregar una experiencia integrada, verificable y
      consistente, que satisfaga los criterios de cierre de EP-001.


      **Source signals:** EP-001 AC-9, AC-10; cierre de EP-001.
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
    materialized_as: WI-131
  - id: AUD-ADMIN-C8
    title: Finding Semantic Classification & Action-Needed (Core)
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Hallazgos clasificables por significado (issue/risk/improvement/strength/
      observation/unknown) y por necesidad de acción, base de la experiencia de
      decisión y de la exclusión de no-accionables de la remediación.
    notes: >-
      **Type:** Feature (Core)  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** INI-001 (contrato AuditFinding), INI-003 (hallazgos de
      agente)


      Extender el contrato `AuditFinding` de forma **compatible** con (1) un
      `kind` semántico — `issue` | `risk` | `improvement` | `strength` |
      `observation` | `unknown` — derivado de
      `category`/`severity`/`confidence`/`source` cuando no venga explícito, y
      (2) una dimensión `actionNeeded` **independiente** de severidad y
      confianza. `strength`/`observation` sin acción quedan **excluidos** de
      `buildRemediationRecommendations` y `buildPlanningProposal`. Hoy
      `category` es string libre y no existe `actionNeeded`; las "fortalezas"
      sólo se derivan por cobertura en el reporte consultivo.


      **Expected value:** Base semántica compartida por CLI/MCP/Admin para
      responder "¿qué necesita atención?" sin inflar la remediación con
      no-accionables.


      **Source signals:** EP-001 AC-4, AC-5, AC-6; pendiente A.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-5
      - EP-001 AC-6
    dependencies:
      - INI-001
      - INI-003
    materialized_as: WI-132
  - id: AUD-ADMIN-C9
    title: Assessment Coverage & Reporting Accuracy (Core)
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Ejecución exitosa y cobertura completa quedan separadas; se registran las
      dimensiones realmente evaluadas y no se declara cobertura completa sin
      evidencia.
    notes: >-
      **Type:** Feature (Core)  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** INI-001, INI-003


      Corregir inconsistencias detectadas en auditorías asistidas: (1) **separar
      ejecución exitosa de cobertura completa**; (2) **registrar las dimensiones
      efectivamente evaluadas** (hoy el reporte consultivo las *infiere* de
      `coverage.evaluated` + dimensiones con hallazgos, lo que puede marcar como
      "evaluado, sin hallazgos" una dimensión no evaluada, o viceversa); (3)
      **no declarar cobertura completa sin evidencia suficiente**; (4) preservar
      compatibilidad con auditorías históricas; (5) mantener consistencia
      CLI/MCP/ Admin; (6) **mejorar las advertencias de comparabilidad** cuando
      las corridas tienen metadatos diferentes (herramientas, alcance, estado).


      **Expected value:** Reportes honestos que no sobre-afirmen cobertura y
      permiten confiar en la comparación de auditorías.


      **Source signals:** EP-001 AC-4, AC-8; pendiente B.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-8
    dependencies:
      - INI-001
      - INI-003
    materialized_as: WI-133
  - id: AUD-ADMIN-C10
    title: Ecosystem-Aware Baseline (Core)
    type: feature
    suggested_knowledge_level: K2
    expected_value: >-
      El baseline no reporta ausencia de pruebas/config en proyectos cuyo
      ecosistema usa otras convenciones (Rust/Cargo, Python).
    notes: >-
      **Type:** Feature (Core)  

      **Knowledge Level:** K2  

      **Priority:** High  

      **Dependencies:** INI-001 (discovery/baseline), AUD-AI-C4 (multi-lenguaje)


      `detectConfigs` (discovery.ts) detecta `test` **sólo** con config JS/TS
      (vitest/jest/playwright) y `lint`/`typescript` análogamente; un proyecto
      Rust/Cargo o Python cae como `test:false` y el baseline reporta "No test
      configuration was detected" (falso negativo). Hacer la detección de tests
      y config **consciente del ecosistema** (convenciones de Cargo, pytest,
      etc.) y **distinguir** pruebas *detectadas* / *ejecutadas* / *no
      evaluadas*. **No** ampliar el alcance con nuevos analizadores.


      **Expected value:** Baseline honesto por ecosistema; sin falsos "sin
      pruebas".


      **Source signals:** EP-001 AC-1, AC-2, AC-4; pendiente D.
    source_signals:
      - EP-001 AC-1
      - EP-001 AC-2
      - EP-001 AC-4
    dependencies:
      - INI-001
    materialized_as: WI-134
  - id: AUD-ADMIN-C11
    title: Consultative Decision Experience (Admin)
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Admin pasa de una interfaz centrada en ejecuciones a una experiencia de
      diagnóstico orientada a decisiones.
    notes: >-
      **Type:** Feature (Admin / visual)  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** AUD-ADMIN-C8, AUD-ADMIN-C9, AUD-ADMIN-C12, WI-106
      (compare)


      Hoy la capa consultiva en Admin (WI-115) vive como tres secciones
      colapsables al pie del detalle de una corrida y el reporte se muestra como
      **Markdown volcado**. Evolucionar a una experiencia de decisión:
      **overview consultivo del proyecto**, **resumen ejecutivo estructurado
      respaldado por hallazgos**, riesgos/oportunidades/fortalezas/observaciones
      como secciones de primer nivel (usando el `kind` de C8), **recomendaciones
      priorizadas** por evidencia e impacto, **exploración de evidencias y
      limitaciones**, y **comparación histórica comprensible**. Excluir
      fortalezas/observaciones sin acción de las propuestas automáticas de
      remediación. Integración con Planning **sin crear trabajo
      automáticamente**. Sin puntuaciones globales arbitrarias ni un segundo
      motor. Debe responder rápido: ¿qué se encontró? ¿qué está bien? ¿qué
      necesita atención? ¿qué hacer primero?


      **Expected value:** Un usuario entiende el estado del proyecto y decide,
      no sólo navega ejecuciones.


      **Source signals:** EP-001 AC-4, AC-5, AC-7, AC-8, AC-9; pendiente A.
    source_signals:
      - EP-001 AC-4
      - EP-001 AC-5
      - EP-001 AC-7
      - EP-001 AC-8
      - EP-001 AC-9
    dependencies:
      - AUD-ADMIN-C8
      - AUD-ADMIN-C9
      - AUD-ADMIN-C12
    materialized_as: WI-135
  - id: AUD-ADMIN-C12
    title: Historical Audit Read Without Docker (Admin)
    type: feature
    suggested_knowledge_level: K3
    expected_value: >-
      Consultar auditorías históricas (detalle/consultivo/comparación) sin
      exigir Docker cuando no hace falta descubrimiento aislado.
    notes: >-
      **Type:** Feature (Admin / disponibilidad)  

      **Knowledge Level:** K3  

      **Priority:** High  

      **Dependencies:** AUD-ADMIN-C1, INI-002 (diseño de aislamiento)


      `listAuditsAdmin` ya lee sin Docker, pero `getAuditAdmin` (detalle),
      `previewAuditAdmin`, `compareAuditsAdmin`, `consultativeAuditAdmin`,
      `recommendAuditAdmin` y `proposeAuditAdmin` invocan
      `discoverAuditIsolated` (sandbox Docker) en **cada lectura**. Permitir la
      **consulta segura de auditorías históricas sin exigir Docker** cuando no
      sea necesario ejecutar descubrimiento aislado (p. ej. reutilizando datos
      persistidos/correlación ya guardada, o una lectura host-side acotada),
      **conservando** las garantías de aislamiento para la **ejecución** de
      analizadores y la lectura de código no confiable, con estados de error y
      recuperación claros (se apoya en el 503 accionable
      `AUDIT_SANDBOX_UNAVAILABLE` de WI-116).


      **Expected value:** La lectura consultiva no depende de Docker; el
      aislamiento se reserva para lo que de verdad lo requiere.


      **Source signals:** EP-001 AC-9, AC-10; pendiente C (lectura).
    source_signals:
      - EP-001 AC-9
      - EP-001 AC-10
    dependencies:
      - AUD-ADMIN-C1
    materialized_as: WI-136
priority: high
source: manual
epic: EP-001
---

# Initiative — Kaddo Audit: Admin Experience

**Type:** Initiative  
**Epic:** EP-001 — Kaddo Audit: Technical Assessment & Remediation Planning  
**Status:** Planned  
**Priority:** High  
**Knowledge Level:** K3  
**Domains:** Tech, Delivery, Product Experience  
**Dependencies:** INI-001 — Kaddo Audit MVP (completed), WI-101 — Audit Compare (completed)  
**ID:** Asignar mediante Kaddo.

> **Re-secuenciación (2026-12-07, por aparición de INI-003 — AI-Assisted Technical Assessment).**
> INI-002 es la capa de UI sobre el motor actual; INI-003 amplía el motor. Para no construir trabajo que se
> rehará cuando llegue el motor consultivo, los candidatos restantes se re-secuencian:
> - **AUD-ADMIN-C5 (Comparación, read-only):** acoplamiento bajo con INI-003 → **siguiente a terminar** en
>   INI-002.
> - **AUD-ADMIN-C3 (Ejecución, write):** **aparcado** — depende del handoff del agente (INI-003 · AUD-AI-C5);
>   se retoma cuando ese contrato esté definido (o se acota explícitamente al run determinístico actual).
> - **AUD-ADMIN-C7 (E2E/UX/docs):** **aparcado** — se solapa con INI-003 · AUD-AI-C9 (validación consultiva
>   end-to-end); se absorbe allí en lugar de hacerse como finale de INI-002.
> Completados: C1 (WI-102), C2 (WI-103), C4 (WI-104), C6 (WI-105). Plan: terminar C5, mergear PR #15, y
> arrancar INI-003 en paralelo (C1→C2→C3), sin materializar los 9 candidatos de golpe.

> **Actualización de Planning (2026-12-29, tras la validación real de INI-003/WI-116 sobre Wasma y Serde JSON).**
> INI-003 (motor) quedó **completada** y WI-116 entregó cuatro seguimientos del carril determinista (Rust/Cargo
> en `selectAnalyzers`, filtro de WIs cerrados, error accionable de sandbox, leyenda de dos carriles). Esta pasada
> contrasta el Planning con el código real e incorpora los pendientes confirmados en **candidatos nuevos y
> ajustes**, reutilizando EP-001 e INI-002 (sin nueva Epic/Initiative). Se **desaparca y re-acota** C3 y C7, y se
> añaden C8–C12, separando **Core** (contrato/baseline), **disponibilidad en Admin** (ejecución y lectura) y
> **experiencia visual** (decisión consultiva), cada uno con ACs y validaciones independientes:
> - **AUD-ADMIN-C3 (Ejecución desde Admin):** **desaparcado y re-acotado al carril determinista**. La ruta
>   `POST /audits/run` y `runAuditAdmin` **ya existen**; faltan (a) **UI de ejecución** en el frontend y (b)
>   **paridad multi-lenguaje** (hoy `runAuditAdmin` sólo admite package managers Node). El handoff AI-assisted
>   desde Admin sigue fuera de alcance (es CLI/MCP, AUD-AI-C5).
> - **AUD-ADMIN-C7 (Validación E2E y cierre):** **desaparcado y reconciliado** con WI-115 (E2E consultivo) y
>   WI-116 (Rust/Wasma). Se re-acota a la **validación final de cierre de EP-001**, diferenciando lo ya verificado
>   de lo pendiente (Serde JSON, experiencia de decisión, ejecución multi-lenguaje y lectura sin Docker).
> - **AUD-ADMIN-C8 (Core):** clasificación semántica de hallazgos + dimensión *action-needed*.
> - **AUD-ADMIN-C9 (Core):** exactitud de cobertura y reporte (ejecución exitosa ≠ cobertura completa).
> - **AUD-ADMIN-C10 (Core):** baseline consciente del ecosistema (tests/config Rust/Python).
> - **AUD-ADMIN-C11 (Admin/visual):** experiencia consultiva orientada a decisiones.
> - **AUD-ADMIN-C12 (Admin/disponibilidad):** lectura de auditorías históricas sin exigir Docker.
> Secuencia sugerida y dependencias: ver §6 (Secuencia de implementación). No materializar los candidatos de golpe;
> cada uno se refina y materializa de a uno con aprobación humana.

## 1. Context & Problem

Kaddo Audit ya dispone de un motor de auditoría técnica construido sobre contratos compartidos en Core, con capacidades para ejecutar análisis, consultar hallazgos, generar reportes, comparar auditorías y previsualizar remediaciones.

Estas capacidades están disponibles principalmente mediante CLI.

Actualmente, Kaddo Admin no proporciona una experiencia dedicada para gestionar auditorías técnicas. Un usuario que trabaja desde la interfaz visual debe recurrir a comandos para ejecutar análisis, inspeccionar resultados y relacionar hallazgos con Work Items.

Esto fragmenta la experiencia del producto y limita la accesibilidad de Audit para usuarios que prefieren interactuar visualmente con el conocimiento y la planificación.

## 2. Objective

Incorporar Kaddo Audit dentro de Kaddo Admin mediante una experiencia visual que permita ejecutar, consultar, analizar y comparar auditorías técnicas, además de vincular hallazgos con Work Items existentes.

La implementación debe aprovechar los contratos y capacidades existentes de Core, asegurando consistencia entre CLI y Admin.

Admin no debe implementar un segundo motor de auditoría.

## 3. Expected Outcome

Un usuario puede abrir Kaddo Admin y completar el siguiente recorrido:

1. Acceder al módulo Audit.
2. Consultar auditorías anteriores y su estado.
3. Ejecutar una nueva auditoría, definiendo el alcance.
4. Visualizar los resultados, hallazgos y limitaciones.
5. Filtrar y examinar la evidencia de cada hallazgo.
6. Comparar dos auditorías para evaluar cambios.
7. Consultar recomendaciones de remediación.
8. Asociar hallazgos con Work Items existentes mediante aprobación explícita.
9. Navegar desde el hallazgo al Work Item relacionado.

Todo esto sin ejecutar manualmente comandos CLI.

## 4. Functional Scope

### 4.1. Audit Explorer

Incorporar una sección **Audit** en la navegación principal de Kaddo Admin.

Debe presentar:

- Historial de auditorías.
- Fecha e identificador de ejecución.
- Estado: completed, partial o failed.
- Alcance evaluado.
- Cantidad de hallazgos.
- Distribución por severidad.
- Cobertura y limitaciones.
- Acciones para consultar, ejecutar o comparar auditorías.

Si no existen auditorías, mostrar una experiencia inicial que permita ejecutar la primera.

La interfaz debe seguir el sistema visual existente de Kaddo Admin, con compatibilidad para light mode y dark mode.

### 4.2. Execute Audit

Permitir ejecutar una auditoría desde Admin.

El usuario puede definir:

- Proyecto completo.
- Módulos seleccionados.
- Rutas específicas, cuando el motor las admita.

La ejecución debe utilizar el motor existente y los contratos canónicos de Audit.

El sistema debe:

- Mostrar el alcance que se ejecutará.
- Requerir una acción explícita del usuario para iniciar.
- Mostrar estado de ejecución y resultado.
- Gestionar errores y cobertura parcial.
- Evitar ejecuciones duplicadas por reintentos de interfaz.
- Permitir consultar el resultado una vez finalizado.

La operación debe conservar las mismas restricciones de ejecución y conectividad del motor existente, sin introducir permisos implícitos por utilizar Admin.

La publicación de reportes canónicos continúa requiriendo autorización independiente.

### 4.3. Findings Explorer

Construir una vista que permita analizar los hallazgos de una ejecución.

Información requerida:

- Identificador estable.
- Título y descripción.
- Categoría.
- Severidad.
- Confianza.
- Estado.
- Archivo, línea o componente afectado, cuando exista.
- Evidencia y procedencia.
- Impacto disponible.
- Recomendación.
- Relaciones con ADRs, capacidades, riesgos y Work Items.

Filtros:

- Severidad.
- Categoría.
- Confianza.
- Módulo.
- Estado, cuando esté disponible en el contrato persistido.

Distinguir claramente hallazgos confirmados, inferencias y áreas no evaluadas.

No presentar un análisis parcial como una auditoría limpia.

### 4.4. Audit Comparison

Incorporar una experiencia visual para comparar dos ejecuciones persistidas mediante el motor existente de `audit compare`.

Permitir seleccionar una auditoría base y una posterior.

Mostrar:

- Hallazgos persistentes.
- Hallazgos nuevos.
- Hallazgos resueltos.
- Hallazgos no verificables.
- Cambios de severidad, confianza, estado y evidencia.
- Advertencias sobre diferencias de cobertura, herramientas y alcance.

La interfaz debe conservar las clasificaciones conservadoras calculadas por Core.

No reinterpretar un hallazgo `unverifiable` como resuelto o nuevo.

### 4.5. Remediation Planning

Integrar la previsualización disponible mediante `audit plan`.

La experiencia debe mostrar acciones recomendadas para cada hallazgo, incluyendo:

- Severidad y confianza.
- Evidencia.
- Recomendación de remediación.
- Work Items existentes relacionados.
- Asociaciones previamente aprobadas.
- Sugerencias pendientes de revisión.

Permitir seleccionar un Work Item existente y confirmar su asociación con el hallazgo.

La asociación debe utilizar la operación canónica, preservar la revisión del Work Item y evitar duplicados.

El preview no debe modificar Planning.

No crear automáticamente Initiatives, Epics o Work Items. La generación de nuevas entidades de remediación se abordará mediante una evolución posterior de Planning.

### 4.6. Planning Integration

Desde el detalle de un hallazgo, permitir navegar al Work Item asociado, conservando el contexto de origen.

Cuando existan relaciones aprobadas, mostrarlas tanto en Audit como en la experiencia de Work Items, reutilizando las convenciones de navegación existentes.

No modificar el lifecycle de Work Items o Initiatives como consecuencia de ejecutar una auditoría.

### 4.7. API & Shared Core

Incorporar los contratos necesarios en Admin Server para consumir las capacidades existentes de Core.

La API debe permitir:

- Listar auditorías.
- Consultar una auditoría específica.
- Consultar hallazgos filtrados.
- Ejecutar una auditoría mediante una operación controlada.
- Comparar ejecuciones.
- Consultar un preview de remediación.
- Vincular un hallazgo con un Work Item mediante confirmación.

Reutilizar las funciones de Core y sus contratos. Solo incorporar nuevos adaptadores cuando sean necesarios para el entorno Admin.

Mantener las validaciones de sesión, identificadores, rutas y permisos que correspondan.

No ejecutar comandos arbitrarios recibidos desde el navegador.

## 5. Work Item Candidates

Los siguientes candidatos constituyen una descomposición inicial. Deben revisarse y refinarse antes de materializarlos.

### AUD-ADMIN-C1 — Audit API Contracts & Core Integration

**Type:** Feature  
**Knowledge Level:** K3  
**Priority:** High  
**Dependencies:** INI-001, WI-101

Implementar los adaptadores de Admin Server para consulta de ejecuciones, hallazgos, comparaciones y previews, reutilizando Core.

Incluye definir las operaciones controladas de ejecución y asociación, sus validaciones y los contratos que consumirá el frontend.

**Expected value:** Una API coherente sobre el motor existente, sin duplicación de lógica.

**Source signals:** EP-001 AC-9, AC-10.

### AUD-ADMIN-C2 — Audit Explorer & Navigation

**Type:** Feature  
**Knowledge Level:** K2  
**Priority:** High  
**Dependencies:** AUD-ADMIN-C1

Incorporar la sección Audit a Admin, con listado de ejecuciones, métricas, estados, empty states y navegación al detalle.

**Expected value:** Centralizar la consulta de auditorías dentro de Kaddo Admin.

**Source signals:** EP-001 AC-4, AC-9.

### AUD-ADMIN-C3 — Audit Execution Experience (desaparcado, re-acotado 2026-12-29)

**Type:** Feature · **Knowledge Level:** K3 · **Priority:** High  
**Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2, AUD-ADMIN-C10

- **Problema.** La ejecución de auditorías deterministas desde Admin está **a medias**: la ruta
  `POST /api/v1/admin/audits/run` y el adaptador `runAuditAdmin` existen (con sandbox aislado e idempotencia por
  `requestId`), pero (a) **ningún componente del frontend los consume** (no hay UI de ejecución; `api.ts` no
  expone `runAudit`) y (b) `runAuditAdmin` **rechaza todo package manager que no sea Node**
  (`npm/pnpm/yarn/bun`), de modo que **no ejecuta Python ni Rust** aunque Core ya selecciona Ruff y cargo-audit.
- **Resultado esperado.** Un usuario ejecuta una auditoría **determinista** (Node/Python/Rust) desde Admin,
  elige el alcance, ve estado/resultado y errores accionables, sin usar el CLI.
- **Alcance.** UI de ejecución (selección de alcance, inicio, progreso, resultado) sobre la ruta existente;
  levantar la restricción Node-only de `runAuditAdmin` para cubrir los ecosistemas que Core soporta; preservar
  sandbox/idempotencia; recuperación clara cuando el sandbox o una herramienta no está disponible. **Fuera:** el
  handoff AI-assisted desde Admin (es CLI/MCP, AUD-AI-C5); materializar/enlazar Planning desde la ejecución.
- **Criterios de aceptación.**
  - [ ] El frontend ofrece iniciar una auditoría determinista con selección de alcance y consume
    `POST /audits/run`, mostrando estado, resultado y errores; evita ejecuciones duplicadas (reusa `requestId`).
  - [ ] `runAuditAdmin` selecciona analizadores para **Node, Python y Rust** según las capacidades de Core
    (`selectAnalyzers`), degradando honestamente a `partial`/`failed` si falta la herramienta; sin instalar nada.
  - [ ] Se conservan las garantías de aislamiento (sandbox Docker para ejecución) y los permisos/validaciones de
    Admin Server; sin permisos implícitos por usar Admin.
  - [ ] Estados de error y recuperación claros cuando el sandbox o una capacidad no está disponible.
- **Dependencias.** AUD-ADMIN-C1 (API), AUD-ADMIN-C2 (navegación), **AUD-ADMIN-C10** (baseline/ecosistema para
  que la selección multi-lenguaje sea honesta).
- **Evidencia de validación requerida.** Tests de `admin-server` (selección por ecosistema, rechazo/sin-instalar
  cuando falta la herramienta, idempotencia); test/render del frontend de ejecución; prueba manual Node/Python/
  Rust; `pnpm test`/`pnpm build`/smoke MCP en verde.

### AUD-ADMIN-C4 — Findings & Evidence Explorer

**Type:** Feature  
**Knowledge Level:** K2  
**Priority:** High  
**Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2

Implementar filtros, detalle de hallazgos, evidencia, procedencia, recomendaciones y referencias a conocimiento existente.

Diferenciar severidad y confianza, y visualizar cobertura parcial.

**Expected value:** Facilitar el análisis técnico y la interpretación de riesgos.

**Source signals:** EP-001 AC-4, AC-5, AC-9.

### AUD-ADMIN-C5 — Audit Comparison Experience

**Type:** Feature  
**Knowledge Level:** K2  
**Priority:** Medium  
**Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C2, WI-101

Implementar la selección y comparación de dos auditorías, utilizando las clasificaciones calculadas por `compareAuditRuns`.

Mostrar advertencias de comparabilidad, diferencias y hallazgos no verificables.

**Expected value:** Visualizar la evolución de hallazgos entre ejecuciones.

**Source signals:** EP-001 AC-8, AC-9.

### AUD-ADMIN-C6 — Remediation Planning & Work Item Linking

**Type:** Feature  
**Knowledge Level:** K3  
**Priority:** High  
**Dependencies:** AUD-ADMIN-C1, AUD-ADMIN-C4, WI-099, WI-100

Integrar previews de remediación y permitir vincular hallazgos con Work Items existentes mediante aprobación explícita.

Preservar asociaciones, evidencias y navegación contextual hacia Planning.

**Expected value:** Convertir los hallazgos en acciones trazables sin crear trabajo duplicado.

**Source signals:** EP-001 AC-6, AC-7, AC-9, AC-10.

### AUD-ADMIN-C7 — End-to-End Validation & EP-001 Closure (desaparcado, reconciliado 2026-12-29)

**Type:** Chore · **Knowledge Level:** K2 · **Priority:** High  
**Dependencies:** AUD-ADMIN-C3, C8, C9, C10, C11, C12

- **Problema.** La validación end-to-end estaba aparcada por solaparse con AUD-AI-C9 (WI-115). Hoy existe E2E
  consultivo determinista (WI-115) y validación real Rust/Wasma (WI-116), pero **no** una validación de cierre que
  cubra la matriz completa con las superficies nuevas (C8–C12) ni un segundo codebase real (Serde JSON).
- **Resultado esperado.** Evidencia suficiente para cerrar EP-001 (ver §Criterio de cierre en EP-001), sin
  **duplicar** validaciones ya realizadas.
- **Alcance.** Validación final que cubra: TypeScript, Python y Rust; auditorías deterministas y asistidas;
  reportes y recomendaciones; comparación de ejecuciones; experiencia consultiva de decisión en Admin (C11);
  integración con Planning (sin materialización automática); coherencia CLI/MCP; pruebas, build y CI;
  documentación EN/ES. **Reutiliza** las evidencias de Wasma (WI-116) y **suma** Serde JSON; **diferencia**
  explícitamente lo ya verificado de lo pendiente.
- **Criterios de aceptación.**
  - [ ] Matriz de validación ejecutada y documentada (TS/Python/Rust × determinista/asistida), señalando por
    celda: verificada previamente (con referencia a WI-115/WI-116) vs ejecutada en este WI.
  - [ ] Recorrido de decisión en Admin probado end-to-end (overview → riesgos/atención → recomendaciones →
    propuesta a Planning sin crear trabajo) sobre al menos un codebase real (Serde JSON).
  - [ ] Lectura consultiva sin Docker (C12) y ejecución multi-lenguaje (C3) verificadas.
  - [ ] CLI/MCP/Admin consistentes sobre el mismo contrato Core; docs EN/ES actualizadas; `pnpm test`/`pnpm
    build`/smoke MCP en verde.
- **Dependencias.** AUD-ADMIN-C3, C8, C9, C10, C11, C12.
- **Evidencia de validación requerida.** Documento de validación (matriz + diferenciación hecho/pendiente),
  evidencias Wasma + Serde JSON, suites/builds/smoke en verde, capturas de la experiencia de decisión.

### AUD-ADMIN-C8 — Finding Semantic Classification & Action-Needed (Core)

**Type:** Feature (Core) · **Knowledge Level:** K3 · **Priority:** High  
**Dependencies:** INI-001, INI-003

- **Problema.** `AuditFinding.category` es **string libre** y no existe una dimensión de **necesidad de acción**;
  las "fortalezas" sólo se derivan por cobertura dentro del reporte consultivo, y las "observaciones" sin acción
  no se distinguen de los `issue`. Esto impide una clasificación semántica estable y que la remediación excluya
  lo no-accionable.
- **Resultado esperado.** Cada hallazgo es clasificable por **significado** y por **necesidad de acción**,
  compartido por CLI/MCP/Admin.
- **Alcance.** Extender el contrato de forma **compatible** con (1) `kind` ∈ `issue | risk | improvement |
  strength | observation | unknown`, derivado de `category`/`severity`/`confidence`/`source` cuando no venga
  explícito; (2) `actionNeeded` **independiente** de severidad y confianza. Excluir `strength`/`observation` sin
  acción de `buildRemediationRecommendations` y `buildPlanningProposal`. **No** introducir puntuaciones globales.
- **Criterios de aceptación.**
  - [ ] El contrato acepta `kind` y `actionNeeded` opcionales; datos/consumidores históricos siguen válidos
    (backward compatible), con mapeo determinista desde `category` cuando falten.
  - [ ] `strength`/`observation` sin acción **no** generan recomendaciones ni entradas de propuesta de Planning.
  - [ ] Severidad, confianza y necesidad de acción se tratan como dimensiones **independientes**.
- **Dependencias.** INI-001 (contrato), INI-003 (hallazgos de agente).
- **Evidencia de validación requerida.** Tests de contrato (mapeo determinista, compatibilidad), tests de
  recomendaciones/propuesta (exclusión de no-accionables); `pnpm --filter @kaddo/cli test` en verde.

### AUD-ADMIN-C9 — Assessment Coverage & Reporting Accuracy (Core)

**Type:** Feature (Core) · **Knowledge Level:** K3 · **Priority:** High  
**Dependencies:** INI-001, INI-003

- **Problema.** En auditorías asistidas se detectaron inconsistencias: el reporte consultivo **infiere** las
  dimensiones evaluadas de `coverage.evaluated` + dimensiones con hallazgos, de modo que puede marcar "evaluado,
  sin hallazgos" (fortaleza) una dimensión realmente no evaluada, o declarar cobertura sin evidencia suficiente;
  además, ejecución exitosa y cobertura completa no siempre se distinguen.
- **Resultado esperado.** Reportes honestos: ejecución exitosa ≠ cobertura completa; dimensiones evaluadas
  **registradas**, no inferidas; sin afirmar cobertura sin evidencia.
- **Alcance.** (1) Separar explícitamente ejecución exitosa de cobertura completa; (2) registrar las dimensiones
  efectivamente evaluadas (en el contrato/ingest, no sólo los gaps); (3) no declarar cobertura completa sin
  evidencia; (4) compatibilidad con auditorías históricas; (5) consistencia CLI/MCP/Admin; (6) mejores
  advertencias de comparabilidad cuando las corridas difieren en herramientas, alcance o estado.
- **Criterios de aceptación.**
  - [ ] El run registra las dimensiones evaluadas; el reporte consultivo deja de inferirlas cuando están
    registradas, y una dimensión no evaluada nunca aparece como fortaleza.
  - [ ] Un run con ejecución correcta pero cobertura parcial no se presenta como resultado limpio en CLI/MCP/Admin.
  - [ ] `compareAuditRuns`/Admin advierten comparabilidad cuando los metadatos difieren; auditorías históricas
    siguen legibles (backward compatible).
- **Dependencias.** INI-001, INI-003.
- **Evidencia de validación requerida.** Tests de contrato/ingest (dimensiones registradas, cobertura honesta),
  tests de reporte consultivo y de comparación; verificación cruzada CLI/MCP/Admin.

### AUD-ADMIN-C10 — Ecosystem-Aware Baseline (Core)

**Type:** Feature (Core) · **Knowledge Level:** K2 · **Priority:** High  
**Dependencies:** INI-001, AUD-AI-C4

- **Problema.** `detectConfigs` (discovery.ts) detecta `test` **sólo** con config JS/TS (vitest/jest/playwright)
  y `lint`/`typescript` de forma análoga; un proyecto Rust/Cargo o Python cae como `test:false` y el baseline
  reporta "No test configuration was detected" (falso negativo en Rust, confirmado en la validación Wasma).
- **Resultado esperado.** El baseline no reporta ausencia de pruebas/config cuando el ecosistema usa otras
  convenciones; distingue pruebas **detectadas / ejecutadas / no evaluadas**.
- **Alcance.** Detección de tests y config **consciente del ecosistema** (convenciones de Cargo, pytest, etc.).
  **No** ampliar el alcance con nuevos analizadores ni ejecutar herramientas.
- **Criterios de aceptación.**
  - [ ] Un proyecto Rust/Cargo con convenciones de prueba (p. ej. `tests/`, `#[cfg(test)]`) **no** se reporta
    como "sin pruebas"; ídem Python (pytest).
  - [ ] El baseline distingue pruebas detectadas vs ejecutadas vs no evaluadas.
  - [ ] Sin nuevos analizadores; proyectos JS/TS mantienen el comportamiento actual (backward compatible).
- **Dependencias.** INI-001 (discovery/baseline), AUD-AI-C4 (multi-lenguaje).
- **Evidencia de validación requerida.** Tests unitarios de `detectConfigs`/baseline por ecosistema (fixtures
  Rust/Python/TS); validación sobre Wasma (Rust) y Serde JSON.

### AUD-ADMIN-C11 — Consultative Decision Experience (Admin)

**Type:** Feature (Admin / visual) · **Knowledge Level:** K3 · **Priority:** High  
**Dependencies:** AUD-ADMIN-C8, AUD-ADMIN-C9, AUD-ADMIN-C12, WI-106

- **Problema.** La capa consultiva en Admin (WI-115) vive como **tres secciones colapsables al pie del detalle de
  una corrida** y el reporte se muestra como **Markdown volcado** (`renderConsultativeReport` → `MarkdownRenderer`).
  No hay overview de proyecto ni secciones estructuradas de decisión; severidad/confianza/acción no se distinguen
  a nivel de experiencia.
- **Resultado esperado.** Admin pasa de una interfaz centrada en ejecuciones a una **experiencia de diagnóstico
  orientada a decisiones** que responde rápido: ¿qué se encontró? ¿qué está bien? ¿qué necesita atención? ¿qué
  hacer primero?
- **Alcance.** Overview consultivo del proyecto; resumen ejecutivo **estructurado** respaldado por hallazgos;
  riesgos/oportunidades/fortalezas/observaciones como secciones de primer nivel (usando `kind` de C8);
  recomendaciones priorizadas por evidencia e impacto; exploración de evidencias y limitaciones; comparación
  histórica comprensible (sobre WI-106). Exclusión de fortalezas/observaciones sin acción de las propuestas
  automáticas. Integración con Planning **sin crear trabajo automáticamente**. **No** puntuaciones globales
  arbitrarias ni un segundo motor de auditoría.
- **Criterios de aceptación.**
  - [ ] Existe un overview/resumen ejecutivo estructurado (no Markdown volcado) con hallazgos, riesgos,
    oportunidades, fortalezas y observaciones diferenciados.
  - [ ] Severidad, confianza y necesidad de acción se muestran como dimensiones distintas; las recomendaciones
    aparecen priorizadas por evidencia e impacto.
  - [ ] Fortalezas/observaciones sin acción quedan fuera de las propuestas automáticas de remediación.
  - [ ] Se exploran evidencias y limitaciones; la comparación histórica es comprensible; nada se materializa ni
    enlaza automáticamente.
- **Dependencias.** AUD-ADMIN-C8 (clasificación/acción), AUD-ADMIN-C9 (cobertura honesta), AUD-ADMIN-C12 (lectura
  sin Docker), WI-106 (comparación).
- **Evidencia de validación requerida.** Tests/render de la experiencia de decisión; validación visual
  light/dark y responsive; recorrido end-to-end sobre un codebase real (Serde JSON); sin mutaciones de Planning.

### AUD-ADMIN-C12 — Historical Audit Read Without Docker (Admin)

**Type:** Feature (Admin / disponibilidad) · **Knowledge Level:** K3 · **Priority:** High  
**Dependencies:** AUD-ADMIN-C1

- **Problema.** `listAuditsAdmin` ya lee sin Docker, pero `getAuditAdmin` (detalle), `previewAuditAdmin`,
  `compareAuditsAdmin`, `consultativeAuditAdmin`, `recommendAuditAdmin` y `proposeAuditAdmin` llaman a
  `discoverAuditIsolated` (sandbox Docker) en **cada lectura**, así que consultar una auditoría histórica exige
  Docker aunque no se ejecute descubrimiento aislado nuevo.
- **Resultado esperado.** Consultar auditorías históricas (detalle/consultivo/recomendación/comparación) **sin
  exigir Docker** cuando no sea necesario descubrimiento aislado, conservando el aislamiento para la ejecución.
- **Alcance.** Lectura segura de datos persistidos/correlación ya guardada (o lectura host-side acotada) sin
  sandbox; conservar las garantías de aislamiento para **ejecución** de analizadores y lectura de código no
  confiable; estados de error/recuperación claros (se apoya en el 503 accionable de WI-116). **No** eliminar el
  descubrimiento aislado para ejecución.
- **Criterios de aceptación.**
  - [ ] El detalle, el reporte consultivo, las recomendaciones y la comparación de auditorías **históricas** se
    consultan sin Docker cuando no hace falta descubrimiento aislado.
  - [ ] Se conservan las garantías de aislamiento para la ejecución y para leer código no confiable.
  - [ ] Si una operación sí requiere el sandbox y no está disponible, el error es accionable y la lista sigue
    funcionando.
- **Dependencias.** AUD-ADMIN-C1 (API), diseño de aislamiento de INI-002.
- **Evidencia de validación requerida.** Tests de `admin-server` (lectura sin discover aislado; aislamiento
  preservado en ejecución; 503 accionable cuando aplica); prueba manual con Docker detenido.

## 6. Secuencia de implementación (dependencias explícitas)

Orden recomendado; no materializar los candidatos de golpe (uno a uno, con aprobación humana). Los grupos
marcados «en paralelo» no comparten archivos ni dependencias entre sí.

1. **En paralelo (base):**
   - **AUD-ADMIN-C8** (Core — clasificación semántica + action-needed).
   - **AUD-ADMIN-C10** (Core — baseline por ecosistema).
   - **AUD-ADMIN-C12** (Admin — lectura sin Docker).
2. **AUD-ADMIN-C9** (Core — exactitud de cobertura). Independiente de C8/C10, pero C11 la necesita; puede ir en
   paralelo con el grupo 1 si lo toma otro frente.
3. **AUD-ADMIN-C3** (Admin — ejecución multi-lenguaje + UI). Depende de **C10** (selección honesta por ecosistema).
4. **AUD-ADMIN-C11** (Admin — experiencia de decisión). Depende de **C8, C9, C12** (y WI-106 para comparación).
5. **AUD-ADMIN-C7** (cierre — validación E2E). Depende de **C3, C8, C9, C10, C11, C12**; va al final, con Wasma +
   Serde JSON.

```
C8 ─┐
C10 ─┼─▶ C3 ──┐
C12 ─┘        ├─▶ C7 (cierre)
C8,C9,C12 ──▶ C11 ─┘
```

## Success Criteria
- SC-01: El usuario puede acceder a Audit desde la navegación principal de Kaddo Admin y consultar las auditorías persistidas.

- SC-02: Puede ejecutar una auditoría desde Admin, seleccionar el alcance y consultar su resultado utilizando el motor compartido.

- SC-03: Puede analizar hallazgos mediante filtros, evidencias, procedencia, severidad, confianza y recomendaciones.

- SC-04: Puede comparar dos auditorías conservando las clasificaciones y advertencias de Core, incluidas las diferencias no verificables.

- SC-05: Puede previsualizar acciones de remediación y asociar hallazgos a Work Items existentes únicamente mediante confirmación explícita.

- SC-06: Las operaciones de consulta son de solo lectura y las operaciones que generan efectos requieren acciones y autorizaciones apropiadas.

- SC-07: Admin y CLI consumen las mismas estructuras y resultados de Core, sin motores de auditoría paralelos.

- SC-08: La experiencia completa cuenta con pruebas unitarias, de integración y E2E, documentación actualizada y validación visual local.

Añadidos en la pasada 2026-12-29 (pendientes A–E):

- SC-09 (A/C8): Los hallazgos se clasifican por significado (`issue`/`risk`/`improvement`/`strength`/`observation`/`unknown`) y por necesidad de acción, con severidad, confianza y acción como dimensiones independientes; las fortalezas y observaciones sin acción quedan fuera de las propuestas automáticas de remediación.
- SC-10 (B/C9): El reporte distingue ejecución exitosa de cobertura completa, registra las dimensiones efectivamente evaluadas y no declara cobertura completa sin evidencia; CLI, MCP y Admin se mantienen consistentes y las advertencias de comparabilidad mejoran.
- SC-11 (D/C10): El baseline es consciente del ecosistema y no reporta ausencia de pruebas en proyectos Rust/Cargo o Python, distinguiendo pruebas detectadas, ejecutadas y no evaluadas.
- SC-12 (A/C11): Admin ofrece una experiencia de diagnóstico orientada a decisiones (overview, resumen ejecutivo, riesgos/oportunidades/fortalezas/observaciones, recomendaciones priorizadas, evidencias y límites, comparación histórica comprensible) sin crear trabajo automáticamente ni puntuaciones globales.
- SC-13 (C/C3, C12): Las auditorías deterministas (Node/Python/Rust) se ejecutan desde Admin y las históricas se consultan sin exigir Docker cuando no hace falta descubrimiento aislado, conservando el aislamiento para ejecución y lectura de código no confiable.
- SC-14 (E/C7): La validación de cierre cubre la matriz completa (TS/Python/Rust × determinista/asistida, reportes, recomendaciones, comparación, decisión en Admin, Planning, CLI/MCP, pruebas/build/CI, docs EN/ES) reutilizando Wasma y sumando Serde JSON, sin duplicar lo ya verificado.

## 7. Out of Scope

- Implementar nuevos analizadores de código, seguridad o dependencias (C10 sólo corrige la **detección** del baseline, no añade analizadores; C3 cablea en Admin los que Core ya tiene).
- Incorporar nuevos adaptadores de lenguaje en Core (los de Rust/Python ya existen desde INI-003/WI-116; aquí sólo se consumen).
- Corregir los hallazgos técnicos de los analizadores existentes; estos se gestionan en trabajos de estabilización independientes.
- Rediseñar el contrato canónico `AuditRun`/`AuditFinding`. C8/C9 lo **extienden de forma compatible** (con necesidad comprobada), sin reescribirlo.
- Ejecutar el carril AI-assisted desde Admin (el handoff es CLI/MCP, AUD-AI-C5).
- Eliminar el descubrimiento aislado en Docker para la **ejecución** (C12 sólo evita exigirlo para la **lectura**).
- Implementar el flujo de auditoría mediante MCP.
- Crear automáticamente Work Items, Initiatives o Epics.
- Aplicar remediaciones o modificar código automáticamente.
- Generar comparaciones semánticas no soportadas por Core.
- Introducir un motor de ejecución arbitraria de comandos.
- Crear un sistema de monitoreo continuo o programación recurrente de auditorías.
- Rediseñar todo Kaddo Admin.

## 8. Implementation Constraints

- Core debe seguir siendo la fuente de verdad.
- No duplicar reglas de severidad, comparabilidad, correlación o priorización en el frontend.
- Conservar la semántica de cobertura parcial y resultados no verificables.
- No modificar automáticamente artefactos canónicos de conocimiento o Planning.
- Las operaciones de ejecución deben estar limitadas al proyecto configurado y a los analizadores permitidos.
- Preservar seguridad de rutas, autorización y validaciones de Admin Server.
- Evitar sobreescrituras y ejecuciones duplicadas.
- Reutilizar componentes, tokens visuales y patrones de navegación existentes en Kaddo Admin.
- Mantener separadas las operaciones de lectura, ejecución, publicación y asociación de hallazgos.

## 9. Validation Strategy

Verificar progresivamente:

1. Contratos y endpoints contra auditorías persistidas de prueba.
2. Explorador con auditorías completas, parciales y fallidas.
3. Ejecución de auditoría desde Admin.
4. Exploración de hallazgos confirmados e inferidos.
5. Comparación de auditorías con hallazgos persistentes, no verificables y diferencias de cobertura.
6. Preview de remediación sin escrituras.
7. Asociación aprobada con un Work Item y navegación contextual.
8. Regresiones de CLI, Planning y lifecycle.
9. Validación visual en light mode, dark mode y pantallas de distintos tamaños.

Las pruebas no deben depender de vulnerabilidades públicas activas ni requerir llamadas externas no autorizadas.

## 10. Completion & Human Review

La Initiative se considerará lista para revisión de cierre cuando:

- Los candidatos comprometidos estén materializados y ejecutados.
- Sus Success Criteria tengan evidencias verificables.
- Exista una prueba funcional de extremo a extremo.
- Admin y CLI demuestren resultados coherentes.
- La interfaz se haya ejecutado y revisado localmente.
- La documentación esté actualizada.
- Se hayan identificado claramente las limitaciones del motor que permanecen fuera del alcance.

**Integration Gate:** Antes de cada commit o push, presentar los cambios, resultados de pruebas y validación visual local, y solicitar autorización humana explícita.

No completar automáticamente la Initiative al finalizar sus Work Items. El cierre debe apoyarse en sus resultados verificables y una decisión humana.

## 11. Expected Business & Product Value

Kaddo Audit deja de ser una capacidad principalmente técnica del CLI y se convierte en una experiencia accesible desde Kaddo Admin.

Esto permite que desarrolladores, arquitectos y líderes técnicos consulten riesgos, comprendan evidencia, comparen resultados y relacionen hallazgos con trabajo planificado desde una misma interfaz.

La diferenciación de Kaddo permanece en convertir el análisis técnico en conocimiento y trabajo trazable, no simplemente en presentar otro dashboard de vulnerabilidades.
