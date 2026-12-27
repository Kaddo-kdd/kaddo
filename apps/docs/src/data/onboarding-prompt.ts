// Single source of truth for the provider-agnostic AI onboarding prompt (WI-122).
//
// The landing page (index.mdx → OnboardingPrompt.astro) imports ONBOARDING_PROMPT directly, so the
// "Copy prompt" button always copies exactly this text — no duplication. The EN/ES Getting Started
// pages embed the same text verbatim; apps/docs/tests/onboarding-prompt.test.ts asserts they do not
// drift from this source. Bump ONBOARDING_PROMPT_VERSION whenever the prompt text changes.

export const ONBOARDING_PROMPT_VERSION = '2.0.0'

export const ONBOARDING_PROMPT =
  'Set up Kaddo in this project and configure its MCP server in your current AI client.'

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
