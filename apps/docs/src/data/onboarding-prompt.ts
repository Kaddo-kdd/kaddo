// Single source of truth for the provider-agnostic AI onboarding prompt (WI-122).
//
// The landing page (index.mdx → OnboardingPrompt.astro) imports ONBOARDING_PROMPT directly, so the
// "Copy prompt" button always copies exactly this text — no duplication. The EN/ES Getting Started
// pages embed the same text verbatim; apps/docs/tests/onboarding-prompt.test.ts asserts they do not
// drift from this source. Bump ONBOARDING_PROMPT_VERSION whenever the prompt text changes.

export const ONBOARDING_PROMPT_VERSION = '1.0.0'

export const ONBOARDING_PROMPT = `You are helping me set up Kaddo (Knowledge Driven Development) in THIS project and connect it to your MCP client. Work only in the current project directory. Do not modify, refactor or delete any source code, do not run destructive commands, and do not create commits or push changes. If you cannot complete a step, stop and report it — never assume success.

Follow these steps in order:

1. Inspect the project: detect the OS, the package manager, and whether a .kaddo/ directory with config.yml already exists. Report the project root (absolute path).
2. Check prerequisites: Node.js >= 22.5.0 must be available. If it is older or missing, stop and tell me how to upgrade.
3. Initialize Kaddo only if it is NOT already initialized: run \`npx @kaddo/cli init\`. If .kaddo/config.yml already exists, skip init and keep the existing configuration.
4. Prepare context: run \`kaddo scan\` and \`kaddo context\` to produce the technical inventory and the LLM context pack.
5. Install the recommended assets: run \`kaddo add agents\` and \`kaddo add skills\`.
6. Configure the Kaddo MCP server in YOUR active client, using the client's own MCP configuration format. Register a server named "kaddo" that runs \`npx -y @kaddo/mcp\`, with the working directory (cwd) or KADDO_PROJECT_DIR set to the SAME project root detected in step 1. If the client already has an MCP configuration, preserve every existing server and only add "kaddo" — never overwrite the file. If you do not know this client's MCP config format, say so and give me the generic command/args/cwd block to add manually.
7. Verify the connection: if your client can list or call MCP tools, confirm that the "kaddo" server is connected and that a read-only tool such as kaddo_project_status responds. If verification is not possible in this client, report "manual verification required" — do not claim success.
8. Report: summarize what you did, whether MCP verification succeeded, failed or needs manual steps, and the single recommended next step (usually \`kaddo understand\`).`

/**
 * The exact text placed on the clipboard by the "Copy prompt" button.
 *
 * Kept as a pure function so it can be unit-tested without a DOM: it returns the complete,
 * trimmed prompt and never injects repository names, paths or any other context-specific data
 * (WI-122 AC-02, AC-12).
 */
export function buildCopyPayload(prompt: string = ONBOARDING_PROMPT): string {
  return prompt.trim()
}
