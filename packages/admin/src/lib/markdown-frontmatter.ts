// WI-119 — Module knowledge docs begin with a YAML frontmatter block
// (type/scope/module_id/…). MarkdownRenderer doesn't strip it, so it renders as a
// jumbled paragraph. Split it off so the UI can show it as a tidy metadata row and
// render the body cleanly. Pure, lightweight parsing (not a full YAML parser).

export type FrontmatterSplit = { meta: Array<[string, string]>; body: string }

/**
 * Split a leading `---`…`---` YAML frontmatter block from markdown.
 * Returns the parsed key/value pairs (order preserved) and the remaining body.
 * When there is no frontmatter, meta is empty and body is the input unchanged.
 */
export function splitFrontmatter(md: string): FrontmatterSplit {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/.exec(md)
  if (!m) return { meta: [], body: md }
  const meta: Array<[string, string]> = []
  for (const line of m[1].split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    if (key) meta.push([key, value])
  }
  return { meta, body: md.slice(m[0].length) }
}
