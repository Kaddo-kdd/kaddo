import { useRef, type ReactNode } from 'react'
import { Drawer } from './Drawer'

type Props = {
  title: string
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/** A focus-trapping modal used for unsaved-changes, write-conflict and lifecycle-transition prompts. */
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Cancel', tone = 'primary', onConfirm, onCancel }: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null)
  const confirmColor = tone === 'danger' ? 'var(--danger)' : 'var(--primary)'

  return (
    <Drawer
      label={title}
      onClose={onCancel}
      initialFocusRef={confirmRef}
      panelStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)', padding: 24, maxWidth: 440, width: '100%' }}
    >
      <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 10px', color: 'var(--foreground)' }}>{title}</h3>
      <div style={{ fontSize: 14, color: 'var(--foreground-muted)', lineHeight: 1.5, marginBottom: 20 }}>{children}</div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button onClick={onCancel} style={{ padding: '8px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', color: 'var(--foreground)', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>{cancelLabel}</button>
        <button ref={confirmRef} onClick={onConfirm} style={{ padding: '8px 16px', border: `1px solid ${confirmColor}`, borderRadius: 'var(--radius)', background: confirmColor, color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>{confirmLabel}</button>
      </div>
    </Drawer>
  )
}
