import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { paginate } from '@/utils/catalogue'

export const TABLE_PAGE_SIZE = 10

const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

// Splits an Admin table into pages. Spread the result into <TablePages>.
//   reveal(match): opens the page holding the row that matches, once it's in the list (after a save)
export function useTablePages(items) {
  const [page, setPage] = useState(1)
  const [match, setMatch] = useState(null)

  const found = match ? items.findIndex(match) : -1
  if (found >= 0) {
    setMatch(null)
    setPage(Math.floor(found / TABLE_PAGE_SIZE) + 1)
  }

  return {
    ...paginate(items, page, TABLE_PAGE_SIZE),
    total: items.length,
    setPage,
    reveal: (fn) => setMatch(() => fn),
    onChange: (n) => {
      setPage(n)
      toTop()
    },
  }
}

// The same, with the page kept in the address (?page=2) so it's still there after editing a row.
export function useTablePagesInUrl(items) {
  const [params, setParams] = useSearchParams()

  function setPage(n) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (n > 1) next.set('page', n)
        else next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  return {
    ...paginate(items, parseInt(params.get('page'), 10) || 1, TABLE_PAGE_SIZE),
    total: items.length,
    setPage,
    onChange: (n) => {
      setPage(n)
      toTop()
    },
  }
}
