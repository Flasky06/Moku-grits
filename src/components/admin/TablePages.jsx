import Pagination from '@/components/ui/Pagination'

// Page buttons under an Admin table. Nothing shows when everything fits on one page.
export default function TablePages({ pages }) {
  if (pages.pageCount <= 1) return null
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2.5">
      <p className="text-sm text-ink-muted tabular-nums" role="status">
        {pages.from}–{pages.to} of {pages.total}
      </p>
      <Pagination page={pages.page} pageCount={pages.pageCount} onChange={pages.onChange} compact />
    </div>
  )
}
