import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { api } from '../lib/api'
import type { AuditComparisonEntry, AuditComparisonClassification } from '../lib/api'
import { groupComparisonEntries, comparisonCounts, COMPARISON_LABELS } from '../lib/audit-presentation'

// WI-106 (INI-002, AUD-ADMIN-C5) — Audit Comparison: pick two audits (before/after) and show the engine's
// classification (new / persistent / resolved / unverifiable) with comparability warnings. Read-only.

const CLASS_COLOR: Record<AuditComparisonClassification, string> = {
  new: 'var(--danger, #c53030)', persistent: 'var(--warning, #b7791f)',
  resolved: 'var(--success, #2f855a)', unverifiable: 'var(--foreground-muted)',
}
const control = {
  padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
  background: 'var(--surface)', color: 'var(--foreground)', fontSize: 13, fontFamily: 'inherit',
} as const

function EntryRow({ entry }: { entry: AuditComparisonEntry }) {
  const f = entry.after ?? entry.before
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {f && <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4, color: '#fff', background: CLASS_COLOR[entry.classification] }}>{f.severity}</span>}
        <span style={{ fontSize: 13, fontWeight: 600 }}>{f?.title ?? entry.id}</span>
        {f?.category && <span style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>{f.category}</span>}
      </div>
      {entry.changes && entry.changes.length > 0 && (
        <div style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>Changes: {entry.changes.join(', ')}</div>
      )}
      {entry.reason && <div style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>{entry.reason}</div>}
    </div>
  )
}

export function AuditCompare() {
  const router = useRouter()
  const runs = useQuery({ queryKey: ['audits'], queryFn: () => api.listAudits() })
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')

  // Prefill the two most recent audits (list is newest last).
  useEffect(() => {
    const ids = runs.data?.map((r) => r.id) ?? []
    if (ids.length >= 2 && !before && !after) { setBefore(ids[ids.length - 2]); setAfter(ids[ids.length - 1]) }
  }, [runs.data, before, after])

  const ready = Boolean(before && after && before !== after)
  const comparison = useQuery({
    queryKey: ['audit-comparison', before, after],
    queryFn: () => api.getAuditComparison(before, after),
    enabled: ready,
    retry: false,
  })

  const counts = comparison.data ? comparisonCounts(comparison.data.entries) : null
  const groups = comparison.data ? groupComparisonEntries(comparison.data.entries) : []

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
      <button onClick={() => router.navigate({ to: '/audits' })}
        style={{ background: 'none', border: 'none', color: 'var(--foreground-muted)', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', marginBottom: 12, padding: 0 }}>← Audits</button>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>Compare audits</h1>
        <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: 0 }}>Evolution of findings between two runs. Read-only.</p>
      </header>

      {runs.data && runs.data.length < 2 ? (
        <p style={{ fontSize: 14, color: 'var(--foreground-muted)' }}>At least two audits are needed to compare.</p>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
          <label htmlFor="audit-compare-before" style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>Before</label>
          <select id="audit-compare-before" aria-label="Before audit" style={control} value={before} onChange={(e) => setBefore(e.target.value)}>
            <option value="">—</option>
            {runs.data?.map((r) => <option key={r.id} value={r.id}>{r.id} ({r.status})</option>)}
          </select>
          <label htmlFor="audit-compare-after" style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>After</label>
          <select id="audit-compare-after" aria-label="After audit" style={control} value={after} onChange={(e) => setAfter(e.target.value)}>
            <option value="">—</option>
            {runs.data?.map((r) => <option key={r.id} value={r.id}>{r.id} ({r.status})</option>)}
          </select>
          {before && after && before === after && <span style={{ fontSize: 12, color: 'var(--danger, #c53030)' }}>Pick two different audits.</span>}
        </div>
      )}

      {ready && comparison.isLoading && <p style={{ color: 'var(--foreground-muted)', fontSize: 14 }}>Comparing…</p>}
      {ready && comparison.error && (
        <p style={{ color: 'var(--danger, #c53030)', fontSize: 14 }}>Could not compare: {(comparison.error as Error).message}</p>
      )}

      {comparison.data && (
        <>
          {comparison.data.warnings.length > 0 && (
            <div style={{ padding: 12, border: '1px solid var(--warning, #b7791f)', borderRadius: 'var(--radius)', background: 'var(--warning-bg, rgba(183,121,31,0.08))', marginBottom: 16 }}>
              <strong style={{ fontSize: 13, color: 'var(--warning, #b7791f)' }}>Comparability warnings</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>
                {comparison.data.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}

          {counts && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
              {(['new', 'persistent', 'resolved', 'unverifiable'] as AuditComparisonClassification[]).map((c) => (
                <span key={c} style={{ fontSize: 13, padding: '4px 10px', border: `1px solid ${CLASS_COLOR[c]}`, borderRadius: 'var(--radius)', color: CLASS_COLOR[c] }}>
                  {COMPARISON_LABELS[c]}: <strong>{counts[c]}</strong>
                </span>
              ))}
            </div>
          )}

          {comparison.data.entries.length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)' }}>No differences between these audits.</p>
          ) : (
            groups.map((g) => (
              <section key={g.classification} style={{ marginBottom: 16 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 8px', color: CLASS_COLOR[g.classification] }}>{COMPARISON_LABELS[g.classification]} ({g.entries.length})</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {g.entries.map((e) => <EntryRow key={e.id} entry={e} />)}
                </div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  )
}
