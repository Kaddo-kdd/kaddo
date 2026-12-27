// kaddo doctor — extensible convention checks with idempotent fixes (WI-121).
//
// Each check knows how to DETECT whether the project matches a convention the
// installed CLI expects, and how to FIX it idempotently. New convention
// migrations are added by appending a DoctorCheck to DOCTOR_CHECKS — the command
// layer (commands/doctor.ts) stays unchanged.

import { exists, join, readFile, writeFile } from '../utils/fs.js'
import { mergeKaddoGitignore, KADDO_VERSIONED_CONFIG } from './gitignore.js'

export type DoctorStatus = 'ok' | 'needs-fix'

export interface DoctorFinding {
  status: DoctorStatus
  /** Human-readable explanation of the current state. */
  detail: string
}

export interface DoctorFixResult {
  changed: boolean
  detail: string
}

export interface DoctorCheck {
  id: string
  title: string
  /** Read-only: inspect the project and report whether it matches the convention. */
  detect(dir: string): DoctorFinding
  /** Apply the convention idempotently. Only called when detect() returned needs-fix. */
  fix(dir: string): DoctorFixResult
}

/** Per-check outcome after a doctor run. `fix` is present only when --fix was requested. */
export interface DoctorCheckResult {
  id: string
  title: string
  finding: DoctorFinding
  fix?: DoctorFixResult
}

export interface DoctorRunResult {
  results: DoctorCheckResult[]
  /** True when, after any requested fixes, no check remains in needs-fix. */
  healthy: boolean
}

/** Check: the project .gitignore matches the WI-120 allowlist convention. */
const gitignoreConventionCheck: DoctorCheck = {
  id: 'gitignore-convention',
  title: '.gitignore versions durable .kaddo config and ignores derived state',
  detect(dir: string): DoctorFinding {
    const gitignorePath = join(dir, '.gitignore')
    const current = exists(gitignorePath) ? readFile(gitignorePath) : ''
    const desired = mergeKaddoGitignore(current)
    if (desired === current) {
      return { status: 'ok', detail: 'Managed Kaddo block is present and up to date.' }
    }
    const versioned = KADDO_VERSIONED_CONFIG.map((f) => `.kaddo/${f}`).join(', ')
    return {
      status: 'needs-fix',
      detail: current.includes('.kaddo')
        ? `.gitignore does not match the allowlist convention. Fix will version ${versioned} and keep derived state ignored.`
        : `.gitignore has no managed Kaddo block. Fix will add one that versions ${versioned}.`,
    }
  },
  fix(dir: string): DoctorFixResult {
    const gitignorePath = join(dir, '.gitignore')
    const current = exists(gitignorePath) ? readFile(gitignorePath) : ''
    const desired = mergeKaddoGitignore(current)
    if (desired === current) return { changed: false, detail: 'Already up to date.' }
    writeFile(gitignorePath, desired)
    const versioned = KADDO_VERSIONED_CONFIG.map((f) => `.kaddo/${f}`).join(', ')
    return {
      changed: true,
      detail: `Wrote managed .gitignore block. Now versionable (run git add): ${versioned}.`,
    }
  },
}

/** The registry of convention checks. Append new migrations here. */
export const DOCTOR_CHECKS: DoctorCheck[] = [gitignoreConventionCheck]

/**
 * Run every check. When opts.fix is true, apply the fix of each check that detects needs-fix
 * and re-detect to report the post-fix state. Pure w.r.t. the registry; only touches files
 * through the checks themselves.
 */
export function runDoctorChecks(dir: string, opts: { fix?: boolean } = {}): DoctorRunResult {
  const results: DoctorCheckResult[] = []
  for (const check of DOCTOR_CHECKS) {
    const finding = check.detect(dir)
    if (opts.fix && finding.status === 'needs-fix') {
      const fix = check.fix(dir)
      results.push({ id: check.id, title: check.title, finding: check.detect(dir), fix })
    } else {
      results.push({ id: check.id, title: check.title, finding })
    }
  }
  const healthy = results.every((r) => r.finding.status === 'ok')
  return { results, healthy }
}
