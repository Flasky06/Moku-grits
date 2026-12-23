import { forwardRef } from 'react'
import { Search, X } from 'lucide-react'

const SearchInput = forwardRef(function SearchInput({ id, value, onChange, placeholder = 'Search products…' }, ref) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted" />
      <input
        ref={ref}
        id={id}
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search products"
        className="h-11 w-full xl:h-9 xl:text-sm rounded-xl bg-surface-input pr-11 pl-12 text-base text-ink placeholder:text-ink-muted focus:ring-2 focus:ring-border-strong focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:text-ink"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
})

export default SearchInput
