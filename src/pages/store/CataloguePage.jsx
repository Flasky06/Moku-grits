import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Seo from '@/components/seo/Seo'
import { SearchX, SlidersHorizontal, X } from 'lucide-react'
import ProductGrid, { ProductGridSkeleton } from '@/components/product/ProductGrid'
import ShopFilters from '@/components/product/ShopFilters'
import SubcategoryNav, { SubcategoryList } from '@/components/product/SubcategoryNav'
import Container from '@/components/ui/Container'
import Drawer from '@/components/ui/Drawer'
import EmptyState from '@/components/ui/EmptyState'
import Pagination from '@/components/ui/Pagination'
import { useCategories, useProducts } from '@/hooks/useCatalogue'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { SORT_OPTIONS } from '@/services/productService'
import { brandList, filterCatalogue, PAGE_SIZE, paginate, parseList, parsePrice, priceBounds } from '@/utils/catalogue'
import { childrenOf, findBySlug, productTypes, withDescendants } from '@/utils/categories'
import { formatPrice } from '@/utils/format'

const selectClass =
  'h-8 cursor-pointer rounded-lg border border-border-strong bg-surface pr-8 pl-2.5 text-sm font-medium focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none'

function FilterTag({ children, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pr-1 pl-3 text-xs font-medium text-brand">
      {children}
      <button type="button" onClick={onRemove} className="flex size-5 items-center justify-center rounded-full hover:bg-brand/10" aria-label="Remove filter">
        <X className="size-3" />
      </button>
    </span>
  )
}

// Shop / homepage. All state (search, category, price, sort, page) lives in the URL.
export default function CataloguePage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const categorySlug = params.get('category') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const min = parsePrice(params.get('min'))
  const max = parsePrice(params.get('max'))
  const selectedBrands = parseList(params.get('brand'))
  const page = Number(params.get('page')) || 1
  const [filtersOpen, setFiltersOpen] = useState(false)

  const search = useDebouncedValue(query.trim())
  const { categories } = useCategories()
  const { products, loading, error } = useProducts({ search, sort })

  const category = findBySlug(categories, categorySlug)
  // A group shows its own products plus everything in its subcategories.
  // Outside a category, the ticked product types decide instead.
  const allTypes = categorySlug ? [] : productTypes(categories)
  const typeSlugs = parseList(params.get('type'))
  const selectedTypes = allTypes.filter((t) => typeSlugs.includes(t.slug))
  const categoryIds = category ? withDescendants(categories, category.id) : selectedTypes.map((t) => t.id)
  const group = category?.parent_id ? categories.find((c) => c.id === category.parent_id) : category
  const categoryNames = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories])
  const productCounts = useMemo(() => {
    const counts = {}
    for (const p of products) counts[p.category_id] = (counts[p.category_id] ?? 0) + 1
    return counts
  }, [products])
  // Types with products in the current price and brand, plus any already ticked.
  const typeMatches = filterCatalogue(products, { min, max, brands: selectedBrands })
  const types = allTypes.filter((t) => selectedTypes.includes(t) || typeMatches.some((p) => p.category_id === t.id))
  // Brands in the current category and price, whichever brand is picked.
  const brands = brandList(filterCatalogue(products, { categoryIds, min, max }))
  const brandChoice =
    selectedBrands.length === 1
      ? (brands.find((b) => b.name.toLowerCase() === selectedBrands[0].toLowerCase())?.name ?? selectedBrands[0])
      : selectedBrands.join(',')
  // Slider range ignores the price filter itself, so the handles can always be widened again.
  const bounds = priceBounds(filterCatalogue(products, { categoryIds, brands: selectedBrands }))
  const filtered = filterCatalogue(products, { categoryIds, min, max, brands: selectedBrands })
  const pageData = paginate(filtered, page, PAGE_SIZE)

  function update(next, { keepPage = false } = {}) {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(next)) {
          if (v === null || v === '' || v === undefined) p.delete(k)
          else p.set(k, String(v))
        }
        if (!keepPage) p.delete('page')
        if (p.get('sort') === 'featured') p.delete('sort')
        return p
      },
      { replace: !('page' in next) },
    )
  }

  function goToPage(n) {
    update({ page: n === 1 ? null : n }, { keepPage: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const filters = (underPrice) => (
    <ShopFilters
      types={types}
      selectedTypes={selectedTypes.map((t) => t.slug)}
      onTypes={(list) => update({ type: list.join(',') })}
      brands={brands}
      selectedBrands={selectedBrands}
      onBrands={(list) => update({ brand: list.join(',') })}
      min={min}
      max={max}
      priceBounds={bounds}
      onPrice={(lo, hi) => update({ min: lo, max: hi })}
    >
      {underPrice}
    </ShopFilters>
  )

  const title = category?.name ?? (query ? `Results for “${query}”` : 'Shop')
  const hasFilters = query || category || selectedTypes.length || selectedBrands.length || min != null || max != null
  const waitingForCategories = (categorySlug || typeSlugs.length) && !categories.length
  // The home page and each category are worth indexing; searches and filtered views aren't.
  const indexable = !query && !selectedTypes.length && !selectedBrands.length && min == null && max == null && (!categorySlug || category)

  return (
    <Container className="py-6 sm:py-8">
      <Seo
        title={category?.name ?? (query ? title : null)}
        description={
          category
            ? `Shop ${category.name.toLowerCase()} at Moku Grits, Nairobi. Free delivery in the CBD, cash on delivery. Order on WhatsApp.`
            : undefined
        }
        path={category ? `/?category=${category.slug}` : '/'}
        noindex={!indexable}
      />
      <h1 className="sr-only">{title}</h1>

      <div className="grid gap-8 lg:grid-cols-[15.25rem_1fr] xl:grid-cols-[15.625rem_1fr] xl:gap-10 min-[112.5rem]:grid-cols-[17rem_1fr]">
        {/* Stays in view beside the products, below the sticky header. A list taller than the
            screen scrolls on its own; the side padding keeps the price handles from being cut. */}
        <aside className="sticky top-34 -mx-3 hidden max-h-[calc(100vh-8.5rem)] self-start overflow-y-auto px-3 pb-4 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] lg:block">
          {filters(group && <SubcategoryList group={group} subcategories={childrenOf(categories, group.id)} activeSlug={categorySlug} counts={productCounts} />)}
        </aside>

        <div className="min-w-0">
          {group && (
            <div className="mb-5 lg:hidden">
              <SubcategoryNav group={group} subcategories={childrenOf(categories, group.id)} activeSlug={categorySlug} counts={productCounts} />
            </div>
          )}

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="flex h-8 items-center gap-2 rounded-lg border border-border-strong px-3 text-sm font-semibold hover:bg-surface-muted lg:hidden"
            >
              <SlidersHorizontal className="size-4" /> Filters
            </button>
            <p className="hidden text-sm text-ink-muted md:block">
              {loading ? 'Loading…' : filtered.length ? `Showing ${pageData.from}–${pageData.to} of ${filtered.length} results` : 'No results'}
            </p>
            <div className="ml-auto flex items-center gap-2">
              {(brands.length > 1 || selectedBrands.length > 0) && (
                <label className="hidden items-center gap-2 text-sm text-ink-muted sm:flex">
                  <span className="hidden min-[50rem]:inline">Brand</span>
                  <select
                    value={brandChoice}
                    onChange={(e) => update({ brand: e.target.value })}
                    className={`${selectClass} max-w-44`}
                    aria-label="Filter by brand"
                  >
                    {/* The box already says "All brands", so the list offers it only once a brand is picked. */}
                    <option value="" hidden={!brandChoice}>
                      All brands
                    </option>
                    {/* Several brands (ticked on a phone or from a shared link), or one with no matches now. */}
                    {brandChoice && !brands.some((b) => b.name === brandChoice) && (
                      <option value={brandChoice}>{selectedBrands.length > 1 ? `${selectedBrands.length} brands` : brandChoice}</option>
                    )}
                    {brands.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="flex items-center gap-2 text-sm text-ink-muted">
                <span className="hidden min-[50rem]:inline">Sort by</span>
                <select value={sort} onChange={(e) => update({ sort: e.target.value })} className={selectClass} aria-label="Sort products">
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {hasFilters && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {query && <FilterTag onRemove={() => update({ q: null })}>Search: {query}</FilterTag>}
              {category && <FilterTag onRemove={() => update({ category: null })}>{category.name}</FilterTag>}
              {selectedTypes.map((t) => (
                <FilterTag key={t.id} onRemove={() => update({ type: selectedTypes.filter((x) => x.id !== t.id).map((x) => x.slug).join(',') })}>
                  {t.name}
                </FilterTag>
              ))}
              {selectedBrands.map((b) => (
                <FilterTag key={b} onRemove={() => update({ brand: selectedBrands.filter((x) => x !== b).join(',') })}>
                  {b}
                </FilterTag>
              ))}
              {(min != null || max != null) && (
                <FilterTag onRemove={() => update({ min: null, max: null })}>
                  {min != null ? formatPrice(min) : 'Any'} – {max != null ? formatPrice(max) : 'Any'}
                </FilterTag>
              )}
              <button type="button" onClick={() => setParams({}, { replace: true })} className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink">
                Clear all
              </button>
            </div>
          )}

          <div className="mt-5">
            {error ? (
              <EmptyState title="Couldn’t load products" description="Please check your connection and try again." />
            ) : loading || waitingForCategories ? (
              <ProductGridSkeleton layout="sidebar" />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No products found"
                description={query ? `Nothing matches “${query}”. Try another word, category or price range.` : 'Try another category or price range.'}
                action={
                  <button type="button" onClick={() => setParams({}, { replace: true })} className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">
                    Show all products
                  </button>
                }
              />
            ) : (
              <>
                <ProductGrid products={pageData.items} categoryNames={categoryNames} layout="sidebar" />
                <div className="mt-10">
                  <Pagination page={pageData.page} pageCount={pageData.pageCount} onChange={goToPage} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {filtersOpen && (
        <Drawer
          title="Filters"
          onClose={() => setFiltersOpen(false)}
          className="lg:hidden"
          footer={
            <button type="button" onClick={() => setFiltersOpen(false)} className="h-12 w-full rounded-xl bg-brand font-semibold text-white hover:bg-brand-hover">
              Show {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
            </button>
          }
        >
          <div className="p-5">{filters()}</div>
        </Drawer>
      )}
    </Container>
  )
}
