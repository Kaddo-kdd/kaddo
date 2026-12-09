import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { RemediationRecommendation, PlanningProposalEntry } from '../lib/api'
import { MarkdownRenderer } from './MarkdownRenderer'

// WI-115 (INI-003, AUD-AI-C9) — Admin's READ-ONLY view of the consultative flow, unifying it with CLI/MCP:
// the consultative report (C6), prioritized recommendations (C7) and the Planning integration proposal (C8).
// Each section consumes the same Core builders through the admin-server; nothing is materialized or linked
// from here — the proposal only surfaces the canonical handoff a human runs elsewhere.

const SEVERITY_COLOR: Record<string, string> = {
  critical: 'var(--danger, #c53030)', high: 'var(--danger, #c53030)', medium: 'var(--warning, #b7791f)',
  low: 'var(--foreground-muted)', info: 'var(--foreground-muted)',
}
const DISPOSITION_LABEL: Record<PlanningProposalEntry['disposition'], string> = {
  'already-linked': 'Already linked',
  'link-existing': 'Link existing',
  'new-candidate': 'New candidate',
}

function Badge({ text, dashed, color }: { text: string; dashed?: boolean; color?: string }) {
  return (
    <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4, padding: '2px 7px', borderRadius: 4, border: `1px ${dashed ? 'dashed' : 'solid'} ${color ?? 'var(--border)'}`, color: color ?? 'var(--foreground-muted)' }}>{text}</span>
  )
}

/** A lazy, collapsible section: the query runs only once the user opens it (isolated discovery is not cheap). */
function Section({ title, subtitle, open, onToggle, children }: { title: string; subtitle?: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', marginTop: 16 }}>
      <button onClick={onToggle} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', padding: 14, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--foreground)' }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
        {subtitle && <span style={{ fontSize: 12, color: 'var(--foreground-muted)' }}>{subtitle}</span>}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--foreground-muted)' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && <div style={{ padding: '0 14px 14px' }}>{children}</div>}
    </section>
  )
}

function Loading() { return <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>Loading…</p> }
function LoadError({ error }: { error: unknown }) {
  return <p style={{ fontSize: 13, color: 'var(--danger, #c53030)', margin: 0 }}>Could not load: {(error as Error).message}</p>
}
function CoverageNote({ status }: { status: string }) {
  if (status === 'completed') return null
  return <p style={{ fontSize: 12, color: 'var(--warning, #b7791f)', margin: '0 0 10px' }}>⚠️ Coverage is incomplete ({status}); this is not a clean result.</p>
}

function ConsultativePanel({ auditId }: { auditId: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: ['audit-consultative', auditId], queryFn: () => api.getAuditConsultative(auditId), retry: false })
  if (isLoading) return <Loading />
  if (error) return <LoadError error={error} />
  if (!data) return null
  return (
    <div>
      <CoverageNote status={data.status} />
      <div className="markdown-body"><MarkdownRenderer content={data.report} /></div>
    </div>
  )
}

function RecommendationRow({ r }: { r: RemediationRecommendation }) {
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 12, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Badge text={r.priority} color="var(--primary, #3182ce)" />
        <Badge text={r.severity} color={SEVERITY_COLOR[r.severity]} />
        <Badge text={r.confidence} dashed={r.confidence !== 'confirmed'} />
        <Badge text={r.type} />
        <span style={{ fontWeight: 600 }}>{r.title}</span>
        <span className="font-mono" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--foreground-muted)' }}>{r.findingId}</span>
      </div>
      <div><span style={{ color: 'var(--foreground-muted)' }}>Impact: </span>{r.impact}</div>
      <div><span style={{ color: 'var(--foreground-muted)' }}>Risk of not acting: </span>{r.riskOfNotActing}</div>
      <div><span style={{ color: 'var(--foreground-muted)' }}>Effort: </span>{r.effort}</div>
      <div><span style={{ color: 'var(--foreground-muted)' }}>Evidence: </span>{r.evidence} <span style={{ color: 'var(--foreground-muted)' }}>· Provenance: </span>{r.provenance}</div>
    </div>
  )
}

function RecommendationsPanel({ auditId }: { auditId: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: ['audit-recommendations', auditId], queryFn: () => api.getAuditRecommendations(auditId), retry: false })
  if (isLoading) return <Loading />
  if (error) return <LoadError error={error} />
  if (!data) return null
  if (data.recommendations.length === 0) return <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>No findings to turn into recommendations.</p>
  return (
    <div>
      <CoverageNote status={data.status} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.recommendations.map((r) => <RecommendationRow key={r.findingId} r={r} />)}
      </div>
    </div>
  )
}

function ProposalRow({ e }: { e: PlanningProposalEntry }) {
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 12, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Badge text={e.priority} color="var(--primary, #3182ce)" />
        <Badge text={DISPOSITION_LABEL[e.disposition]} />
        <Badge text={e.type} />
        <span style={{ fontWeight: 600 }}>{e.title}</span>
        <span className="font-mono" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--foreground-muted)' }}>{e.findingId}</span>
      </div>
      {e.candidate && (
        <div><span style={{ color: 'var(--foreground-muted)' }}>Proposed candidate: </span>{e.candidate.type} · {e.candidate.expectedValue}</div>
      )}
      <div><span style={{ color: 'var(--foreground-muted)' }}>Target: </span>Initiative {e.targetInitiative ?? '— unassigned'} · Epic {e.targetEpic ?? '— unassigned'}</div>
      {e.handoff.length > 0 && (
        <div>
          <span style={{ color: 'var(--foreground-muted)' }}>Handoff (run manually): </span>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {e.handoff.map((h, i) => <li key={i} className="font-mono" style={{ fontSize: 12 }}>{h}</li>)}
          </ul>
        </div>
      )}
    </div>
  )
}

function ProposalPanel({ auditId }: { auditId: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: ['audit-proposal', auditId], queryFn: () => api.getAuditProposal(auditId), retry: false })
  if (isLoading) return <Loading />
  if (error) return <LoadError error={error} />
  if (!data) return null
  return (
    <div>
      <CoverageNote status={data.status} />
      <p style={{ fontSize: 12, color: 'var(--foreground-muted)', margin: '0 0 10px' }}>Proposal only — no Planning artifact is created or modified from Admin. Materialize via the handoff below.</p>
      {data.entries.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>No recommendations to turn into Planning proposals.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.entries.map((e) => <ProposalRow key={e.findingId} e={e} />)}
        </div>
      )}
    </div>
  )
}

/** Unified read-only consultative assessment for an audit run (C6 + C7 + C8). */
export function AuditConsultative({ auditId }: { auditId: string }) {
  const [open, setOpen] = useState<'report' | 'recommendations' | 'proposal' | null>(null)
  const toggle = (k: 'report' | 'recommendations' | 'proposal') => setOpen((cur) => (cur === k ? null : k))
  return (
    <div style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px' }}>Consultative assessment</h2>
      <p style={{ fontSize: 12, color: 'var(--foreground-muted)', margin: '0 0 4px' }}>Read-only. The same analysis as <span className="font-mono">kaddo audit report --consultative / recommend / propose</span> and the matching MCP tools.</p>
      <Section title="Consultative report" subtitle="per-dimension assessment (C6)" open={open === 'report'} onToggle={() => toggle('report')}>
        {open === 'report' && <ConsultativePanel auditId={auditId} />}
      </Section>
      <Section title="Remediation recommendations" subtitle="prioritized, evidence-based (C7)" open={open === 'recommendations'} onToggle={() => toggle('recommendations')}>
        {open === 'recommendations' && <RecommendationsPanel auditId={auditId} />}
      </Section>
      <Section title="Planning integration proposal" subtitle="reviewable candidates + handoff (C8)" open={open === 'proposal'} onToggle={() => toggle('proposal')}>
        {open === 'proposal' && <ProposalPanel auditId={auditId} />}
      </Section>
    </div>
  )
}
