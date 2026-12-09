---
title: kaddo audit run
description: Ejecuta una auditoría técnica basada en evidencia y escribe un reporte estructurado y reproducible.
---

## Vincular un Work Item existente

Compara ejecuciones guardadas con `kaddo audit compare AUD-001 AUD-002` o agrega `--json`. Los hallazgos se comparan por ID estable. Para clasificarlos como nuevos o resueltos se requieren cobertura completa, alcance equivalente, cobertura explícita del archivo y versiones de herramientas coincidentes; en otro caso no son verificables. Los analizadores actuales registran áreas genéricas y pueden omitir versiones, por lo que normalmente una ausencia no es verificable. Los IDs incluyen archivo y línea, por lo que mover código puede producir un hallazgo diferente.

Usa `kaddo audit plan [AUD-001]` (o `--json`) para previsualizar acciones de remediación, evidencia, cobertura y vínculos existentes sin escribir archivos. Revisa las sugerencias antes de usar `audit link`.

Después de revisar un hallazgo y un Work Item existente, aprueba explícitamente su asociación:

```sh
kaddo audit link AUD-001 AF-0123456789abcdef WI-001 --yes
```

El hallazgo debe existir en la auditoría indicada y el Work Item debe estar activo. Kaddo registra el ID estable del hallazgo en el Work Item; repetir la asociación no la duplica. Los reportes distinguen vínculos aprobados de sugerencias por ruta o módulo. El comando no crea Work Items.

`kaddo audit run` ejecuta una auditoría técnica del proyecto basada en evidencia y escribe un reporte
estructurado y reproducible. Cablea todo el flujo de auditoría de principio a fin: descubre el proyecto,
resuelve el alcance, ejecuta los analizadores, correlaciona los hallazgos con el conocimiento existente y
renderiza un reporte.

```bash
kaddo audit run
```

Por defecto audita el proyecto completo, escribe artefactos **derivados** en `.kaddo/audits/` e imprime un
resumen. Nunca escribe en `knowledge/` salvo que lo pidas con `--publish`.

## Opciones

| Opción | Descripción |
|---|---|
| `--module <id...>` | Audita solo estos módulos. Se emparejan por nombre de paquete (`@scope/pkg`) o id corto (`pkg`). |
| `--paths <glob...>` | Audita solo estas rutas. Mutuamente excluyente con `--module`. |
| `--json` | Emite el `AuditRun` en JSON a stdout en vez del resumen humano. |
| `--publish` | Escribe además el reporte canónico en `knowledge/tech/audits/` (pide confirmación antes). |
| `--yes` | Omite el prompt de confirmación de `--publish`. |

## Qué produce

- `.kaddo/audits/AUD-xxx.json` — el `AuditRun` derivado y legible por máquina (determinista).
- `.kaddo/audits/AUD-xxx.md` — el reporte Markdown derivado.
- Con `--publish` (confirmado): `knowledge/tech/audits/AUD-xxx.md` — el reporte humano canónico.

## Cobertura honesta

El reporte separa **hallazgos confirmados**, **inferencias** y **áreas no evaluadas**. Si una herramienta falta
o falla, el run se marca `partial` (o `failed`) y la herramienta queda listada como no evaluada — nunca un
resultado limpio. El comando no reclasifica hallazgos: la severidad, la confianza y la procedencia vienen del
analizador.

## Códigos de salida

- `0` — el run se ejecutó (`completed` o `partial`). **Los hallazgos no hacen fallar el comando**, así que es
  seguro ejecutarlo en CI.
- `1` — el run `failed` (todas las herramientas fallaron).
- `2` — error de uso (alcance ambiguo o módulo desconocido).

## Ejemplos

```bash
# Auditar un solo módulo
kaddo audit run --module cli

# Emitir el run como JSON para tooling
kaddo audit run --json

# Auditar y publicar el reporte canónico (pide confirmación)
kaddo audit run --publish
```

El alcance que elijas se resuelve al `AuditScope` del contrato de auditoría; el reporte y los artefactos son
reproducibles, de modo que los diffs entre dos auditorías son limpios.

## kaddo audit report

Consulta auditorías previas (de solo lectura — no re-ejecuta ni escribe).

```bash
kaddo audit report [id]
```

- `--list` — lista las auditorías persistidas (id, fecha, estado, nº de hallazgos).
- Sin id — muestra la última auditoría; `[id]` — muestra una concreta.
- `--severity <lista>` / `--category <lista>` / `--confidence <lista>` — filtra hallazgos (separados por coma;
  OR dentro de un filtro, AND entre filtros).
- `--module <id...>` — filtra hallazgos por módulo.
- `--json` — emite JSON en vez de un resumen.

```bash
# Listar todas las auditorías
kaddo audit report --list

# Mostrar los hallazgos críticos de la última auditoría
kaddo audit report --severity critical

# Una auditoría concreta, solo hallazgos de dependencias, como JSON
kaddo audit report AUD-001 --category dependency --json
```

Las auditorías se leen de `.kaddo/audits/`, escritas por `kaddo audit run`. Un id inexistente da un error claro
y no escribe nada.

## Flujo consultivo de principio a fin

Kaddo Audit no se queda en el diagnóstico: sobre una misma corrida almacenada encadena, de forma determinista
y **de solo lectura**, una evaluación consultiva completa. Cada etapa reutiliza el mismo contrato y la misma
correlación; ninguna re-analiza, ejecuta un LLM ni muta Planning.

| Etapa | Qué hace | Candidato |
|---|---|---|
| Selección multi-lenguaje | Elige los analizadores según los ecosistemas detectados (Node → `audit` + `tsc`; Python → Ruff, si está disponible). Una herramienta ausente se omite (cobertura parcial), nunca se instala. | AUD-AI-C4 |
| Reporte consultivo | Resumen ejecutivo + evaluación por dimensiones (Architecture, Code Quality, Security, Dependencies, Reliability & Testing, Maintainability, Legacy & Modernization, Knowledge & Documentation), riesgos, fortalezas y limitaciones. Sin calificación global. | AUD-AI-C6 |
| Recomendaciones | Una recomendación por hallazgo, con **prioridad** (P1–P5 derivada de la severidad) y **tipo** (`implementation` si la evidencia es `confirmed`, `investigation` si es `likely`/`inferred`). Esfuerzo pass-through o "no estimado". | AUD-AI-C7 |
| Propuesta de Planning | Clasifica cada recomendación en `already-linked`, `link-existing` (enlace humano-gated vía `audit link`) o `new-candidate` (Work Item Candidate revisable), y entrega el **handoff** con los comandos canónicos exactos. No crea ni modifica artefactos canónicos. | AUD-AI-C8 |

### Superficies CLI

```bash
# Reporte consultivo por dimensiones (de solo lectura)
kaddo audit report --consultative [id]

# Recomendaciones priorizadas y fundamentadas
kaddo audit recommend [id] [--json]

# Propuesta de integración con Planning (candidatos revisables + handoff)
kaddo audit propose [id] [--json] [--initiative INI-003] [--epic EP-001]
```

### Superficies MCP

Las mismas vistas de solo lectura están disponibles como herramientas MCP, consumiendo los mismos builders de
Core: `kaddo_audit_report_consultative`, `kaddo_audit_recommend` y `kaddo_audit_propose` (cada una acepta un
`id` opcional; `propose` acepta además `initiative`/`epic`).

### Superficie Admin

El detalle de una auditoría en Admin muestra una sección **"Consultative assessment"** de solo lectura con el
reporte consultivo, las recomendaciones y la propuesta de Planning (con su handoff). Admin **no materializa ni
enlaza** desde esa sección: el enlace de hallazgos sigue por el flujo humano-gated de `audit link` y la
materialización de candidatos es el paso humano del handoff.

### Principios de honestidad (transversales)

- **Cobertura honesta:** una corrida `partial`/`failed` se reporta como cobertura incompleta en todas las
  etapas; nunca como resultado limpio.
- **Severidad y confianza independientes:** la prioridad deriva de la severidad; el tipo, de la confianza. Una
  inferencia nunca se promueve a corrección confirmada (permanece `investigation` / candidato de investigación).
- **Trazabilidad:** cada recomendación y cada entrada de la propuesta conservan la evidencia y la procedencia
  del hallazgo y referencian su `findingId`.
- **Sin mutación:** todo el flujo consultivo es de solo lectura; nada se materializa automáticamente.

### Escenarios soportados

El flujo se valida de extremo a extremo sobre escenarios representativos: **TypeScript/Node**, **otro lenguaje**
(Python vía Ruff, por el registro multi-lenguaje), **pre-AI** y **legacy**, cada uno con su cobertura y hallazgos
propios y salida determinista byte-idéntica.
