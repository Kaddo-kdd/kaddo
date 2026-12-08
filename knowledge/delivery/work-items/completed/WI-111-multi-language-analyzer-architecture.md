---
type: feature
id: WI-111
title: Multi-Language Analyzer Architecture
knowledge_level: K3
status: completed
completed_at: '2026-12-08'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
code:
  - packages/cli/src/core/audit-analyzer-registry.ts
  - packages/cli/src/core/audit-analyzers.ts
  - packages/cli/src/core/audit-execution.ts
  - packages/cli/src/core/discovery.ts
  - packages/cli/src/core.ts
  - packages/cli/tests/audit-analyzer-registry.test.ts
created_at: '2026-12-08'
source: initiative
source_id: AUD-AI-C4
source_initiative: INI-003
affected_modules:
  - cli
source_signals:
  - EP-001 AC-1
  - EP-001 AC-2
dependencies:
  - INI-001
scope_confidence:
  level: medium
  reasons:
    - >-
      El motor ya es agnóstico de lenguaje: la interfaz `Analyzer`
      (`audit-orchestrator.ts`) y `runAudit` ejecutan cualquier lista de
      adaptadores con aislamiento de fallos y cobertura parcial honesta; el
      `CommandRunner` es inyectable. Lo que falta no es un motor nuevo sino (a)
      una capa de SELECCIÓN de adaptadores según el stack detectado por
      Discover, (b) al menos un adaptador real fuera de TypeScript, y (c)
      disciplina de disponibilidad (no instalar ni ejecutar herramientas
      ausentes; registrarlas como no evaluadas). Hoy `executeAudit` cablea fijos
      `createDependencyAnalyzer` + `createTypescriptAnalyzer`.
    - >-
      Decisiones de diseño (aprobadas en revisión humana, 2026-12-08): (a) el
      primer adaptador real fuera de TypeScript es **Python + Ruff** (salida
      JSON estable → mapeo puro determinista como `mapTscDiagnostics`; lenguaje
      genuinamente distinto, valida SC-04 sin ambigüedad de ecosistema); (d) se
      entrega una **fábrica de adaptador genérico "comando → hallazgos" + un
      preset concreto Ruff**, dejando la arquitectura extensible sin
      sobre-construir. Pendientes de detalle en implementación: (b) cuánto
      extender la detección de stack en Discover (hoy un único `language`
      primario) — se añadirá la señal mínima para seleccionar Python; (c)
      mecanismo de comprobación de presencia de herramienta (resolución en PATH)
      antes de ejecutar.
surfaces:
  product-ui: not-applicable
  frontend: not-applicable
  backend: affected
  database: not-applicable
  configuration: not-applicable
  feature-flags: not-applicable
  content-copy: not-applicable
  auth: not-applicable
  notifications: not-applicable
  analytics: not-applicable
  documentation: affected
  operations-release: not-applicable
ready_at: '2026-12-08'
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/audit-analyzer-registry.ts
        - packages/cli/src/core/audit-analyzers.ts
        - packages/cli/src/core/audit-execution.ts
        - packages/cli/src/core/discovery.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-analyzer-registry.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-analyzer-registry.test.ts
          status: passed
        - command: pnpm test
          status: passed
        - command: pnpm build
          status: passed
  ac_verifications:
    - criterion: 'Una capa de selección (p. ej. `selectAnalyzers`) devuelve la lista de adaptadores a ejecutar según el stack detectado por Discover, reutilizando la interfaz `Analyzer` y el orquestador `runAudit` existentes; no introduce un motor de análisis nuevo.'
      status: passed
      evidence: 'selectAnalyzers en audit-analyzer-registry.ts construye adaptadores (no un motor) y reutiliza la interfaz Analyzer + runAudit. Tests "for a TS/Node project selects exactly the current pair", "for a Python project includes the Ruff analyzer", "for a polyglot project includes both" y "an unknown stack forces no inapplicable analyzers".'
      reference: 'packages/cli/src/core/audit-analyzer-registry.ts'
      method: automated
    - criterion: 'Discover reporta suficiente señal de stack para alimentar la selección: detecta al menos un ecosistema adicional más allá de TypeScript/JavaScript (p. ej. Python, Go o Rust) a partir de sus manifiestos (`pyproject.toml`/`requirements.txt`, `go.mod`, `Cargo.toml`), sin ejecutar ninguna herramienta.'
      status: passed
      evidence: 'detectEcosystems en discovery.ts deriva stack.ecosystems (node/python/go/rust) de manifiestos en raíz y módulos, read-only, sin ejecutar herramientas. Verificado en repo real: fixture Python → ecosystems ["python"]; repo kaddo → ["node"].'
      reference: 'packages/cli/src/core/discovery.ts'
      method: automated
    - criterion: 'Existe un adaptador analizador real fuera de TypeScript para **Python vía Ruff** (entregado como una fábrica de adaptador genérico "comando → hallazgos" más un preset Ruff) que produce hallazgos compatibles con `AuditFinding` (con evidencia, procedencia y confianza), con el mapeo salida→hallazgos puro y determinista, probado contra salida de Ruff capturada.'
      status: passed
      evidence: 'createCommandAnalyzer (fábrica genérica) + createRuffAnalyzer (preset) + mapRuffFindings (puro/determinista) en audit-analyzers.ts. Tests "maps Ruff JSON to confirmed lint findings with evidence, provenance and location" y "runs Ruff when present: non-zero exit with valid JSON is a success" contra salida de Ruff capturada; ids estables.'
      reference: 'packages/cli/src/core/audit-analyzers.ts'
      method: automated
    - criterion: 'Disciplina de disponibilidad: un adaptador cuya herramienta no está instalada no se ejecuta ni se instala; se registra como `skipped` y su área aparece en `coverage.notEvaluated` (corrida `partial`), nunca como omisión silenciosa ni como resultado limpio.'
      status: passed
      evidence: 'createCommandAnalyzer comprueba presencia (toolOnPath, resolución en PATH, inyectable) antes de ejecutar. Tests "an absent tool is skipped (not installed) and its area is notEvaluated → partial" y "does not run the command when the tool is absent". Verificado en repo real: fixture Python sin Ruff → tool skipped, "python lint (ruff)" en notEvaluated, status partial.'
      reference: 'packages/cli/src/core/audit-analyzers.ts'
      method: automated
    - criterion: '`executeAudit` usa la capa de selección en lugar del par TypeScript cableado; la selección es aditiva y mantiene el comportamiento actual para proyectos TypeScript/Node (analizador de tipos + auditoría de dependencias con alcance de proyecto).'
      status: passed
      evidence: 'executeAudit llama selectAnalyzers(...) en vez del par cableado y ya no asume Node (package manager Node solo se exige si hay ecosistema Node). Verificado en repo real: repo kaddo sigue seleccionando [pnpm audit, tsc] idéntico. Suite audit-run-command en verde.'
      reference: 'packages/cli/src/core/audit-execution.ts'
      method: automated
    - criterion: 'Los hallazgos de cualquier adaptador fluyen por el orquestador existente sin reclasificación de severidad/confianza y llegan al contrato compartido y al reporte igual que los de TypeScript.'
      status: passed
      evidence: 'Los adaptadores nuevos devuelven AnalyzerResult y pasan por runAudit sin cambios; el orquestador no reclasifica. Test "runs Ruff when present..." verifica confidence==confirmed y provenance==ruff intactos tras el orquestador; buildAuditRun dedup/estado sin tocar severidad.'
      reference: 'packages/cli/src/core/audit-orchestrator.ts'
      method: automated
    - criterion: 'Se demuestra una validación real fuera de TypeScript (SC-04): una auditoría de un proyecto fixture **Python** produce al menos un hallazgo real de Ruff cuando la herramienta está presente, o cobertura `skipped`/`notEvaluated` honesta cuando está ausente.'
      status: passed
      evidence: 'Validación end-to-end por el pipeline real (executeAudit + execaRunner + toolOnPath) sobre un fixture Python: con Ruff ausente en esta máquina, run.status=partial, tool ruff skipped (no instalado), "python lint (ruff)" en coverage.notEvaluated — rama honesta-ausente de SC-04. La rama presente→hallazgo real queda probada por unidad contra salida de Ruff capturada (no se instaló Ruff, por gobernanza INI-003).'
      reference: 'packages/cli/tests/audit-analyzer-registry.test.ts'
      method: manual
    - criterion: 'Los contratos, comandos y pruebas existentes de Audit (INI-001) y de AUD-AI-C2/C3 permanecen en verde; los cambios son aditivos.'
      status: passed
      evidence: 'Cambios aditivos (nuevo módulo de selección + extensiones; stack.ecosystems opcional). pnpm test (raíz): 2396 pruebas en verde, 7 skipped, 0 fallos; pnpm build del workspace sin errores. Suites de INI-001 (audit-analyzers, audit-run-command, discovery) y AUD-AI-C2/C3 (audit-baseline) en verde.'
      reference: 'packages/cli/tests/audit-analyzer-registry.test.ts'
      method: automated
---

# Multi-Language Analyzer Architecture

> Materialized from Initiative INI-003, candidate AUD-AI-C4.

## Problem

_Expected value:_ Eliminar la dependencia conceptual de TypeScript sin construir un nuevo motor de análisis.

El pipeline de audit de INI-001 ya tiene un **motor agnóstico de lenguaje**: la interfaz `Analyzer`
(`name` + `run(ctx) → AnalyzerResult`) y el orquestador `runAudit` ejecutan cualquier lista de adaptadores,
aíslan fallos (un adaptador que lanza se registra como herramienta `failed` → cobertura `partial`, nunca
aborta a los demás) y no reclasifican severidad/confianza. El `CommandRunner` es inyectable, de modo que el
mapeo salida-de-herramienta → `AuditFinding` es puro y testeable contra salida capturada.

La dependencia de TypeScript es **conceptual, no estructural**: `executeAudit` cablea de forma fija los dos
analizadores TS/Node (`createTypescriptAnalyzer` + `createDependencyAnalyzer`), y no hay una capa que
**seleccione** adaptadores según el stack del proyecto. Falta: (1) una capa de selección por stack que
reutilice la interfaz y el orquestador existentes; (2) al menos un adaptador real **fuera de TypeScript**
(SC-04); y (3) la disciplina de **no instalar ni ejecutar herramientas ausentes**, registrándolas como áreas
no evaluadas (coherente con la honestidad del motor). No se construye un motor nuevo ni un SAST propio: se
revisan y extienden los adaptadores existentes y se añade selección.

## Acceptance Criteria

- [ ] Una capa de selección (p. ej. `selectAnalyzers`) devuelve la lista de adaptadores a ejecutar según el stack detectado por Discover, reutilizando la interfaz `Analyzer` y el orquestador `runAudit` existentes; no introduce un motor de análisis nuevo.
- [ ] Discover reporta suficiente señal de stack para alimentar la selección: detecta al menos un ecosistema adicional más allá de TypeScript/JavaScript (p. ej. Python, Go o Rust) a partir de sus manifiestos (`pyproject.toml`/`requirements.txt`, `go.mod`, `Cargo.toml`), sin ejecutar ninguna herramienta.
- [ ] Existe un adaptador analizador real fuera de TypeScript para **Python vía Ruff** (entregado como una fábrica de adaptador genérico "comando → hallazgos" más un preset Ruff) que produce hallazgos compatibles con `AuditFinding` (con evidencia, procedencia y confianza), con el mapeo salida→hallazgos puro y determinista, probado contra salida de Ruff capturada.
- [ ] Disciplina de disponibilidad: un adaptador cuya herramienta no está instalada no se ejecuta ni se instala; se registra como `skipped` y su área aparece en `coverage.notEvaluated` (corrida `partial`), nunca como omisión silenciosa ni como resultado limpio.
- [ ] `executeAudit` usa la capa de selección en lugar del par TypeScript cableado; la selección es aditiva y mantiene el comportamiento actual para proyectos TypeScript/Node (analizador de tipos + auditoría de dependencias con alcance de proyecto).
- [ ] Los hallazgos de cualquier adaptador fluyen por el orquestador existente sin reclasificación de severidad/confianza y llegan al contrato compartido y al reporte igual que los de TypeScript.
- [ ] Se demuestra una validación real fuera de TypeScript (SC-04): una auditoría de un proyecto fixture **Python** produce al menos un hallazgo real de Ruff cuando la herramienta está presente, o cobertura `skipped`/`notEvaluated` honesta cuando está ausente.
- [ ] Los contratos, comandos y pruebas existentes de Audit (INI-001) y de AUD-AI-C2/C3 permanecen en verde; los cambios son aditivos.

## Out of scope

- Construir un motor de análisis nuevo o un SAST propio (se reutiliza y extiende el existente).
- Soportar todos los lenguajes desde el primer release (se entrega la arquitectura de selección + al menos un lenguaje adicional real).
- Instalar o gestionar herramientas de análisis externas (presencia detectada; ausencia registrada como no evaluada).
- Rediseñar la detección de stack más allá de lo necesario para la selección, o cambiar el modelo de `project.state`.
- Las skills de evaluación del agente (AUD-AI-C1), la ingesta de hallazgos de IA (AUD-AI-C2) y el reporte consultivo (AUD-AI-C6).

## Validation

- Pruebas unitarias de la capa de selección: para un proyecto TS/Node devuelve los analizadores actuales; para un proyecto del lenguaje adicional incluye su adaptador; stacks desconocidos no fuerzan analizadores inaplicables.
- Pruebas del/los adaptador(es) nuevos: mapeo salida→`AuditFinding` puro y determinista contra salida capturada (como `mapTscDiagnostics`), con evidencia/procedencia/confianza.
- Pruebas de disponibilidad: con la herramienta ausente (runner/stub de presencia) el adaptador queda `skipped` y el área en `coverage.notEvaluated`; la corrida es `partial`.
- Prueba de detección de stack en Discover para el ecosistema adicional desde su manifiesto.
- Validación end-to-end (SC-04): `kaddo audit run` sobre un fixture del lenguaje adicional produce un hallazgo real (o cobertura honesta si la herramienta no está) — documentada.
- Gate raíz (`pnpm test`) y `pnpm build` verdes, sin regresiones en INI-001 ni en AUD-AI-C2/C3.

## Learning

- **La dependencia de TypeScript era conceptual, no estructural.** El motor (`Analyzer` + `runAudit`, WI-092) ya era agnóstico de lenguaje con aislamiento de fallos y cobertura parcial honesta; `executeAudit` solo cableaba fijo el par TS/Node. C4 no construyó un motor nuevo: añadió una **capa de selección** (`selectAnalyzers`) que elige adaptadores según el ecosistema detectado, reutilizando interfaz y orquestador intactos.

- **Señal de stack mínima en lugar de rediseño.** En vez de reescribir la detección (hoy un único `language` primario), se añadió `stack.ecosystems` (opcional, aditivo) derivado de manifiestos en raíz y módulos, read-only. Suficiente para seleccionar; sin tocar `project.state`. El scanner ya reconocía Python/Go/Rust — bastó exponer la presencia por ecosistema.

- **Fábrica genérica + un preset concreto, no un SAST.** `createCommandAnalyzer` encapsula el patrón "comando externo → mapeo puro de salida → hallazgos" con disciplina de disponibilidad; `createRuffAnalyzer` es el preset Python. Extensible a Go/Rust sin sobre-construir: el siguiente lenguaje es un preset más.

- **La disciplina de disponibilidad es parte del contrato de honestidad.** Resolver la herramienta en PATH (`toolOnPath`, inyectable) **antes** de ejecutar, y marcar la ausente como `skipped` + `notEvaluated` → `partial`, encaja exactamente con la regla de INI-001 de "nunca un resultado limpio" cuando hay brechas. Nunca se instala ni se ejecuta una herramienta ausente (gobernanza INI-003).

- **`executeAudit` ya no asume Node.** El package manager Node solo se exige cuando hay ecosistema Node; antes lanzaba "Unsupported package manager" en un proyecto Python puro. Este fue el cambio clave para que SC-04 corra end-to-end sobre un fixture Python.

- **SC-04 validado por la rama honesta-ausente en máquina real + mapeo por unidad.** Con Ruff ausente (y sin instalarlo, por gobernanza), el pipeline real produjo cobertura honesta (`partial`, `skipped`, `notEvaluated`) en vez de fallar; la rama presente→hallazgo real quedó cubierta por el test puro contra salida de Ruff capturada. Patrón reutilizable: validar el mapeo con output capturado desacopla la prueba de la presencia del binario.

- **Severidad honesta por clase de regla.** Ruff no asigna severidad por diagnóstico; `ruffSeverity` mapea por prefijo de código (syntax/E999→high, pyflakes F→medium, estilo→low) sin inflar — coherente con "nunca guessed up".
