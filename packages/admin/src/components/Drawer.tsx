import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'

// Shared accessible modal surface for Admin (MAINT-C5, INI-004).
//
// Every drawer/dialog/overlay in Admin used to hand-roll the same backdrop: a
// non-interactive <div> with an onClick that closed on outside-click. That
// pattern trips the accessibility rules SonarQube flags (S1082 mouse events
// without keyboard events, S6847 handlers on non-interactive elements) and the
// equivalent jsx-a11y rules (click-events-have-key-events,
// no-noninteractive-element-interactions). It also left focus management and
// Escape handling inconsistent across call sites.
//
// This component centralizes a correct, non-redundant dialog (S6819):
//   - role="dialog" + aria-modal + an accessible name (aria-label or
//     aria-labelledby) on the panel;
//   - a focus trap over the panel's focusable children, with focus moved in on
//     mount and restored to the previously focused element on unmount;
//   - Escape to close;
//   - outside-click to close via a real, keyboard-irrelevant <button> backdrop
//     (tabIndex=-1, out of the tab order) instead of a click-only <div>, so no
//     interaction handler ever lands on a non-interactive element.

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

type DrawerProps = {
  onClose: () => void
  children: ReactNode
  /** Accessible name. Ignored when `labelledBy` is provided. */
  label?: string
  /** id of an element inside the panel that names the dialog. */
  labelledBy?: string
  /** Vertical placement of the panel. 'start' makes the overlay scrollable. */
  align?: 'center' | 'start'
  /** Close when the backdrop (area outside the panel) is clicked. Default true. */
  closeOnBackdrop?: boolean
  /** Merged over the default overlay styles. */
  overlayStyle?: CSSProperties
  /** Merged over the default panel styles — pass the call site's own box styles here. */
  panelStyle?: CSSProperties
  panelClassName?: string
  /** Focus this element on mount instead of the first focusable child. */
  initialFocusRef?: RefObject<HTMLElement | null>
}

const overlayBase: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.4)',
  display: 'flex',
  justifyContent: 'center',
  zIndex: 1000,
  padding: 16,
}

const backdropStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
  appearance: 'none',
}

const panelBase: CSSProperties = { position: 'relative', zIndex: 1, color: 'var(--foreground)' }

export function Drawer({
  onClose,
  children,
  label,
  labelledBy,
  align = 'center',
  closeOnBackdrop = true,
  overlayStyle,
  panelStyle,
  panelClassName,
  initialFocusRef,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const panel = panelRef.current
    const previouslyFocused = document.activeElement
    const target = initialFocusRef?.current ?? panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel
    target?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key === 'Tab' && panel) {
        const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (focusables.length === 0) {
          e.preventDefault()
          panel.focus()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [onClose, initialFocusRef])

  return (
    <div
      style={{
        ...overlayBase,
        alignItems: align === 'start' ? 'flex-start' : 'center',
        ...(align === 'start' ? { overflowY: 'auto' } : null),
        ...overlayStyle,
      }}
    >
      {closeOnBackdrop && (
        <button type="button" aria-label="Close dialog" tabIndex={-1} onClick={onClose} style={backdropStyle} />
      )}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={panelClassName}
        style={{ ...panelBase, ...panelStyle }}
      >
        {children}
      </div>
    </div>
  )
}
