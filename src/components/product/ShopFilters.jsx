import { useState } from 'react'
import { Check, Search } from 'lucide-react'
import PriceRangeSlider from '@/components/product/PriceRangeSlider'

const BRANDS_VISIBLE = 8
const BRAND_SEARCH_FROM = 10

function Block({ title, action, className = '', children }) {
  return (
    <section className={`border-b border-border pb-6 last:border-0 ${className}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function CheckRow({ name, count, checked, onToggle }) {
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface-muted">
        <input type="checkbox" checked={checked} onChange={onToggle} className="peer sr-only" />
        <span
          className={`flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand/30 ${
            checked ? 'border-brand bg-brand text-white' : 'border-border-strong bg-surface'
          }`}
          aria-hidden="true"
        >
          {checked && <Check className="size-3" strokeWidth={3} />}
        </span>
        <span className={`flex-1 ${checked ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{name}</span>
        <span className="text-xs text-ink-subtle tabular-nums">{count}</span>
      </label>
    </li>
  )
}

function ClearButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} className="text-xs font-semibold text-ink-muted hover:text-ink">
      Clear
    </button>
  )
}

function BrandFilter({ brands, selected, onChange }) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const isSelected = (name) => selected.some((s) => s.toLowerCase() === name.toLowerCase())
  const term = query.trim().toLowerCase()

  // Searching shows every match; otherwise the list is collapsed, keeping selected brands visible.
  const matches = term ? brands.filter((b) => b.name.toLowerCase().includes(term)) : brands
  const visible = term || expanded ? matches : matches.filter((b, i) => i < BRANDS_VISIBLE || isSelected(b.name))

  function toggle(name) {
    onChange(isSelected(name) ? selected.filter((s) => s.toLowerCase() !== name.toLowerCase()) : [...selected, name])
  }

  if (!brands.length) return <p className="text-sm text-ink-subtle">No brands for these results.</p>

  return (
    <>
      {brands.length >= BRAND_SEARCH_FROM && (
        <label className="relative mb-2 block">
          <span className="sr-only">Search brands</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${brands.length} brands`}
            className="h-9 w-full rounded-lg border border-border-strong bg-surface pr-3 pl-9 text-sm focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
          />
        </label>
      )}

      {visible.length === 0 ? (
        <p className="px-2 py-2 text-sm text-ink-subtle">No brand matches “{query}”.</p>
      ) : (
        <ul className="space-y-0.5">
          {visible.map((b) => (
            <CheckRow key={b.name} name={b.name} count={b.count} checked={isSelected(b.name)} onToggle={() => toggle(b.name)} />
          ))}
        </ul>
      )}

      {!term && brands.length > BRANDS_VISIBLE && (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-2 px-2 text-sm font-semibold text-brand hover:underline">
          {expanded ? 'Show fewer' : `Show all ${brands.length} brands`}
        </button>
      )}
    </>
  )
}

// Left side on computers, drawer content on phones and tablets.
// `types`: what products are, [{ slug, name, count }]; empty inside a category, which lists its
// subcategories instead. `priceBounds` is the cheapest–dearest price the slider can narrow.
// Brands show here on phones only; wider screens have them in a list above the products.
export default function ShopFilters({ types, selectedTypes, onTypes, brands, selectedBrands, onBrands, min, max, priceBounds, onPrice }) {
  const toggleType = (slug) => onTypes(selectedTypes.includes(slug) ? selectedTypes.filter((s) => s !== slug) : [...selectedTypes, slug])

  return (
    <div className="space-y-6">
      {types.length > 0 && (
        <Block title="Product type" action={selectedTypes.length > 0 && <ClearButton onClick={() => onTypes([])} />}>
          <ul className="space-y-0.5">
            {types.map((t) => (
              <CheckRow key={t.slug} name={t.name} count={t.count} checked={selectedTypes.includes(t.slug)} onToggle={() => toggleType(t.slug)} />
            ))}
          </ul>
        </Block>
      )}

      <Block title="Filter by price" className="sm:border-0">
        <PriceRangeSlider
          bounds={priceBounds}
          value={{ min, max }}
          onCommit={onPrice}
        />
      </Block>

      <div className="sm:hidden">
        <Block title="Brands" action={selectedBrands.length > 0 && <ClearButton onClick={() => onBrands([])} />}>
          <BrandFilter brands={brands} selected={selectedBrands} onChange={onBrands} />
        </Block>
      </div>
    </div>
  )
}
