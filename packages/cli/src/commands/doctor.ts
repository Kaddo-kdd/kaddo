import { cwd } from '../utils/fs.js'
import { intro, outro, log } from '../utils/ui.js'
import { requireConfig } from '../core/config.js'
import { runDoctorChecks, type DoctorRunResult } from '../core/doctor.js'

export type DoctorOpts = { fix?: boolean; json?: boolean }

/**
 * `kaddo doctor [--fix] [--json]` — run convention checks (WI-121).
 *
 * Without --fix it is read-only and exits non-zero if any check needs a fix (CI-friendly).
 * With --fix it applies idempotent fixes and exits zero when everything is healthy afterwards.
 */
export function runDoctor(opts: DoctorOpts = {}): void {
  const dir = cwd()
  requireConfig(dir)

  const result: DoctorRunResult = runDoctorChecks(dir, { fix: opts.fix })

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2))
    process.exitCode = result.healthy ? 0 : 1
    return
  }

  intro('kaddo doctor')
  for (const r of result.results) {
    if (r.finding.status === 'ok') {
      log.success(`${r.title}: ${r.finding.detail}`)
    } else {
      log.warn(`${r.title}: ${r.finding.detail}`)
    }
    if (r.fix) {
      if (r.fix.changed) log.info(`  fixed — ${r.fix.detail}`)
      else log.info(`  no change — ${r.fix.detail}`)
    }
  }

  if (result.healthy) {
    outro('All convention checks pass.')
  } else if (opts.fix) {
    log.error('Some checks still need attention after fixing.')
    outro('Review the findings above.')
  } else {
    log.info('Run `kaddo doctor --fix` to apply the fixes above.')
    outro('Convention drift detected.')
  }

  process.exitCode = result.healthy ? 0 : 1
}
