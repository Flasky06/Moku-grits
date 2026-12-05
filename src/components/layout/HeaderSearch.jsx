import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search, X } from 'lucide-react'
import ProductImage from '@/components/product/ProductImage'
import { useCategories, useProducts } from '@/hooks/useCatalogue'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { buildCategoryTree, withDescendants } from '@/utils/categories'
import { formatPrice } from '@/utils/format'

const MAX_SUGGESTIONS = 6

// Always-visible search with a category scope.
// On the shop page it filters results live; elsewhere it shows quick suggestions.
export default function HeaderSearch({ className = '' }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const onShop = pathname === '/'

  const [query, setQuery] = useState(onShop ? (params.get('q') ?? '') : '')
  const [categorySlug, setCategorySlug] = useState(onShop ? (params.get('category') ?? '') : '')
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  const { categories } = useCategories()
  const category = categories.find((c) => c.slug === categorySlug)
  // Each group is a heading with "All <group>" (searches all its subcategories) and then
  // its subcategories.
  const tree = buildCategoryTree(categories)
  const term = useDebouncedValue(query.trim())
  const showSuggestions = open && !onShop && term.length >= 2
  const { products } = useProducts({ search: term, categoryIds: withDescendants(categories, category?.id), enabled: showSuggestions })

  // Keep the box in sync when the shop URL changes (category links, clearing filters…).
  // Done during render by remembering which URL the box last matched.
  const urlKey = onShop ? params.toString() : null
  const [syncedUrl, setSyncedUrl] = useState(urlKey)
  if (urlKey !== syncedUrl) {
    setSyncedUrl(urlKey)
    if (onShop) {
      setQuery(params.get('q') ?? '')
      setCategorySlug(params.get('category') ?? '')
    }
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  function updateShop(next) {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(next)) {
          if (v) p.set(k, v)
          else p.delete(k)
        }
        p.delete('page')
        return p
      },
      { replace: true },
    )
  }

  function handleQueryChange(value) {
    setQuery(value)
    setOpen(true)
    if (onShop) updateShop({ q: value })
  }

  function handleCategoryChange(slug) {
    setCategorySlug(slug)
    if (onShop) updateShop({ category: slug })
  }

  function handleSubmit(e) {
    e.preventDefault()
    setOpen(false)
    if (onShop) return
    const p = new URLSearchParams()
    if (query.trim()) p.set('q', query.trim())
    if (categorySlug) p.set('category', categorySlug)
    navigate({ pathname: '/', search: p.toString() })
  }

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex h-11 items-stretch overflow-hidden rounded-xl border border-border-strong bg-surface transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15"
      >
        <label className="relative hidden shrink-0 border-r border-border bg-surface-muted sm:block">
          <span className="sr-only">Search in category</span>
          <select
            value={categorySlug}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="h-full w-44 cursor-pointer truncate xl:w-56 appearance-none bg-transparent pr-7 pl-3.5 text-sm font-medium text-ink-muted focus:outline-none"
          >
            <option value="">All categories</option>
            {tree.map((group) => (
              <optgroup key={group.id} label={group.name}>
                <option value={group.slug}>All {group.name}</option>
                {group.children.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <svg className="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-ink-subtle" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M3 4.5 6 7.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </label>

        <div className="relative flex min-w-0 flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 size-4 text-ink-subtle sm:hidden" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
            placeholder="Search for products…"
            aria-label="Search products"
            className="h-full w-full min-w-0 bg-transparent pr-9 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:outline-none sm:pl-3.5 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label="Clear search"
              className="absolute right-2 flex size-7 items-center justify-center rounded-full text-ink-subtle hover:bg-surface-raised hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <button type="submit" className="hidden shrink-0 items-center gap-2 bg-gold px-5 text-sm font-semibold text-ink hover:bg-gold-hover sm:flex">
          <Search className="size-4" aria-hidden="true" />
          Search
        </button>
      </form>

      {showSuggestions && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-lift">
          {products.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-ink-muted">No products match “{term}”.</p>
          ) : (
            <>
              <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
                {products.slice(0, MAX_SUGGESTIONS).map((p) => (
                  <li key={p.id}>
                    <Link to={`/products/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-muted">
                      <ProductImage src={p.image_url} alt="" className="size-11 shrink-0 rounded-lg" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                      <span className="text-sm font-semibold whitespace-nowrap">{formatPrice(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={handleSubmit}
                className="flex w-full items-center justify-center gap-1.5 border-t border-border bg-surface-muted py-3 text-sm font-semibold text-brand hover:bg-brand-soft"
              >
                See all {products.length} results <ArrowRight className="size-4" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
