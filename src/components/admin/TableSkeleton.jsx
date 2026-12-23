// Grey placeholder rows shown while an Admin table loads. `columns`: how many columns it will have.
export default function TableSkeleton({ columns = 4, rows = 8 }) {
  const cells = Array.from({ length: columns })
  return (
    <div role="status" className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      <span className="sr-only">Loading…</span>
      <div className="animate-pulse divide-y divide-border motion-reduce:animate-none" aria-hidden="true">
        <div className="h-9 bg-surface-muted" />
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="flex h-12 items-center gap-6 px-4">
            {cells.map((_, i) => (
              <span key={i} className={`h-3 rounded-full bg-surface-raised ${i ? 'flex-1' : 'flex-[2]'} ${i > 2 ? 'max-md:hidden' : ''}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
