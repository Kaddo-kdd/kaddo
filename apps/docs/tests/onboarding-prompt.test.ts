import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  ONBOARDING_PROMPT,
  ONBOARDING_PROMPT_ES,
  ONBOARDING_PROMPT_VERSION,
  getOnboardingPrompt,
  buildCopyPayload,
} from '../src/data/onboarding-prompt'

// apps/docs/tests → apps/docs
const docsRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string) => readFileSync(join(docsRoot, rel), 'utf8').replace(/\r\n/g, '\n')

describe('onboarding prompt — single source of truth (WI-122)', () => {
  it('exposes a semver version', () => {
    expect(ONBOARDING_PROMPT_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('buildCopyPayload returns the complete prompt, trimmed, with no injected data (AC-02, AC-12)', () => {
    const payload = buildCopyPayload()
    // The clipboard payload IS the canonical prompt — nothing added, nothing removed.
    expect(payload).toBe(ONBOARDING_PROMPT.trim())
    // No placeholders that would imply we injected repo names or paths.
    expect(payload).not.toMatch(/\$\{|<REPO|<PATH|julian|renaware/i)
  })

  it('each prompt names the two essentials: set up Kaddo and its MCP server (AC-04, AC-05)', () => {
    for (const p of [ONBOARDING_PROMPT, ONBOARDING_PROMPT_ES]) {
      expect(p).toMatch(/\bKaddo\b/)
      expect(p).toMatch(/\bMCP\b/i)
      // Deliberately minimal: a single sentence the agent expands using Kaddo's own docs/tools.
      expect(p.split('\n').length).toBe(1)
    }
    // getOnboardingPrompt selects the right language.
    expect(getOnboardingPrompt(false)).toBe(ONBOARDING_PROMPT)
    expect(getOnboardingPrompt(true)).toBe(ONBOARDING_PROMPT_ES)
  })

  it('EN and ES Getting Started embed the matching-language prompt — no drift (AC-10)', () => {
    const en = read('src/content/docs/getting-started.md')
    const es = read('src/content/docs/es/getting-started.md')
    expect(en).toContain(ONBOARDING_PROMPT.trim())
    expect(es).toContain(ONBOARDING_PROMPT_ES.trim())
    // AC-10: equivalent guidance — both expose the AI-assisted section and MCP verification.
    expect(en).toMatch(/##\s*AI-assisted setup/)
    expect(es).toMatch(/##\s*Setup asistido por IA/)
    expect(en).toMatch(/MCP configuration and verification/i)
    expect(es).toMatch(/Configuración y verificación de MCP/i)
  })

  it('both landings use the shared source via the OnboardingPrompt component (AC-01)', () => {
    expect(read('src/content/docs/index.mdx')).toContain('OnboardingPrompt')
    expect(read('src/content/docs/es/index.mdx')).toContain('OnboardingPrompt')
    const component = read('src/components/OnboardingPrompt.astro')
    expect(component).toContain("from '../data/onboarding-prompt'")
    expect(component).toContain('getOnboardingPrompt')
    // Two first-class paths are present.
    expect(component).toMatch(/Start with AI|Empieza con IA/)
    expect(component).toMatch(/data-analytics-event="ai_prompt_copy"/)
    expect(component).toMatch(/data-analytics-event="cli_onboarding_copy"/)
  })
})
