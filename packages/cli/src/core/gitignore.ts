// Kaddo .gitignore convention (WI-120).
//
// Historically `kaddo init` left the `.gitignore` untouched and projects ignored
// `.kaddo/` wholesale, which meant durable config (`config.yml`, `modules.yml`, …)
// was never versioned and every fresh clone had to re-run `kaddo init`.
//
// This module builds a *managed block* that uses an allowlist pattern: ignore all
// of `.kaddo/`, then un-ignore the durable config files by name. Any new derived or
// runtime artifact under `.kaddo/` stays ignored by default; only the known config
// files are versioned.

export const KADDO_MANAGED_BEGIN =
  '# --- kaddo (managed) : ignore derived/runtime state, version durable config ---'
export const KADDO_MANAGED_END = '# --- end kaddo ---'

/**
 * Durable, shareable config files under `.kaddo/` that should be versioned.
 * Everything else under `.kaddo/` is derived/runtime/local and stays ignored.
 */
export const KADDO_VERSIONED_CONFIG = [
  'config.yml',
  'modules.yml',
  'git.yml',
  'external.yml',
] as const

/** Build the managed `.gitignore` block (allowlist pattern), without a trailing newline. */
export function buildKaddoGitignoreBlock(): string {
  return [
    KADDO_MANAGED_BEGIN,
    '.kaddo/*',
    ...KADDO_VERSIONED_CONFIG.map((f) => `!.kaddo/${f}`),
    KADDO_MANAGED_END,
  ].join('\n')
}

/**
 * Merge the Kaddo managed block into existing `.gitignore` content, idempotently.
 *
 * - If a managed block (between markers) already exists, its content is replaced in
 *   place and everything else is preserved.
 * - Otherwise the block is appended, separated from prior content by a blank line.
 * - Re-applying the result yields the exact same string (idempotent).
 */
export function mergeKaddoGitignore(existing: string): string {
  const block = buildKaddoGitignoreBlock()

  const beginIdx = existing.indexOf(KADDO_MANAGED_BEGIN)
  if (beginIdx !== -1) {
    const endIdx = existing.indexOf(KADDO_MANAGED_END, beginIdx)
    if (endIdx !== -1) {
      const before = existing.slice(0, beginIdx)
      const after = existing.slice(endIdx + KADDO_MANAGED_END.length)
      return `${before}${block}${after}`
    }
    // Begin marker without an end marker: fall through and append a fresh block.
  }

  const trimmed = existing.replace(/\s*$/, '')
  if (trimmed.length === 0) return `${block}\n`
  return `${trimmed}\n\n${block}\n`
}
