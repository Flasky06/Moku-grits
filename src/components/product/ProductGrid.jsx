import ProductCard from '@/components/product/ProductCard'

const columns = {
  // One short row (5 related products on the product page). Products that would start an
  // uneven second row are left out: 4 on phones, 3 on tablets, 4 on small laptops, then 5.
  default:
    'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 max-sm:[&>:nth-child(n+5)]:hidden sm:max-lg:[&>:nth-child(n+4)]:hidden lg:max-xl:[&>:nth-child(n+5)]:hidden',
  // Shop grid: column counts divide the page size (12) so rows end evenly. Six only fit
  // comfortably on monitors; laptops keep four larger cards.
  sidebar: 'grid-cols-2 sm:grid-cols-3 min-[75rem]:grid-cols-4 min-[112.5rem]:grid-cols-6',
}

const gridClass = (layout) => `grid gap-3 sm:gap-4 ${columns[layout]}`

export function ProductGridSkeleton({ count = 8, layout = 'default' }) {
  return (
    <div className={gridClass(layout)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-border p-3">
          <div className="aspect-square rounded-xl bg-surface-raised" />
          <div className="mt-3 h-3 w-1/3 rounded bg-surface-raised" />
          <div className="mt-2 h-4 w-4/5 rounded bg-surface-raised" />
          <div className="mt-3 h-4 w-1/2 rounded bg-surface-raised" />
        </div>
      ))}
    </div>
  )
}

// `categoryNames` maps category id -> name for the small label on each card.
export default function ProductGrid({ products, categoryNames = {}, layout = 'default' }) {
  return (
    <div className={gridClass(layout)}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} categoryName={categoryNames[p.category_id]} />
      ))}
    </div>
  )
}
