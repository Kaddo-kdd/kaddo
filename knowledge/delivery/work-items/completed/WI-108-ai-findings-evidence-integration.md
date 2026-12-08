---
type: feature
id: WI-108
title: AI Findings & Evidence Integration
knowledge_level: K3
status: completed
completed_at: '2026-12-08'
phase: now
priority: high
initiative: INI-003
domains:
  - Tech
  - Architecture
code:
  - packages/cli/src/core/audit.ts
  - packages/cli/src/core/audit-ingest.ts
  - packages/cli/src/core.ts
  - packages/cli/tests/audit-ingest.test.ts
created_at: '2026-12-08'
source: initiative
source_id: AUD-AI-C2
source_initiative: INI-003
affected_modules:
  - cli
source_signals:
  - EP-001 AC-4
  - EP-001 AC-5
dependencies:
  - AUD-AI-C1
  - INI-001
scope_confidence:
  level: medium
  reasons:
    - >-
      Extensión del contrato Core de Audit (INI-001) de forma retrocompatible
      para recibir hallazgos producidos por el audit-agent (AUD-AI-C1):
      recepción, validación, persistencia, deduplicación y cobertura honesta. Es
      código de motor con contrato estable, no UI ni handoff.
    - >-
      Preguntas de diseño abiertas: cómo marcar el origen (analyzer vs agent),
      cómo derivar el fingerprint estable de un hallazgo de agente, y la
      política de confianza (un hallazgo de IA nunca se auto-promueve a
      vulnerabilidad confirmada). El handoff CLI/MCP que invoca al agente es
      AUD-AI-C5 (fuera).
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
ready_at: '2026-12-08'
implementation_status: completed
validation_status: passed
implementation_evidence:
  repositories:
    cli:
      role: primary
      status: completed
      changed_paths:
        - packages/cli/src/core/audit.ts
        - packages/cli/src/core/audit-ingest.ts
        - packages/cli/src/core.ts
        - packages/cli/tests/audit-ingest.test.ts
      validations:
        - command: pnpm --filter @kaddo/cli build
          status: passed
        - command: npx vitest run packages/cli/tests/audit-ingest.test.ts
          status: passed
        - command: pnpm test
          status: passed
  ac_verifications:
    - criterion: '**AC-01:** `AuditFinding` admite un campo **opcional** de origen (`source?: ''analyzer'' | ''agent''`, por defecto `analyzer`) de forma retrocompatible; los consumidores y pruebas existentes de INI-001 siguen pasando sin cambios de datos.'
      status: passed
      evidence: 'FindingSource = analyzer|agent y source? opcional en AuditFinding (ausente ⇒ analyzer). Gate raíz 2356 en verde sin cambios en pruebas de audit.ts de INI-001.'
      reference: 'packages/cli/src/core/audit.ts'
      method: manual
    - criterion: '**AC-02:** Existe `ingestAgentFindings` (en `audit-ingest.ts`, exportada desde el barrel de Core) que recibe hallazgos de agente y devuelve hallazgos `AuditFinding` normalizados con `source: ''agent''`.'
      status: passed
      evidence: 'ingestAgentFindings y buildAgentAuditRun exportadas desde core.ts; test "exported from the Core barrel" en verde; los findings normalizados llevan source: agent.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-03:** La ingesta **valida** los hallazgos entrantes: rechaza (o reporta como inválidos, sin persistir) los que carezcan de campos requeridos o cuyos `severity`/`confidence`/`status` estén fuera de su enumeración, con un error claro.'
      status: passed
      evidence: 'validate() exige category/title/evidence/recommendation no vacíos y severity/confidence dentro de su enumeración; los inválidos van a result.invalid con reason y no entran en findings. Test de 4 casos inválidos con sus índices/razones.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-04:** Cada hallazgo ingerido recibe un **id estable** vía `stableFindingId`; re-ingerir el mismo hallazgo (misma identidad) no crea un duplicado (`dedupeFindings`).'
      status: passed
      evidence: 'id = stableFindingId(category, location, fingerprint) con fingerprint explícito o derivado del título normalizado; dedup por id. Tests: id estable recomputable, dedup de repetidos, y discriminación por fingerprint explícito en la misma ubicación.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-05:** La **confianza** declarada por el agente se preserva pero **nunca se promueve**; `status` inicia en `open`; un hallazgo de IA nunca queda como confirmado/`resolved` por el solo hecho de provenir del agente.'
      status: passed
      evidence: 'confidence se copia verbatim; status siempre open. Test: inferred/likely/confirmed se preservan con status open; y con un finding analyzer confirmed de misma identidad, el agente no promueve nada (se conserva el analyzer y se reporta la colisión).'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-06:** La **cobertura y los límites** reportados por el agente se registran como cobertura incompleta (`coverage.notEvaluated` / `limitations`); un `AuditRun` con ingesta de agente nunca se marca `completed` si hubo áreas no evaluadas.'
      status: passed
      evidence: 'limits por hallazgo → limitations; notEvaluated → coverage. buildAgentAuditRun registra al agente como tool y delega en buildAuditRun: con gaps el run es partial y coverage.complete=false. Test de run partial y de run completed sin gaps.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-07:** La `provenance` y la `evidence` de cada hallazgo de agente se conservan sin pérdida; el origen (`agent`) es distinguible del determinístico (`analyzer`) para los consumidores.'
      status: passed
      evidence: 'provenance se conserva (o default agent:<name>) y evidence intacta; source=agent distingue del analyzer. Test de normalización verifica provenance/evidence/source.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-08:** La ingesta deduplica/correlaciona hallazgos de agente con los existentes conservando procedencia (no se pierde ni se funde silenciosamente la del otro origen).'
      status: passed
      evidence: 'Dedup conserva la primera ocurrencia (el existente, con su provenance) y cada colisión se reporta en result.duplicates {id, droppedSource, keptSource} — nunca silenciosa. Tests de colisión analyzer↔agent y de duplicados agente↔agente.'
      reference: 'packages/cli/src/core/audit-ingest.ts'
      method: manual
    - criterion: '**AC-09:** El resultado persiste en `.kaddo/audits/` con la serialización determinística existente y round-trips (serializa → parsea → serializa estable).'
      status: passed
      evidence: 'buildAgentAuditRun + serializeAuditRun/parseAuditRun/writeAuditRun/readAuditRun existentes; test: serialize→parse→serialize estable, write/read igual al run, source=agent conservado.'
      reference: 'packages/cli/tests/audit-ingest.test.ts'
      method: manual
    - criterion: '**AC-10:** El gate raíz (`pnpm test`) pasa con pruebas unitarias nuevas de ingesta (validación, id estable/dedup, política de confianza, cobertura honesta, round-trip) y sin regresiones en los contratos de INI-001.'
      status: passed
      evidence: 'Gate raíz pnpm test: 2356 pruebas en verde (2345 previas + 11 nuevas de ingesta), 0 fallidas; pnpm --filter @kaddo/cli build sin errores.'
      reference: 'packages/cli/tests/audit-ingest.test.ts'
      method: manual
---

# AI Findings & Evidence Integration

> Materialized from Initiative INI-003, candidate AUD-AI-C2.

## 1. Problema y valor

**Actor:** el flujo de auditoría de Kaddo que, tras una evaluación consultiva del
`audit-agent` (AUD-AI-C1), necesita incorporar esos hallazgos al modelo compartido de
Audit junto a los hallazgos determinísticos de INI-001.

**Comportamiento actual:** INI-001 definió el contrato Core de Audit
(`packages/cli/src/core/audit.ts`): `AuditFinding` (id estable, categoría, evidencia,
`provenance`, severidad, `confidence`, `status`, `references`…), `AuditRun` (tools,
`status`, `coverage`, `findings`, `limitations`), `stableFindingId`, `dedupeFindings` y
`buildAuditRun` (que deriva estado y cobertura **honestamente** de las herramientas). Pero
ese contrato solo recibe hallazgos de **analizadores determinísticos**: no hay forma de
**recibir, validar y persistir** los hallazgos **estructurados producidos por un agente**
preservando procedencia, evidencia, confianza, cobertura y deduplicación.

**Comportamiento objetivo:** extender el contrato Core de forma **retrocompatible** para
ingerir hallazgos de agente (con la forma que definió AUD-AI-C1): validarlos, asignarles
id estable, marcar su **origen** (agente vs analizador), preservar `provenance`/evidencia,
respetar la `confidence` declarada por el agente **sin promoverla** (un hallazgo de IA
nunca se vuelve automáticamente una vulnerabilidad confirmada), registrar la cobertura y
los límites reportados por el agente como cobertura incompleta (nunca como resultado
limpio), deduplicar/correlacionar contra hallazgos existentes, y persistir el resultado en
`.kaddo/audits/` con la serialización determinística ya existente.

**Valor (SC-03 / EP-001 AC-4, AC-5):** un modelo único donde conviven hallazgos
determinísticos y de IA, con procedencia y confianza explícitas, base para el handoff
(AUD-AI-C5) y para toda la experiencia de auditoría.

**Completitud observable:** dado un conjunto de hallazgos de agente bien formados, el
sistema los valida, les da id estable, los marca como `source: agent`, los deduplica con
los existentes, registra cobertura/límites y persiste un `AuditRun` consistente; hallazgos
mal formados se rechazan con un error claro; ningún hallazgo de IA aparece como confirmado
por el solo hecho de provenir del agente.

## 2. Alcance

- **Extensión retrocompatible de `AuditFinding`** (`audit.ts`): añadir un campo **opcional**
  de origen — propuesta `source?: 'analyzer' | 'agent'` (por defecto `'analyzer'` para no
  romper a los consumidores existentes) — manteniendo `provenance` como detalle libre. No
  se eliminan ni renombran campos existentes.
- **Módulo de ingesta** (`audit-ingest.ts`): una función pura, p. ej.
  `ingestAgentFindings(input)`, que:
  - **Valida** cada hallazgo entrante contra la forma de `AuditFinding` (campos requeridos,
    `severity`/`confidence`/`status` dentro de sus enumeraciones); rechaza o reporta los
    inválidos sin persistir basura.
  - **Asigna id estable** vía `stableFindingId` a partir de categoría + ubicación + un
    `fingerprint` estable (ver Preguntas abiertas) para que re-ingerir el mismo hallazgo no
    cree duplicados.
  - **Marca origen** `source: 'agent'` y preserva `provenance`/`evidence` tal cual.
  - **Respeta la confianza** declarada por el agente **sin promoverla**; `status` inicia en
    `open`; nunca marca `resolved`/confirmado automáticamente.
  - **Registra cobertura y límites** del agente en `coverage.notEvaluated` /
    `limitations` (cobertura incompleta, nunca resultado limpio).
  - **Deduplica/correlaciona** con `dedupeFindings` (y, cuando aplique, la correlación de
    INI-001) contra hallazgos ya presentes, conservando procedencia.
- **Persistencia**: construir/mezclar el resultado en un `AuditRun` (registrando al agente
  como un `AuditToolRun`, p. ej. `name: 'audit-agent'`, para que `buildAuditRun` derive
  estado/cobertura honestamente) y serializar con las utilidades existentes bajo
  `.kaddo/audits/`.
- **Export** desde el barrel de Core (`core.ts`) para que CLI/MCP (AUD-AI-C5) y Admin lo
  consuman.
- Documentación breve del contrato de ingesta y la política de confianza/origen.

## 3. Fuera de alcance

- **Definición del agente y las skills**: es AUD-AI-C1 (ya entregado en WI-107). Aquí solo
  se **recibe** su salida.
- **Handoff CLI/MCP** que ensambla el contexto, invoca al agente e importa sus resultados:
  **AUD-AI-C5**. Este WI expone la función de ingesta; no añade comandos ni endpoints.
- **Flujo de baseline** para proyectos pre-AI/legacy: **AUD-AI-C3**.
- **Ejecutar un LLM** dentro del CLI o fijar un proveedor.
- **UI de Admin**: la visualización de hallazgos ya existe (INI-002); aquí no se toca.
- Analizadores determinísticos nuevos / multilenguaje: INI-001 y AUD-AI-C4.

## 4. Acceptance Criteria

- [ ] **AC-01:** `AuditFinding` admite un campo **opcional** de origen (`source?: 'analyzer' | 'agent'`, por defecto `analyzer`) de forma retrocompatible; los consumidores y pruebas existentes de INI-001 siguen pasando sin cambios de datos.
- [ ] **AC-02:** Existe `ingestAgentFindings` (en `audit-ingest.ts`, exportada desde el barrel de Core) que recibe hallazgos de agente y devuelve hallazgos `AuditFinding` normalizados con `source: 'agent'`.
- [ ] **AC-03:** La ingesta **valida** los hallazgos entrantes: rechaza (o reporta como inválidos, sin persistir) los que carezcan de campos requeridos o cuyos `severity`/`confidence`/`status` estén fuera de su enumeración, con un error claro.
- [ ] **AC-04:** Cada hallazgo ingerido recibe un **id estable** vía `stableFindingId`; re-ingerir el mismo hallazgo (misma identidad) no crea un duplicado (`dedupeFindings`).
- [ ] **AC-05:** La **confianza** declarada por el agente se preserva pero **nunca se promueve**; `status` inicia en `open`; un hallazgo de IA nunca queda como confirmado/`resolved` por el solo hecho de provenir del agente.
- [ ] **AC-06:** La **cobertura y los límites** reportados por el agente se registran como cobertura incompleta (`coverage.notEvaluated` / `limitations`); un `AuditRun` con ingesta de agente nunca se marca `completed` si hubo áreas no evaluadas.
- [ ] **AC-07:** La `provenance` y la `evidence` de cada hallazgo de agente se conservan sin pérdida; el origen (`agent`) es distinguible del determinístico (`analyzer`) para los consumidores.
- [ ] **AC-08:** La ingesta deduplica/correlaciona hallazgos de agente con los existentes conservando procedencia (no se pierde ni se funde silenciosamente la del otro origen).
- [ ] **AC-09:** El resultado persiste en `.kaddo/audits/` con la serialización determinística existente y round-trips (serializa → parsea → serializa estable).
- [ ] **AC-10:** El gate raíz (`pnpm test`) pasa con pruebas unitarias nuevas de ingesta (validación, id estable/dedup, política de confianza, cobertura honesta, round-trip) y sin regresiones en los contratos de INI-001.

## 5. Validación

- Pruebas unitarias de `ingestAgentFindings`: casos válidos e inválidos, id estable y
  deduplicación, preservación de `provenance`/`evidence`, política de confianza (sin
  promoción), cobertura/límites honestos y round-trip de serialización.
- Verificar retrocompatibilidad: las pruebas de `audit.ts` de INI-001 pasan sin cambios.
- `pnpm test` (gate raíz) sin regresiones.
- Revisión humana del contrato y la política de confianza/origen antes de commit, conforme
  a INI-003.

## 6. Definición de Done

- Contrato Core extendido de forma retrocompatible (`source` opcional) + módulo de ingesta
  con validación, id estable/dedup, política de confianza, cobertura honesta y persistencia.
- Exportado desde el barrel de Core para C5/Admin.
- Las 10 ACs verificadas; gate raíz en verde.
- Documentación mínima; cambios presentados para aprobación humana antes de commit.

## 7. Preguntas abiertas

- **Marca de origen:** ¿`source?: 'analyzer' | 'agent'` en `AuditFinding` (propuesta,
  mínimo y retrocompatible) o un objeto `producedBy { kind, name, version }` más rico?
  Propuesta: `source` ahora; enriquecer solo si C5 lo necesita.
- **Fingerprint de un hallazgo de agente:** ¿lo provee el agente explícitamente o se deriva
  (p. ej. de categoría + ubicación + título normalizado)? Propuesta: aceptar un
  `fingerprint` explícito del agente y, si falta, derivarlo del título normalizado — para
  estabilidad del id entre corridas.
- **Mezcla vs. corrida nueva:** ¿la ingesta mezcla en un `AuditRun` determinístico dado o
  construye una corrida de origen agente? Propuesta: la función soporta ambos (recibe
  hallazgos previos opcionales); **cuándo** se invoca es AUD-AI-C5.
- **Política de confianza:** además de no promover, ¿se corrobora un hallazgo de agente con
  uno determinístico coincidente (misma identidad) para subir confianza? Propuesta: no en
  C2; solo conservar ambas procedencias y dejar la correlación visible, para no introducir
  una regla de promoción implícita.

## 8. Dependencias

- **AUD-AI-C1** (WI-107) — define la forma de los hallazgos del agente que aquí se ingiere.
- **INI-001** — contrato Core de Audit (`AuditFinding`, `AuditRun`, `stableFindingId`,
  `dedupeFindings`, `buildAuditRun`, serialización) que se extiende de forma compatible.
- Habilita **AUD-AI-C5** (handoff que invoca al agente e importa resultados) y alimenta la
  experiencia de Admin (INI-002) y los reportes.

## 9. Learning

**Qué construimos:** la integración de hallazgos de IA al contrato Core de Audit:
`FindingSource` + `source?` opcional en `AuditFinding` (retrocompatible), y
`audit-ingest.ts` con `ingestAgentFindings` (validar → normalizar → id estable → dedup) y
`buildAgentAuditRun` (corrida con cobertura honesta), exportados desde el barrel de Core.

**Aprendizaje clave 1 — retrocompatibilidad por campo opcional.** Extender `AuditFinding`
con `source?` opcional (ausente ⇒ `analyzer`) permitió sumar el origen sin tocar datos ni
pruebas de INI-001: el gate pasó sin cambios en los tests de `audit.ts`. Patrón a repetir
para evolucionar contratos compartidos: aditivo y opcional antes que renombrar.

**Aprendizaje clave 2 — honestidad por diseño, no por convención.** Las reglas de no
promoción se hicieron estructurales: `status` siempre `open` y `confidence` copiada
verbatim en el normalizador; la cobertura se deriva de `buildAuditRun` (gaps ⇒ `partial`),
no de una bandera manual. Así un hallazgo de IA no puede "colarse" como confirmado aunque
coincida con uno determinístico.

**Aprendizaje clave 3 — dedup sin fusión silenciosa.** En vez de fundir procedencias (que
habría sido una promoción implícita), el dedup conserva la primera ocurrencia y **reporta**
cada colisión en `duplicates {id, droppedSource, keptSource}`. La corroboración queda
visible para el consumidor (C5/Admin) sin que la ingesta decida subir la confianza.

**Frontera con el resto de INI-003:** C1 (WI-107) define la forma de los hallazgos; C2
(este WI) los recibe/valida/persiste; el **handoff** que invoca al agente e importa
resultados es **AUD-AI-C5** (por eso `buildAgentAuditRun` acepta `tools` extra para una
futura mezcla con una corrida determinística, sin introducir aquí la orquestación).
