import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])'

// Slide-in panel used for the shop menu, shop filters and admin navigation.
// Locks page scroll, closes on Escape or a tap outside, keeps keyboard focus inside
// while open and hands it back to whatever opened it.
export default function Drawer({ title, side = 'left', onClose, footer, className = '', children }) {
  const panelRef = useRef(null)

  useEffect(() => {
    const opener = document.activeElement
    const panel = panelRef.current
    document.body.style.overflow = 'hidden'
    panel?.querySelector(FOCUSABLE)?.focus()

    function onKey(e) {
      if (e.key === 'Escape') return onClose()
      if (e.key !== 'Tab' || !panel) return
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [onClose])

  return (
    <div className={`fixed inset-0 z-50 ${className}`}>
      <div className="absolute inset-0 bg-black/30 motion-safe:animate-[drawer-fade_200ms_ease-out]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`absolute inset-y-0 flex w-80 max-w-[88vw] flex-col bg-surface shadow-xl ${
          side === 'left' ? 'left-0 motion-safe:animate-[drawer-in-left_220ms_ease-out]' : 'right-0 motion-safe:animate-[drawer-in-right_220ms_ease-out]'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
          <span className="font-semibold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
            className="flex size-10 items-center justify-center rounded-lg hover:bg-surface-muted"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  )
}
