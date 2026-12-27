// Single source of truth for the provider-agnostic AI onboarding prompt (WI-122).
//
// The landing page (index.mdx → OnboardingPrompt.astro) imports the prompt for the active language
// directly, so the "Copy prompt" button always copies exactly the text shown — no duplication. The
// EN/ES Getting Started pages embed the matching language verbatim; apps/docs/tests/onboarding-prompt.test.ts
// asserts they do not drift from this source. Bump ONBOARDING_PROMPT_VERSION whenever a prompt changes.

export const ONBOARDING_PROMPT_VERSION = '3.0.0'

/** English prompt (default). */
export const ONBOARDING_PROMPT =
  'Set up Kaddo in this project and configure its MCP server in your current AI client.'

/** Spanish prompt — shown on the /es/ pages. */
export const ONBOARDING_PROMPT_ES =
  'Configura Kaddo en este proyecto y su servidor MCP en tu cliente de IA actual.'

/** Returns the onboarding prompt for the active language. */
export function getOnboardingPrompt(isEs: boolean): string {
  return isEs ? ONBOARDING_PROMPT_ES : ONBOARDING_PROMPT
}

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
