import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pageList } from '@/utils/catalogue'

// `compact`: phones get just the arrows, with no page numbers.
export default function Pagination({ page, pageCount, onChange, compact = false }) {
  if (pageCount <= 1) return null

  const number = compact ? 'max-sm:hidden' : ''
  const base = 'flex h-10 min-w-10 items-center justify-center rounded-lg px-3 text-sm font-semibold transition'
  const arrow = `${base} border border-border text-ink-muted hover:border-border-strong hover:text-ink disabled:pointer-events-none disabled:opacity-40`

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} className={arrow} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {pageList(page, pageCount).map((n, i) =>
        n === '…' ? (
          <span key={`gap-${i}`} className={`px-1 text-ink-subtle ${number}`}>
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`${base} ${number} ${n === page ? 'bg-brand text-white' : 'border border-border text-ink hover:border-border-strong'}`}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pageCount} className={arrow} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}
