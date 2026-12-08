---
type: feature
id: WI-110
title: Audit Agent Handoff via CLI & MCP
knowledge_level: K3
status: completed
completed_at: '2026-12-08'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
  - Delivery
code:
  - packages/cli/src/core/audit-handoff.ts
  - packages/cli/src/commands/audit.ts
  - packages/cli/src/index.ts
  - packages/cli/src/core.ts
  - packages/mcp/src/tools.ts
  - packages/mcp/src/server.ts
  - packages/cli/tests/audit-handoff.test.ts
created_at: '2026-12-08'
source: initiative
source_id: AUD-AI-C5
source_initiative: INI-003
affected_modules:
  - cli
  - mcp
source_signals:
  - EP-001 AC-9
dependencies:
  - AUD-AI-C1
  - AUD-AI-C2
scope_confidence:
  level: medium
  reasons:
    - >-
      El patrón ya existe y es reutilizable: `buildImplementationHandoff` /
      `buildRefinementHandoff` son builders de Core deterministas,
      agent-agnostic y sin efectos, expuestos por CLI (`kaddo understand`) y MCP
      (`kaddo_implementation_handoff`) y reutilizados por `admin-server` vía
      `core-adapter.ts`. C5 replica ese patrón para audit (salida: contexto +
      instrucciones + alcance + criterios + forma de hallazgo esperada) y cierra
      el ciclo de entrada reutilizando `ingestAgentFindings` /
      `buildAgentAuditRun` (AUD-AI-C2), que hoy existen en Core pero sin
      superficie CLI/MCP.
    - >-
      Preguntas abiertas: (a) forma exacta del contrato de handoff de salida y
      cómo lo consume `AUD-ADMIN-C3` de INI-002; (b) recepción de resultados por
      archivo JSON vs argumento vs stdin; (c) si `ingest` debe permitir fusionar
      con una corrida determinística previa (`existing` / `tools`) o solo crear
      una corrida de agente nueva; (d) nombres de comando/tool (`kaddo audit
      handoff` / `kaddo audit ingest`; `kaddo_audit_handoff` /
      `kaddo_audit_ingest`).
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
        - packages/cli/src/core/audit-handoff.ts
        - packages/cli/src/commands/audit.ts
        - packages/cli/src/index.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-handoff.test.ts
      validations:
        - command: pnpm build
          status: passed
        - command: pnpm --filter @kaddo/cli exec vitest run tests/audit-handoff.test.ts
          status: passed
        - command: pnpm --filter @kaddo/cli test
          status: passed
    mcp:
      role: secondary
      status: completed
      changed_paths:
        - packages/mcp/src/tools.ts
        - packages/mcp/src/server.ts
      validations:
        - command: pnpm --filter @kaddo/mcp smoke
          status: passed
  ac_verifications:
    - criterion: 'Un builder de Core `buildAuditHandoff` produce un paquete de handoff determinista y provider-agnostic para iniciar una evaluación asistida, reutilizando Discover y recomendando el `audit-agent` y sus skills de assessment (AUD-AI-C1); no ejecuta un LLM, no se conecta a ningún proveedor y no requiere credencial LLM de Kaddo.'
      status: passed
      evidence: 'buildAuditHandoff en audit-handoff.ts: usa discoverProject + loadConfig, recomienda audit-agent + las 5 assessment skills, no ejecuta LLM ni conecta proveedor. Test "builds a deterministic, provider-agnostic handoff" (determinismo a.text===b.text, recommendedAgent/Skills, textos provider-agnostic / does not execute an LLM).'
      reference: 'packages/cli/src/core/audit-handoff.ts'
      method: automated
    - criterion: 'El handoff declara el alcance de la auditoría (project / module / paths) reutilizando `resolveAuditScope`, y las dimensiones de evaluación (Architecture, Code Quality, Security, Reliability & Testing, Legacy & Modernization) coherentes con las skills registradas en AUD-AI-C1.'
      status: passed
      evidence: 'resolveScope() reutiliza resolveAuditScope sobre los módulos de Discover; el texto lista las 5 dimensiones. Test "declares scope and the assessment dimensions" (project/module/paths + las 5 dimensiones). Verificado en el repo real: `kaddo audit handoff --module cli` → scope modules: @kaddo/cli.'
      reference: 'packages/cli/src/core/audit-handoff.ts'
      method: automated
    - criterion: 'El handoff especifica la forma de hallazgo estructurado que el agente debe devolver, compatible con `AgentFindingInput` / `ingestAgentFindings` (AUD-AI-C2), de modo que los resultados vuelven al contrato compartido de Audit sin transformación adicional.'
      status: passed
      evidence: 'La sección "Expected Output (structured findings)" enumera category/title/evidence/recommendation/severity/confidence/location/provenance/fingerprint/limits (campos de AgentFindingInput). Test "specifies the expected structured-finding shape" verifica su presencia y la instrucción `kaddo audit ingest`.'
      reference: 'packages/cli/src/core/audit-handoff.ts'
      method: automated
    - criterion: 'El texto del handoff no contiene secretos, rutas absolutas ni código fuente; solo conocimiento e instrucciones, respetando el mismo límite de seguridad que `buildImplementationHandoff`.'
      status: passed
      evidence: 'Test "contains no secrets, absolute paths or source code": el texto no contiene la ruta absoluta del fixture ni rutas absolutas Windows/POSIX. El builder no lee ni emite código fuente.'
      reference: 'packages/cli/tests/audit-handoff.test.ts'
      method: automated
    - criterion: 'Un comando `kaddo audit handoff` (con `--module`, `--paths` y `--json`) emite el handoff como resumen o JSON, es de solo lectura y no escribe conocimiento canónico ni muta estado.'
      status: passed
      evidence: 'runAuditHandoffCommand + wiring en index.ts (opciones --module/--paths/--json). Solo invoca buildAuditHandoff (read-only). Verificado en el repo real: imprime el handoff de texto; no escribe artefactos.'
      reference: 'packages/cli/src/commands/audit.ts'
      method: manual
    - criterion: 'Una herramienta MCP expone el mismo builder de Core con los mismos argumentos y salida, de solo lectura.'
      status: passed
      evidence: 'auditHandoffTool (tools.ts) + registro kaddo_audit_handoff (server.ts) con inputSchema { module?, paths? }, vía guarded (read-only). mcp smoke: tools/list = 97 tools (incluye kaddo_audit_handoff).'
      reference: 'packages/mcp/src/server.ts'
      method: automated
    - criterion: 'Un comando CLI y una herramienta MCP reciben los hallazgos estructurados del agente (desde un archivo JSON), los validan y normalizan vía `ingestAgentFindings`, construyen la corrida con `buildAgentAuditRun`, la persisten bajo `.kaddo/audits/`, y reportan errores de validación, colisiones de deduplicación y brechas de cobertura; un hallazgo de IA nunca pasa automáticamente a confirmado.'
      status: passed
      evidence: 'receiveAgentFindings (audit-handoff.ts) usa ingestAgentFindings + buildAgentAuditRun + writeAuditArtifacts; runAuditIngestCommand (CLI) y auditIngestTool/kaddo_audit_ingest (MCP). Tests "folds valid findings... never promoting confidence" (source agent, status open, confidence preservada, partial) y "surfaces invalid findings and dedup collisions". Verificado en el repo real: `kaddo audit ingest` → AUD-001 partial, 0 confirmados.'
      reference: 'packages/cli/src/core/audit-handoff.ts'
      method: automated
    - criterion: 'Tras la recepción, los hallazgos quedan revisables por las superficies de solo lectura existentes (`kaddo audit report` y su equivalente MCP), mostrando `source: ''agent''`, evidencia, procedencia, confianza y cobertura, sin promoción de confianza.'
      status: passed
      evidence: 'Verificado en el repo real: `kaddo audit report --json` tras un ingest expone source:"agent", provenance:"agent:audit-agent", confidence y evidence; la corrida persiste y round-trips (readAuditRun en el test).'
      reference: 'packages/cli/src/commands/audit.ts'
      method: manual
    - criterion: 'El builder de handoff de Core es reutilizable por otras interfaces (adaptador de `admin-server`, para AUD-ADMIN-C3 de INI-002) sin duplicar lógica, y funciona con cualquier entorno LLM compatible (SC-09); no se crea un motor de auditoría paralelo.'
      status: passed
      evidence: 'buildAuditHandoff/receiveAgentFindings son funciones puras exportadas desde el barrel core.ts (mismo patrón que buildImplementationHandoff, ya reutilizado por admin-server/core-adapter.ts), consumibles por AUD-ADMIN-C3 sin duplicar. Reutilizan resolveAuditScope/ingestAgentFindings/buildAgentAuditRun/writeAuditArtifacts existentes — sin motor paralelo. El cableado concreto de Admin es AUD-ADMIN-C3 (INI-002), fuera de alcance.'
      reference: 'packages/cli/src/core.ts'
      method: manual
    - criterion: 'Los contratos, comandos y consumidores existentes de Audit siguen funcionando (SC-11); las superficies de handoff e ingest son aditivas.'
      status: passed
      evidence: 'Cambios aditivos (nuevo módulo + nuevos subcomandos/tools; sin cambios de firma en contratos existentes). pnpm --filter @kaddo/cli test: 1857 pruebas en verde, 1 skip (E2E Docker); mcp smoke PASSED; pnpm build sin errores de tipos.'
      reference: 'packages/cli/tests/audit-handoff.test.ts'
      method: automated
---

# Audit Agent Handoff via CLI & MCP

> Materialized from Initiative INI-003, candidate AUD-AI-C5.

## Problem

_Expected value:_ Utilizar capacidades de IA sin incorporar un proveedor obligatorio.

La evaluación asistida (AUD-AI-C1) define un `audit-agent` y skills de assessment, y el contrato
compartido ya sabe **recibir** hallazgos estructurados de un agente (`ingestAgentFindings` /
`buildAgentAuditRun`, AUD-AI-C2). Falta el puente **operable** entre el CLI/MCP y un entorno LLM: un
flujo guiado que (1) ensamble y entregue el contexto, las instrucciones, el alcance, los criterios y la
forma de hallazgo esperada para iniciar la evaluación desde cualquier entorno LLM, y (2) reciba de vuelta
los resultados del agente dentro del contrato de Audit y permita revisar sus evidencias.

El handoff debe ser **provider-agnostic** (sin proveedor LLM fijo ni credencial LLM propia de Kaddo) y
**no destructivo**: no ejecuta un LLM dentro del CLI o Admin, no se conecta a ningún proveedor, y un
hallazgo de IA nunca pasa automáticamente a estado confirmado. Reutiliza el patrón ya probado de
`buildImplementationHandoff` (Core determinista, agent-agnostic, sin secretos/rutas absolutas/código
fuente), de modo que `admin-server` pueda consumir la misma capacidad de Core (relación con AUD-ADMIN-C3
de INI-002) sin implementación paralela.

## Acceptance Criteria

- [ ] Un builder de Core `buildAuditHandoff` produce un paquete de handoff determinista y provider-agnostic para iniciar una evaluación asistida, reutilizando Discover y recomendando el `audit-agent` y sus skills de assessment (AUD-AI-C1); no ejecuta un LLM, no se conecta a ningún proveedor y no requiere credencial LLM de Kaddo.
- [ ] El handoff declara el alcance de la auditoría (project / module / paths) reutilizando `resolveAuditScope`, y las dimensiones de evaluación (Architecture, Code Quality, Security, Reliability & Testing, Legacy & Modernization) coherentes con las skills registradas en AUD-AI-C1.
- [ ] El handoff especifica la forma de hallazgo estructurado que el agente debe devolver, compatible con `AgentFindingInput` / `ingestAgentFindings` (AUD-AI-C2), de modo que los resultados vuelven al contrato compartido de Audit sin transformación adicional.
- [ ] El texto del handoff no contiene secretos, rutas absolutas ni código fuente; solo conocimiento e instrucciones, respetando el mismo límite de seguridad que `buildImplementationHandoff`.
- [ ] Un comando `kaddo audit handoff` (con `--module`, `--paths` y `--json`) emite el handoff como resumen o JSON, es de solo lectura y no escribe conocimiento canónico ni muta estado.
- [ ] Una herramienta MCP expone el mismo builder de Core con los mismos argumentos y salida, de solo lectura.
- [ ] Un comando CLI y una herramienta MCP reciben los hallazgos estructurados del agente (desde un archivo JSON), los validan y normalizan vía `ingestAgentFindings`, construyen la corrida con `buildAgentAuditRun`, la persisten bajo `.kaddo/audits/`, y reportan errores de validación, colisiones de deduplicación y brechas de cobertura; un hallazgo de IA nunca pasa automáticamente a confirmado.
- [ ] Tras la recepción, los hallazgos quedan revisables por las superficies de solo lectura existentes (`kaddo audit report` y su equivalente MCP), mostrando `source: 'agent'`, evidencia, procedencia, confianza y cobertura, sin promoción de confianza.
- [ ] El builder de handoff de Core es reutilizable por otras interfaces (adaptador de `admin-server`, para AUD-ADMIN-C3 de INI-002) sin duplicar lógica, y funciona con cualquier entorno LLM compatible (SC-09); no se crea un motor de auditoría paralelo.
- [ ] Los contratos, comandos y consumidores existentes de Audit siguen funcionando (SC-11); las superficies de handoff e ingest son aditivas.

## Out of scope

- Ejecutar un LLM dentro del CLI o Admin, o integrar un proveedor de IA comercial obligatorio.
- Confirmar hallazgos automáticamente o promover su confianza por corroboración.
- Crear o modificar automáticamente artefactos canónicos de Planning.
- El reporte consultivo (AUD-AI-C6), las recomendaciones basadas en evidencia (AUD-AI-C7) y la integración con Planning (AUD-AI-C8).
- Los analizadores multilenguaje (AUD-AI-C4) y la UI de Admin (INI-002, que consumirá este handoff por sus adaptadores).

## Validation

- Pruebas unitarias de `buildAuditHandoff`: determinismo (misma entrada → mismo texto), ausencia de secretos/rutas absolutas/código fuente, alcance (project / module / paths), dimensiones de assessment y forma de hallazgo esperada compatible con `AgentFindingInput`.
- Pruebas de las superficies CLI y MCP del handoff (resumen y JSON; solo lectura; sin escritura canónica).
- Pruebas de la recepción vía superficie: validación de hallazgos inválidos, colisiones de deduplicación surfaced, cobertura parcial cuando hay brechas, y que ningún hallazgo de IA quede confirmado; round-trip de la corrida persistida.
- Pruebas de compatibilidad: la suite existente de Audit (run/report/plan/compare, baseline, ingest) permanece verde.
- `pnpm -C packages/cli test` y `pnpm -C packages/mcp test` verdes; `pnpm build` sin regresiones de tipos.

## Learning

- **El patrón de handoff ya estaba resuelto; C5 fue sobre todo cableado.** `buildAuditHandoff` y `receiveAgentFindings` son builders de Core deterministas y puros que replican `buildImplementationHandoff` y reutilizan por completo el contrato de INI-001 + AUD-AI-C2 (`resolveAuditScope`, `ingestAgentFindings`, `buildAgentAuditRun`, `writeAuditArtifacts`). No hubo motor nuevo: el valor fue exponer como superficies CLI/MCP una capacidad de recepción (`ingestAgentFindings`/`buildAgentAuditRun`) que vivía en Core sin interfaz desde AUD-AI-C2.

- **Preguntas abiertas resueltas en implementación:** (b) recepción por **archivo JSON** (acepta array desnudo u objeto `{ findings, notEvaluated }`), más simple y testeable que stdin; (c) `ingest` crea una corrida de agente nueva por defecto y **opcionalmente** fusiona contra una corrida previa con `--merge-with <runId>` (primero gana, colisiones surfaced); (d) nombres `kaddo audit handoff`/`kaddo audit ingest` y `kaddo_audit_handoff`/`kaddo_audit_ingest`.

- **Honestidad preservada end-to-end:** un hallazgo de IA entra siempre `open`, con su `confidence` sin promover, y cualquier `limits`/`notEvaluated` vuelve la corrida `partial` — coherente con la regla de AUD-AI-C2/C3 de "nunca un resultado limpio" cuando hay brechas.

- **Determinismo del handoff:** `discoverProject` exige `createdAt`; se usó un sentinel fijo no renderizado para que el texto del handoff sea byte-idéntico para el mismo repo/alcance (el timestamp no aparece en el texto). Útil como patrón para futuros builders deterministas.

- **Reutilizable por Admin sin duplicar:** al ser Core puro exportado desde el barrel (como `buildImplementationHandoff`, ya consumido por `admin-server/core-adapter.ts`), **AUD-ADMIN-C3** de INI-002 puede consumir este handoff directamente. El cableado de Admin queda fuera de alcance (es ese candidato).

- **La cobertura del test local no alcanza al E2E Docker-gated.** Nada aquí lo tocó, pero se recordó de WI-109: los contratos de audit tienen una ruta E2E (`KADDO_TEST_DOCKER_SANDBOX=1`) que solo corre en CI; los cambios en semántica de cobertura/estado deben revisarse contra ese test aunque el gate local esté verde.
