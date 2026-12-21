import { useState } from 'react'
import { useParams, useRouter } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { ModuleDoc } from '../lib/api'
import { ModuleBadge } from '../components/ModuleBadge'
import { MarkdownRenderer } from '../components/MarkdownRenderer'
import { splitFrontmatter } from '../lib/markdown-frontmatter'

// WI-118 — Module detail view: context & architecture. Read-only; shows the module's structured
// fields plus its knowledge docs (module-context expanded, current-state/codebase collapsible).

function Meta({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4, color: 'var(--foreground-muted)' }}>{label}</span>
      <span style={{ fontSize: 14 }}>{value}</span>
    </div>
  )
}

function Chips({ items }: { items: string[] }) {
  if (items.length === 0) return <span style={{ fontSize: 13, color: 'var(--foreground-muted)' }}>—</span>
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {items.map((it) => (
        <span key={it} className="font-mono" style={{ fontSize: 12, padding: '2px 8px', borderRadius: 999, border: '1px solid var(--border)', color: 'var(--foreground-muted)' }}>{it}</span>
      ))}
    </div>
  )
}

function Frontmatter({ meta }: { meta: Array<[string, string]> }) {
  if (meta.length === 0) return null
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
      {meta.map(([k, v]) => (
        <span key={k} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
          <span style={{ color: 'var(--foreground-muted)' }}>{k.replace(/_/g, ' ')}: </span>
          <span className="font-mono">{v}</span>
        </span>
      ))}
    </div>
  )
}

function DocSection({ title, doc, defaultOpen }: { title: string; doc: ModuleDoc; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen)
  const parsed = doc.content ? splitFrontmatter(doc.content) : null
  return (
    <section style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', marginBottom: 12 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', padding: 12, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--foreground)' }}
      >
        <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
        <span className="font-mono" style={{ fontSize: 11, color: 'var(--foreground-muted)' }}>{doc.path}</span>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--foreground-muted)' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ padding: '0 16px 16px' }}>
          {parsed
            ? <><Frontmatter meta={parsed.meta} /><MarkdownRenderer content={parsed.body} /></>
            : <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>Not available — this document has not been generated for the module yet.</p>}
        </div>
      )}
    </section>
  )
}

export function ModuleDetail() {
  const { id } = useParams({ from: '/modules/$id' })
  const router = useRouter()

  const { data, isLoading, error } = useQuery({
    queryKey: ['module', id],
    queryFn: () => api.getModule(id),
    retry: false,
  })

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
      <button
        onClick={() => router.navigate({ to: '/overview' })}
        style={{ background: 'none', border: 'none', color: 'var(--foreground-muted)', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', marginBottom: 12, padding: 0 }}
      >← Overview</button>

      {isLoading && <p style={{ color: 'var(--foreground-muted)', fontSize: 14 }}>Loading module…</p>}

      {error && (
        <div style={{ padding: 16, border: '1px solid var(--danger, #c53030)', borderRadius: 'var(--radius)', background: 'var(--danger-bg, rgba(197,48,48,0.08))', color: 'var(--danger, #c53030)', fontSize: 14 }}>
          Could not load module {id}: {(error as Error).message}
        </div>
      )}

      {data && (
        <>
          <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <h1 className="font-mono" style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{data.name ?? data.id}</h1>
            <ModuleBadge role={data.role} available={data.available} />
          </header>

          {data.warnings.length > 0 && (
            <div style={{ marginBottom: 16, padding: 12, border: '1px solid var(--warning, #b7791f)', borderRadius: 'var(--radius)', background: 'color-mix(in srgb, var(--warning, #b7791f) 10%, transparent)' }}>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                {data.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, padding: 16, border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', marginBottom: 16 }}>
            <Meta label="Repo path" value={<span className="font-mono">{data.repoPath}</span>} />
            <Meta label="Main technology" value={data.mainTechnology ?? '—'} />
            <Meta label="Status" value={data.status} />
            <Meta label="Capabilities" value={<Chips items={data.capabilities} />} />
            <Meta label="Code" value={<Chips items={data.code} />} />
            <Meta label="Artifacts" value={<Chips items={data.artifacts} />} />
          </div>

          <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 10px' }}>Context &amp; architecture</h2>
          <DocSection title="Module context" doc={data.context.moduleContext} defaultOpen />
          <DocSection title="Current state" doc={data.context.currentState} />
          <DocSection title="Codebase" doc={data.context.codebase} />
        </>
      )}
    </div>
  )
}
