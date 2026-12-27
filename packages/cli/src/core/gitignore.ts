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

  // Drop any previous managed block (between markers) so we can re-add a fresh one.
  let body = existing
  const beginIdx = body.indexOf(KADDO_MANAGED_BEGIN)
  if (beginIdx !== -1) {
    const endIdx = body.indexOf(KADDO_MANAGED_END, beginIdx)
    if (endIdx !== -1) {
      body = body.slice(0, beginIdx) + body.slice(endIdx + KADDO_MANAGED_END.length)
    }
  }

  // Migration: remove a standalone wholesale `.kaddo` / `.kaddo/` ignore line. Left in place it
  // would exclude the whole directory, so the allowlist negations (`!.kaddo/config.yml`, …) could
  // never re-include the durable config. Does not touch `.kaddo/*` or `!.kaddo/...` lines.
  body = body
    .split('\n')
    .filter((line) => !/^\s*\.kaddo\/?\s*$/.test(line))
    .join('\n')

  const trimmed = body.replace(/\s*$/, '')
  if (trimmed.length === 0) return `${block}\n`
  return `${trimmed}\n\n${block}\n`
}
