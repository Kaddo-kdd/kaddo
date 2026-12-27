---
title: Getting started
description: Install Kaddo and initialize it in your project.
---

Kaddo matures a project's knowledge through four moments — **Base → Definition → Projection →
Execution**. This page covers the first steps; see [Operating Moments](/operating-moments/) for the
full flow (commands, agents and expected result per moment).

New to Kaddo? [Explore Kaddo](/visual-guide/) is a visual gallery that introduces the main concepts
with pictures, plain explanations and examples.

## AI-assisted setup

If you already work inside an AI-enabled IDE or coding agent (VS Code + Copilot, Cursor,
Claude Code, OpenCode…), the fastest way to start is to let your agent do the setup. Copy the
prompt below and paste it into your agent. It will initialize Kaddo, prepare context, install
agents and skills, configure the [`@kaddo/mcp`](/mcp-server/) server against **this same project**,
verify the connection, and tell you the next step.

The prompt is provider-agnostic and **read-only toward your code**: it never edits source files,
runs destructive commands or creates commits.

```text
Set up Kaddo in this project and configure its MCP server in your current AI client.
```

Your agent reads Kaddo's own docs and tools to do the right thing: it detects whether the
project is already initialized (and skips `init` if so), prepares context, installs agents and
skills, registers the [`@kaddo/mcp`](/mcp-server/) server against this project root — preserving any
existing MCP configuration — and verifies the connection. If it cannot verify, it should tell you
rather than assume success.

### Requirements

- **Node.js ≥ 22.5.0** — the same floor as `@kaddo/cli` and `@kaddo/mcp`.
- An MCP-capable client (VS Code/Copilot, Cursor, Claude Code, OpenCode or any compatible agent).

### MCP configuration and verification

Register a server named `kaddo` in your client's MCP configuration, pointing its working directory
at the project root you initialized:

```json
{
  "mcpServers": {
    "kaddo": {
      "command": "npx",
      "args": ["-y", "@kaddo/mcp"],
      "cwd": "/absolute/path/to/your/project"
    }
  }
}
```

Each client stores this in a different place — the agent discovers the right location for you and
preserves any servers already configured. See the [MCP Server](/mcp-server/) page for per-client
details. To verify, restart the client if needed and confirm the `kaddo` server is connected and a
read-only tool such as `kaddo_project_status` responds. If your client cannot list MCP tools, treat
setup as **manual verification required** rather than confirmed.

### Troubleshooting

| Symptom | What to do |
|---|---|
| `Unsupported Node version` | Upgrade to Node.js ≥ 22.5.0 and retry. |
| CLI install fails | Re-run `npx @kaddo/cli init`; check network/registry access. |
| Kaddo already initialized | Expected — the prompt skips `init` and keeps your config. |
| MCP tools not visible | Restart the client; MCP servers are read at startup. |
| `Connection closed` / no tools | `cwd` is not a Kaddo project — point it at the folder with `.kaddo/`. |
| Existing MCP config | The agent only adds `kaddo` and preserves your other servers. |

Prefer the manual commands? Continue with the CLI setup below.

## Install

```bash
npx @kaddo/cli init
```

Or install globally:

```bash
npm install -g @kaddo/cli
kaddo --help
```

## Initialize

```bash
kaddo init
```

Creates:

```
knowledge/
  knowledge.md      ← current state of the product
  roadmap.md        ← intentions and priorities
  work-items/       ← one file per work item
.kaddo/
  config.yml        ← project config
```

## Project knowledge language vs CLI language

`kaddo init` asks for a **project language** (`en` or `es`). This sets the language of the
**project knowledge** only — templates, agent outputs, the context pack, roadmap, Work Items,
ADRs, capabilities and current-state. It defaults to English.

The **CLI itself is always English**: commands, flags, configuration keys, interactive prompts and
messages do not change. File names also stay stable (`business.md`, `product.md`, `codebase.md`)
regardless of language.

```yaml
project:
  language: es   # knowledge is written in Spanish; the CLI stays English
```

Every agent is instructed to write generated knowledge in the configured language (and never to
translate code, file names, CLI commands or config keys). `explain`, `context` and `understand`
all report the active project language.

## The full workflow

```bash
kaddo init          # state: new | pre-ai | legacy, team size, structure
kaddo bootstrap     # new projects: initial knowledge base (Business → Product → Tech → Delivery)
kaddo scan          # deterministic technical inventory → .kaddo/scan.json
kaddo context       # LLM context pack → .kaddo/context-pack.md
kaddo add agents    # install agent prompt packs
kaddo understand    # guided CLI → LLM handoff plan
```

Then use your LLM (Claude, ChatGPT, Cursor, Copilot, Windsurf…) with the generated
context pack and Kaddo agents to create capabilities, architecture and a roadmap. The CLI
never calls an LLM — it prepares the context; your LLM does the interpretation.

> Have a new idea outside the roadmap at any time? Capture it with the
> [`backlog-agent`](/modules/agents/) — it turns free text, bullets or notes into a Work Item
> draft or a roadmap candidate, then hands back to you to decide the next step.

Back in the CLI, turn understanding into evolving code:

```bash
kaddo create --from roadmap   # turn a roadmap candidate into a Work Item
# work-item-agent → refine it · ownership-agent → propose code: globs
kaddo owners suggest          # confirm or adjust the proposed ownership
# implementation-agent → implement
kaddo scan                    # refresh the technical inventory
kaddo guard                   # detect possible knowledge drift before committing
kaddo explain                 # summarize what Kaddo currently knows
```

After creating or refining a Work Item, use the [`ownership-agent`](/modules/agents/) to propose
precise `code:` globs. Then confirm or adjust them with `kaddo owners suggest`. This keeps
ownership human-controlled while avoiding broad guesses like `src/**`.

> **Ownership in Kaddo:** the agent proposes · the human confirms · the CLI records · Guard
> verifies.

## Which command, when?

Each command answers one question. If you are ever unsure what to do next, run
**`kaddo understand`** — it answers *"What should I do now?"* from the real state of your project.

| You want to… | Run | You get |
|---|---|---|
| Start a project | `kaddo init` | `.kaddo/config.yml` |
| Create the knowledge baseline | `kaddo bootstrap` | `knowledge/**` |
| See the tech reality | `kaddo scan` | `scan.json` · inventory |
| Package context for an LLM | `kaddo context` | `context-pack.md` |
| Know what to do next | `kaddo understand` | phase + recommendation |
| See what Kaddo knows | `kaddo explain` | project summary |
| Materialize a roadmap item | `kaddo create --from roadmap` | a Work Item |
| Connect knowledge to code | `kaddo owners suggest` | `code:` globs |
| Check for drift | `kaddo guard` | drift warnings |

`scan`, `context`, `explain` and `understand` end with a **Question answered / Suggested next**
footer, so the next step is always one glance away. The full table lives in the
[Commands overview](/commands/overview/).

See the [Workflow](/workflow/) page for the CLI vs LLM split and how Kaddo supports new,
pre-AI and legacy projects.
