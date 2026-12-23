import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

// Pop-up for Admin forms. Render it only while it should be open.
// It is a real <dialog>, so the browser keeps the keyboard inside it and Escape closes it.
// Put `data-autofocus` on the field that should be ready to type in.
//   busy: true while saving, so it can't be closed halfway
export default function Modal({ title, onClose, busy = false, wide = false, children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    const page = document.documentElement
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()
    page.classList.add('max-lg:overflow-hidden') // phones: the page behind stays still
    return () => {
      dialog.close()
      page.classList.remove('max-lg:overflow-hidden')
      opener?.focus?.()
    }
  }, [])

  const close = () => !busy && onClose()

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      // Only a press on the dark area itself; dragging out of a text box doesn't close it.
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      className={`theme-admin m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-surface p-0 text-ink shadow-xl backdrop:bg-black/40 ${
        wide ? 'max-w-2xl' : 'max-w-md'
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
            className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink disabled:opacity-40"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
