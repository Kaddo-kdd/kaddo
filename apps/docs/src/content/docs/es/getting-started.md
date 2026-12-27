---
title: Primeros pasos
description: Instala Kaddo e inicialízalo en tu proyecto.
---

Kaddo madura el conocimiento de un proyecto en cuatro momentos — **Base → Definición → Proyección →
Ejecución**. Esta página cubre los primeros pasos; ver
[Momentos de operación](/es/operating-moments/) para el flujo completo (comandos, agentes y
resultado esperado por momento).

¿Nuevo en Kaddo? [Explora Kaddo](/es/visual-guide/) es una galería visual que presenta los conceptos
principales con imágenes, explicaciones sencillas y ejemplos.

## Setup asistido por IA

Si ya trabajas dentro de un IDE o agente con IA (VS Code + Copilot, Cursor, Claude Code,
OpenCode…), la forma más rápida de empezar es dejar que tu agente haga el setup. Copia el prompt de
abajo y pégalo en tu agente. Inicializará Kaddo, preparará el contexto, instalará agents y skills,
configurará el servidor [`@kaddo/mcp`](/es/mcp-server/) contra **este mismo proyecto**, verificará la
conexión y te dirá el siguiente paso.

El prompt es agnóstico del proveedor y **de solo lectura hacia tu código**: nunca edita archivos
fuente, ejecuta comandos destructivos ni crea commits.

```text
You are helping me set up Kaddo (Knowledge Driven Development) in THIS project and connect it to your MCP client. Work only in the current project directory. Do not modify, refactor or delete any source code, do not run destructive commands, and do not create commits or push changes. If you cannot complete a step, stop and report it — never assume success.

Follow these steps in order:

1. Inspect the project: detect the OS, the package manager, and whether a .kaddo/ directory with config.yml already exists. Report the project root (absolute path).
2. Check prerequisites: Node.js >= 22.5.0 must be available. If it is older or missing, stop and tell me how to upgrade.
3. Initialize Kaddo only if it is NOT already initialized: run `npx @kaddo/cli init`. If .kaddo/config.yml already exists, skip init and keep the existing configuration.
4. Prepare context: run `kaddo scan` and `kaddo context` to produce the technical inventory and the LLM context pack.
5. Install the recommended assets: run `kaddo add agents` and `kaddo add skills`.
6. Configure the Kaddo MCP server in YOUR active client, using the client's own MCP configuration format. Register a server named "kaddo" that runs `npx -y @kaddo/mcp`, with the working directory (cwd) or KADDO_PROJECT_DIR set to the SAME project root detected in step 1. If the client already has an MCP configuration, preserve every existing server and only add "kaddo" — never overwrite the file. If you do not know this client's MCP config format, say so and give me the generic command/args/cwd block to add manually.
7. Verify the connection: if your client can list or call MCP tools, confirm that the "kaddo" server is connected and that a read-only tool such as kaddo_project_status responds. If verification is not possible in this client, report "manual verification required" — do not claim success.
8. Report: summarize what you did, whether MCP verification succeeded, failed or needs manual steps, and the single recommended next step (usually `kaddo understand`).
```

### Requisitos

- **Node.js ≥ 22.5.0** — el mismo mínimo que `@kaddo/cli` y `@kaddo/mcp`.
- Un cliente compatible con MCP (VS Code/Copilot, Cursor, Claude Code, OpenCode o cualquier agente compatible).

### Configuración y verificación de MCP

Registra un servidor llamado `kaddo` en la configuración MCP de tu cliente, apuntando su directorio
de trabajo al project root que inicializaste:

```json
{
  "mcpServers": {
    "kaddo": {
      "command": "npx",
      "args": ["-y", "@kaddo/mcp"],
      "cwd": "/ruta/absoluta/a/tu/proyecto"
    }
  }
}
```

Cada cliente lo guarda en un lugar distinto — el agente descubre la ubicación correcta por ti y
preserva los servidores que ya tengas configurados. Consulta la página del [Servidor
MCP](/es/mcp-server/) para los detalles por cliente. Para verificar, reinicia el cliente si hace
falta y confirma que el servidor `kaddo` está conectado y que una herramienta de solo lectura como
`kaddo_project_status` responde. Si tu cliente no puede listar herramientas MCP, trata el setup como
**verificación manual requerida** en vez de confirmado.

### Troubleshooting

| Síntoma | Qué hacer |
|---|---|
| `Unsupported Node version` | Actualiza a Node.js ≥ 22.5.0 y reintenta. |
| Falla la instalación del CLI | Reejecuta `npx @kaddo/cli init`; revisa el acceso a red/registro. |
| Kaddo ya está inicializado | Esperado — el prompt omite `init` y conserva tu configuración. |
| No se ven las herramientas MCP | Reinicia el cliente; los servidores MCP se leen al arrancar. |
| `Connection closed` / sin herramientas | `cwd` no es un proyecto Kaddo — apúntalo a la carpeta con `.kaddo/`. |
| Config MCP existente | El agente solo añade `kaddo` y preserva tus otros servidores. |

¿Prefieres los comandos manuales? Continúa con el setup por CLI abajo.

## Instalación

```bash
npx @kaddo/cli init
```

O instala globalmente:

```bash
npm install -g @kaddo/cli
kaddo --help
```

## Inicializar

```bash
kaddo init
```

Crea:

```
knowledge/
  knowledge.md      ← estado actual del producto
  roadmap.md        ← intenciones y prioridades
  work-items/       ← un archivo por work item
.kaddo/
  config.yml        ← configuración del proyecto
```

## Idioma del conocimiento vs idioma del CLI

`kaddo init` pregunta un **idioma del proyecto** (`en` o `es`). Define el idioma del
**conocimiento** únicamente — templates, salidas de agentes, context pack, roadmap, Work Items,
ADRs, capabilities y current-state. Por defecto es inglés.

El **CLI siempre está en inglés**: comandos, flags, claves de configuración, prompts interactivos y
mensajes no cambian. Los nombres de archivo también se mantienen estables (`business.md`,
`product.md`, `codebase.md`) sin importar el idioma.

```yaml
project:
  language: es   # el conocimiento se escribe en español; el CLI sigue en inglés
```

A cada agente se le indica escribir el conocimiento generado en el idioma configurado (y nunca
traducir código, nombres de archivo, comandos ni claves de config). `explain`, `context` y
`understand` reportan el idioma activo del proyecto.

## El flujo completo

```bash
kaddo init          # estado: new | pre-ai | legacy, tamaño de equipo, estructura
kaddo bootstrap     # proyectos nuevos: base de conocimiento inicial (Business → Product → Tech → Delivery)
kaddo scan          # inventario técnico determinístico → .kaddo/scan.json
kaddo context       # context pack para el LLM → .kaddo/context-pack.md
kaddo add agents    # instala los agent prompt packs
kaddo understand    # plan guiado de handoff CLI → LLM
```

Luego usa tu LLM (Claude, ChatGPT, Cursor, Copilot, Windsurf…) con el context pack
generado y los agentes de Kaddo para crear capacidades, arquitectura y un roadmap. El CLI
nunca llama a un LLM — prepara el contexto; tu LLM hace la interpretación.

> ¿Una idea nueva fuera del roadmap en cualquier momento? Captúrala con el
> [`backlog-agent`](/es/modules/agents/) — convierte texto libre, viñetas o notas en un draft de
> Work Item o un candidato de roadmap, y te devuelve la decisión del siguiente paso.

De vuelta en el CLI, convierte el entendimiento en evolución del código:

```bash
kaddo create --from roadmap   # convierte un candidato del roadmap en un Work Item
# work-item-agent → refinarlo · ownership-agent → proponer globs code:
kaddo owners suggest          # confirma o ajusta el ownership propuesto
# implementation-agent → implementar
kaddo scan                    # refresca el inventario técnico
kaddo guard                   # detecta posible deriva antes de hacer commit
kaddo explain                 # resume lo que Kaddo sabe actualmente
```

Después de crear o refinar un Work Item, usa el [`ownership-agent`](/es/modules/agents/) para
proponer globs de código precisos. Luego confírmalos o ajústalos con `kaddo owners suggest`. Esto
mantiene el ownership bajo control humano y evita aproximaciones demasiado amplias como `src/**`.

> **Ownership en Kaddo:** el agente propone · el humano confirma · el CLI registra · Guard
> verifica.

## ¿Qué comando y cuándo?

Cada comando responde una pregunta. Si alguna vez no sabes qué sigue, ejecuta
**`kaddo understand`** — responde *"¿Qué debería hacer ahora?"* a partir del estado real del
proyecto.

| Quieres… | Ejecuta | Obtienes |
|---|---|---|
| Iniciar un proyecto | `kaddo init` | `.kaddo/config.yml` |
| Crear la base de conocimiento | `kaddo bootstrap` | `knowledge/**` |
| Ver la realidad técnica | `kaddo scan` | `scan.json` · inventory |
| Empaquetar contexto para un LLM | `kaddo context` | `context-pack.md` |
| Saber qué hacer ahora | `kaddo understand` | fase + recomendación |
| Ver qué sabe Kaddo | `kaddo explain` | resumen del proyecto |
| Materializar un ítem del roadmap | `kaddo create --from roadmap` | un Work Item |
| Conectar conocimiento con código | `kaddo owners suggest` | globs `code:` |
| Detectar drift | `kaddo guard` | avisos de drift |

`scan`, `context`, `explain` y `understand` terminan con un pie **Question answered / Suggested
next**, para que el siguiente paso esté siempre a la vista. La tabla completa está en el
[Resumen de comandos](/es/commands/overview/).

Mira la página de [Flujo de trabajo](/es/workflow/) para el reparto CLI vs LLM y cómo
Kaddo apoya proyectos nuevos, pre-IA y legacy.
