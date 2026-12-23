// Pure helpers for the shop page: filtering, counts and pagination.
// The service returns the searched + sorted list; these narrow it down.

export const PAGE_SIZE = 12

export const discountPercent = (p) =>
  p.compare_at_price > p.price ? Math.round(((p.compare_at_price - p.price) / p.compare_at_price) * 100) : 0

function inPriceRange(p, min, max) {
  return (min == null || p.price >= min) && (max == null || p.price <= max)
}

// Brands are matched case-insensitively so "Sonora" and "sonora " count as one.
const brandKey = (name) => (name ?? '').trim().toLowerCase()

// `categoryIds`: a group plus its subcategories (see withDescendants), or empty for all.
export function filterCatalogue(products, { categoryIds = [], min, max, brands = [] }) {
  const wanted = new Set(brands.map(brandKey))
  return products.filter(
    (p) =>
      (!categoryIds.length || categoryIds.includes(p.category_id)) &&
      inPriceRange(p, min, max) &&
      (!wanted.size || wanted.has(brandKey(p.brand))),
  )
}

// Distinct brands with product counts, alphabetical with "Generic" last: [{ name, count }].
export function brandList(products) {
  const byKey = new Map()
  for (const p of products) {
    const key = brandKey(p.brand)
    if (!key) continue
    const entry = byKey.get(key) ?? { name: p.brand.trim(), count: 0 }
    entry.count++
    byKey.set(key, entry)
  }
  const isGeneric = (b) => brandKey(b.name) === 'generic'
  return [...byKey.values()].sort((a, b) => isGeneric(a) - isGeneric(b) || a.name.localeCompare(b.name))
}

// Slider range: cheapest to dearest price, rounded outward to a tidy step.
export function priceBounds(products) {
  if (!products.length) return { min: 0, max: 0 }
  const prices = products.map((p) => p.price)
  const lo = Math.min(...prices)
  const hi = Math.max(...prices)
  const step = hi - lo > 20000 ? 500 : 100
  return { min: Math.floor(lo / step) * step, max: Math.ceil(hi / step) * step }
}

// Comma-separated values in the address, e.g. ?brand=Amaya,Anker or ?type=power-banks.
export function parseList(value) {
  return (value ?? '').split(',').map((b) => b.trim()).filter(Boolean)
}

export function paginate(items, page, perPage) {
  const pageCount = Math.max(1, Math.ceil(items.length / perPage))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * perPage
  return {
    items: items.slice(start, start + perPage),
    page: current,
    pageCount,
    from: items.length ? start + 1 : 0,
    to: Math.min(start + perPage, items.length),
  }
}

// Page numbers with ellipses, e.g. [1, '…', 4, 5, 6, '…', 12].
export function pageList(page, pageCount) {
  const pages = new Set([1, pageCount, page - 1, page, page + 1])
  const sorted = [...pages].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b)
  return sorted.flatMap((n, i) => (i && n - sorted[i - 1] > 1 ? ['…', n] : [n]))
}

export function parsePrice(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}
