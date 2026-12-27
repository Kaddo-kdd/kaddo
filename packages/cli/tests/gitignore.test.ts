import { describe, it, expect } from 'vitest'
import {
  mergeKaddoGitignore,
  buildKaddoGitignoreBlock,
  KADDO_MANAGED_BEGIN,
  KADDO_MANAGED_END,
  KADDO_VERSIONED_CONFIG,
} from '../src/core/gitignore.js'

describe('mergeKaddoGitignore — WI-120 allowlist convention', () => {
  it('creates the managed block from empty content, ignoring .kaddo/* but allowlisting durable config', () => {
    const out = mergeKaddoGitignore('')
    expect(out).toContain(KADDO_MANAGED_BEGIN)
    expect(out).toContain(KADDO_MANAGED_END)
    expect(out).toContain('.kaddo/*')
    for (const f of KADDO_VERSIONED_CONFIG) {
      expect(out).toContain(`!.kaddo/${f}`)
    }
    // The allowlist negations must come after the broad ignore so git re-includes them.
    expect(out.indexOf('.kaddo/*')).toBeLessThan(out.indexOf('!.kaddo/config.yml'))
  })

  it('is idempotent: applying twice yields the same result', () => {
    const once = mergeKaddoGitignore('')
    const twice = mergeKaddoGitignore(once)
    expect(twice).toEqual(once)

    const withPrior = mergeKaddoGitignore('node_modules/\ndist/\n')
    expect(mergeKaddoGitignore(withPrior)).toEqual(withPrior)
  })

  it('preserves unrelated prior content and appends the block after it', () => {
    const prior = 'node_modules/\ndist/\n*.log\n'
    const out = mergeKaddoGitignore(prior)
    expect(out.startsWith('node_modules/\ndist/\n*.log')).toBe(true)
    expect(out).toContain('node_modules/')
    expect(out).toContain('dist/')
    expect(out.indexOf('node_modules/')).toBeLessThan(out.indexOf(KADDO_MANAGED_BEGIN))
    // Exactly one managed block.
    expect(out.split(KADDO_MANAGED_BEGIN).length - 1).toBe(1)
  })

  it('replaces an existing (stale) managed block in place without duplicating or losing other lines', () => {
    const stale = [
      'node_modules/',
      '',
      KADDO_MANAGED_BEGIN,
      '.kaddo/',
      KADDO_MANAGED_END,
      '',
      'custom-tail/',
      '',
    ].join('\n')
    const out = mergeKaddoGitignore(stale)
    // Old wholesale ignore is gone, replaced by the allowlist block.
    expect(out).toContain('.kaddo/*')
    expect(out).toContain('!.kaddo/modules.yml')
    // Surrounding content preserved.
    expect(out).toContain('node_modules/')
    expect(out).toContain('custom-tail/')
    // Still exactly one managed block.
    expect(out.split(KADDO_MANAGED_BEGIN).length - 1).toBe(1)
    expect(out.split(KADDO_MANAGED_END).length - 1).toBe(1)
  })

  it('buildKaddoGitignoreBlock lists every versioned config file as a negation', () => {
    const block = buildKaddoGitignoreBlock()
    const lines = block.split('\n')
    expect(lines[0]).toBe(KADDO_MANAGED_BEGIN)
    expect(lines[1]).toBe('.kaddo/*')
    expect(lines[lines.length - 1]).toBe(KADDO_MANAGED_END)
    for (const f of KADDO_VERSIONED_CONFIG) {
      expect(lines).toContain(`!.kaddo/${f}`)
    }
  })
})
