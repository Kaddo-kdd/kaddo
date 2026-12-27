import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  ONBOARDING_PROMPT,
  ONBOARDING_PROMPT_VERSION,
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

  it('instructs the agent through every required onboarding step (AC-03..AC-08)', () => {
    const p = ONBOARDING_PROMPT
    expect(p).toMatch(/inspect the project/i) // AC-04 detect state
    expect(p).toMatch(/already exists/i) // AC-03 avoid re-init
    expect(p).toMatch(/Node\.js >= 22\.5\.0/) // prerequisites
    expect(p).toMatch(/npx @kaddo\/cli init/) // init
    expect(p).toMatch(/kaddo scan/)
    expect(p).toMatch(/kaddo context/)
    expect(p).toMatch(/kaddo add agents/)
    expect(p).toMatch(/kaddo add skills/)
    expect(p).toMatch(/@kaddo\/mcp/) // AC-05 configure MCP
    expect(p).toMatch(/same project root/i) // AC-06 same root
    expect(p).toMatch(/preserve every existing server/i) // AC-07 preserve config
    expect(p).toMatch(/kaddo_project_status/) // AC-08 verify
    expect(p).toMatch(/manual verification required/i) // AC-08 honest outcome
  })

  it('forbids source-code changes, destructive commands and commits (AC-09)', () => {
    expect(ONBOARDING_PROMPT).toMatch(
      /Do not modify, refactor or delete any source code[\s\S]*do not create commits/i,
    )
  })

  it('EN and ES Getting Started embed the exact prompt — no drift (AC-10)', () => {
    const en = read('src/content/docs/getting-started.md')
    const es = read('src/content/docs/es/getting-started.md')
    const canonical = ONBOARDING_PROMPT.trim()
    expect(en).toContain(canonical)
    expect(es).toContain(canonical)
    // AC-10: equivalent guidance — both expose the AI-assisted section and MCP verification.
    expect(en).toMatch(/##\s*AI-assisted setup/)
    expect(es).toMatch(/##\s*Setup asistido por IA/)
    expect(en).toMatch(/MCP configuration and verification/i)
    expect(es).toMatch(/Configuración y verificación de MCP/i)
  })

  it('the landing uses the shared source via the OnboardingPrompt component (AC-01)', () => {
    const landing = read('src/content/docs/index.mdx')
    expect(landing).toContain('OnboardingPrompt')
    const component = read('src/components/OnboardingPrompt.astro')
    expect(component).toContain("from '../data/onboarding-prompt'")
    expect(component).toContain('ONBOARDING_PROMPT')
    // Two first-class paths are present.
    expect(component).toMatch(/Start with AI|Empieza con IA/)
    expect(component).toMatch(/data-analytics-event="ai_prompt_copy"/)
    expect(component).toMatch(/data-analytics-event="cli_onboarding_copy"/)
  })
})
