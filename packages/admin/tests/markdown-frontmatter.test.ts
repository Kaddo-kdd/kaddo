import { describe, expect, it } from 'vitest'
import { splitFrontmatter } from '../src/lib/markdown-frontmatter'

// WI-119 — module docs begin with a YAML frontmatter block that must be split off so it
// renders as a tidy metadata row instead of a jumbled paragraph.

describe('splitFrontmatter (WI-119)', () => {
  it('splits a leading frontmatter block into ordered key/value pairs and a clean body', () => {
    const md = [
      '---',
      'type: module-context',
      'scope: module',
      'module_id: oferti_scraping',
      'parent_system: oferti',
      'refined_by: module-context-agent',
      '---',
      '# Module Context',
      '',
      'Module identity…',
    ].join('\n')
    const { meta, body } = splitFrontmatter(md)
    expect(meta).toEqual([
      ['type', 'module-context'],
      ['scope', 'module'],
      ['module_id', 'oferti_scraping'],
      ['parent_system', 'oferti'],
      ['refined_by', 'module-context-agent'],
    ])
    expect(body.startsWith('# Module Context')).toBe(true)
    expect(body).not.toContain('type: module-context')
  })

  it('returns the content unchanged when there is no frontmatter', () => {
    const md = '# Just a heading\n\nSome body.'
    expect(splitFrontmatter(md)).toEqual({ meta: [], body: md })
  })

  it('tolerates a leading BOM and CRLF line endings', () => {
    const md = '\uFEFF---\r\ntype: codebase\r\nmodule_id: m\r\n---\r\n# Codebase\r\n'
    const { meta, body } = splitFrontmatter(md)
    expect(meta).toEqual([['type', 'codebase'], ['module_id', 'm']])
    expect(body.startsWith('# Codebase')).toBe(true)
  })

  it('ignores frontmatter lines without a colon and trims whitespace', () => {
    const md = '---\n  type:  module-context  \nnot-a-pair\nscope: module\n---\nbody'
    const { meta, body } = splitFrontmatter(md)
    expect(meta).toEqual([['type', 'module-context'], ['scope', 'module']])
    expect(body).toBe('body')
  })
})
